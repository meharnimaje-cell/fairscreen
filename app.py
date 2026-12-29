"""FairScreen — Main Flask Application & REST API Server.

Serves both the responsive frontend (HTML/CSS/JS) and full REST API backed by
SQLite, Werkzeug password hashing, PyMuPDF/python-docx extraction, scikit-learn
TF-IDF + baseline ML evaluation, and aggregate fairness auditing.
"""
from __future__ import annotations

import csv
import io
import json
import os
import re
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from flask import Flask, Response, g, jsonify, make_response, request, send_from_directory
from werkzeug.exceptions import RequestEntityTooLarge
from werkzeug.security import check_password_hash, generate_password_hash

from backend import config
from backend.auth import issue_token, load_current_user, require_auth, require_role
from backend.database import (
    add_audit_log,
    get_conn,
    get_setting,
    init_db,
    purge_expired_resumes,
    set_setting,
    utc_now_iso,
)
from backend.fairness import compute_fairness_audit
from backend.interview import QUESTION_BANK, evaluate_practice_answer
from backend.jd_analyzer import analyze_job_description, apply_neutral_suggestions
from backend.matcher import evaluate_match, run_ml_baseline_benchmark
from backend.parser import extract_text_from_file, parse_resume


def _job_from_row(row: Any) -> dict[str, Any]:
    return {
        "id": row["id"],
        "title": row["title"],
        "department": row["department"],
        "location": row["location"],
        "experienceLevel": row["experience_level"],
        "educationReq": row["education_req"],
        "requiredSkills": json.loads(row["required_skills_json"]),
        "preferredSkills": json.loads(row["preferred_skills_json"]),
        "description": row["description"],
        "updatedAt": row["updated_at"],
    }


def _candidate_from_row(row: Any, appeals: list[dict[str, Any]], include_identity: bool) -> dict[str, Any]:
    show_real = include_identity or bool(row["identity_revealed"])
    return {
        "id": row["id"],
        "maskedDisplayName": row["masked_display_name"],
        "realName": row["real_name"] if show_real else row["masked_display_name"],
        "realEmail": row["real_email"] if show_real else "masked@blind-review.local",
        "auditGroup": row["audit_group"],
        "qualifiedBenchmark": bool(row["qualified_benchmark"]),
        "consentGranted": bool(row["consent_given"]),
        "consentTimestamp": row["consent_timestamp"],
        "rawText": row["raw_text"],
        "originalFilename": row["original_filename"],
        "humanDecision": row["human_decision"],
        "overrideNote": row["override_note"],
        "reviewedAt": row["reviewed_at"],
        "reviewedBy": row["reviewed_by"],
        "identityRevealed": bool(row["identity_revealed"]),
        "appeals": appeals,
    }


def _fetch_all_jobs() -> list[dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM jobs ORDER BY rowid ASC").fetchall()
    return [_job_from_row(r) for r in rows]


def _fetch_job(job_id: str) -> dict[str, Any] | None:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
    return _job_from_row(row) if row else None


def _fetch_appeals_by_candidate() -> dict[str, list[dict[str, Any]]]:
    grouped: dict[str, list[dict[str, Any]]] = {}
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM appeals ORDER BY submitted_at DESC").fetchall()
    for r in rows:
        item = {
            "id": r["id"],
            "candidateId": r["candidate_id"],
            "section": r["section"],
            "message": r["message"],
            "status": r["status"],
            "resolutionNote": r["resolution_note"],
            "submittedAt": r["submitted_at"],
            "resolvedAt": r["resolved_at"],
        }
        grouped.setdefault(r["candidate_id"], []).append(item)
    return grouped


def _score_queue(job: dict[str, Any], weights: dict[str, int], mode: str, blind_mode: bool) -> list[dict[str, Any]]:
    appeals_map = _fetch_appeals_by_candidate()
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM candidates ORDER BY id ASC").fetchall()

    scored: list[dict[str, Any]] = []
    for r in rows:
        if not r["raw_text"].strip():
            continue
        parsed = parse_resume(r["raw_text"])
        match = evaluate_match(parsed, job, weights, mode)
        cand_obj = _candidate_from_row(r, appeals_map.get(r["id"], []), include_identity=not blind_mode)
        scored.append({"candidate": cand_obj, "parsed": parsed, "match": match})
    scored.sort(key=lambda x: x["match"]["activeScore"], reverse=True)
    return scored


def create_app(test_config: dict[str, Any] | None = None) -> Flask:
    app = Flask(__name__, static_folder=None)
    app.config["SECRET_KEY"] = config.load_secret_key()
    app.config["MAX_CONTENT_LENGTH"] = config.MAX_UPLOAD_BYTES

    if test_config:
        app.config.update(test_config)
        if "DB_PATH" in test_config:
            config.DB_PATH = Path(test_config["DB_PATH"])
        if "UPLOAD_DIR" in test_config:
            config.UPLOAD_DIR = Path(test_config["UPLOAD_DIR"])

    config.ensure_dirs()
    init_db()
    purge_expired_resumes()

    # Cache ML benchmark once computed (deterministic seed=42)
    ml_cache: dict[str, Any] = {}

    @app.before_request
    def _handle_preflight() -> Any:
        if request.method == "OPTIONS" and request.path.startswith("/api/"):
            return Response(status=204)
        return None

    @app.after_request
    def _security_headers(resp: Response) -> Response:
        resp.headers["X-Content-Type-Options"] = "nosniff"
        resp.headers["X-Frame-Options"] = "SAMEORIGIN"
        resp.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        resp.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        origin = request.headers.get("Origin", "")
        allowed_extra = {o.strip().rstrip("/") for o in os.environ.get("FAIRSCREEN_ALLOWED_ORIGINS", "").split(",") if o.strip()}
        is_local_origin = bool(origin and re.fullmatch(r"https?://(?:127\.0\.0\.1|localhost)(?::\d+)?", origin))
        if origin and (is_local_origin or origin.rstrip("/") in allowed_extra):
            resp.headers["Access-Control-Allow-Origin"] = origin
            resp.headers["Access-Control-Allow-Credentials"] = "true"
            resp.headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type"
            resp.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS"
            resp.headers["Vary"] = "Origin"
        return resp

    @app.errorhandler(RequestEntityTooLarge)
    def _file_too_large(_err: Any) -> Any:
        return jsonify({"error": "File exceeds 5 MB upload limit."}), 413

    # ------------------------------------------------------------------
    # Static Frontend Routes
    # ------------------------------------------------------------------
    @app.get("/")
    def index() -> Any:
        return send_from_directory(str(config.BASE_DIR), "index.html")

    @app.get("/styles.css")
    def serve_css() -> Any:
        return send_from_directory(str(config.BASE_DIR), "styles.css")

    @app.get("/js/<path:filename>")
    def serve_js(filename: str) -> Any:
        return send_from_directory(str(config.BASE_DIR / "js"), filename)

    @app.get("/favicon.ico")
    def favicon() -> Any:
        return Response(status=204)

    # ------------------------------------------------------------------
    # Health & Auth
    # ------------------------------------------------------------------
    @app.get("/api/health")
    def api_health() -> Any:
        return jsonify(
            {
                "status": "ok",
                "mode": "flask-backend",
                "modelVersion": config.MODEL_VERSION,
                "stack": ["Flask", "SQLite", "PyMuPDF", "python-docx", "scikit-learn"],
                "extractors": {"pdf": "PyMuPDF (pymupdf)", "docx": "python-docx", "txt": "UTF-8"},
            }
        )

    @app.post("/api/auth/register")
    def api_register() -> Any:
        body = request.get_json(silent=True) or {}
        email = str(body.get("email", "")).strip().lower()
        password = str(body.get("password", ""))
        display_name = str(body.get("displayName", "")).strip() or "Candidate User"
        consent = bool(body.get("consent", False))

        if not consent:
            return jsonify({"error": "Informed consent is required to register."}), 400
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
            return jsonify({"error": "Please enter a valid email address."}), 400
        if len(password) < 6:
            return jsonify({"error": "Password must be at least 6 characters long."}), 400

        now = utc_now_iso()
        expires = (datetime.now(timezone.utc) + timedelta(days=config.DEFAULT_RETENTION_DAYS)).replace(microsecond=0).isoformat().replace("+00:00", "Z")
        pw_hash = generate_password_hash(password)

        with get_conn() as conn:
            exists = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
            if exists:
                return jsonify({"error": "An account with this email already exists."}), 409

            cand_count = conn.execute("SELECT COUNT(*) FROM candidates").fetchone()[0]
            cid = f"CAND-{1041 + cand_count + 1}"
            group_cycle = ["Group A", "Group B", "Group C"][cand_count % 3]
            masked_label = f"Candidate {group_cycle[-1]}-{1041 + cand_count + 1}"

            conn.execute(
                """
                INSERT INTO candidates (id, masked_display_name, real_name, real_email, audit_group, qualified_benchmark,
                                        consent_given, consent_timestamp, raw_text, stored_filename, original_filename,
                                        retention_expires_at, human_decision, override_note, reviewed_at, reviewed_by,
                                        identity_revealed, updated_at)
                VALUES (?, ?, ?, ?, ?, 0, 1, ?, '', NULL, NULL, ?, 'Pending Review', '', NULL, NULL, 0, ?)
                """,
                (cid, masked_label, display_name, email, group_cycle, now, expires, now),
            )
            cur = conn.execute(
                """
                INSERT INTO users (email, display_name, role, password_hash, candidate_id, consent_given, consent_timestamp, retention_days, created_at)
                VALUES (?, ?, 'candidate', ?, ?, 1, ?, 30, ?)
                """,
                (email, display_name, pw_hash, cid, now, now),
            )
            uid = int(cur.lastrowid)

        add_audit_log(cid, "Candidate", "Account Registered", cid, "New candidate registered with hashed password & informed consent.")
        token = issue_token(uid, "candidate", email)
        resp = make_response(
            jsonify(
                {
                    "token": token,
                    "user": {
                        "id": uid,
                        "email": email,
                        "display_name": display_name,
                        "role": "candidate",
                        "candidate_id": cid,
                        "consent_given": 1,
                        "retention_days": 30,
                    },
                }
            ),
            201,
        )
        resp.set_cookie("fairscreen_token", token, httponly=True, samesite="Lax", max_age=config.TOKEN_MAX_AGE_SECONDS)
        return resp

    @app.post("/api/auth/login")
    def api_login() -> Any:
        body = request.get_json(silent=True) or {}
        email = str(body.get("email", "")).strip().lower()
        password = str(body.get("password", ""))
        consent = body.get("consent", True)

        if not consent:
            return jsonify({"error": "Please confirm informed consent before continuing."}), 400
        if not email or not password:
            return jsonify({"error": "Email and password are required."}), 400

        with get_conn() as conn:
            row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
        if not row or not check_password_hash(row["password_hash"], password):
            return jsonify({"error": "Invalid email or password."}), 401

        token = issue_token(row["id"], row["role"], row["email"])
        add_audit_log(row["display_name"], row["role"].capitalize(), "Authenticated Login", row["candidate_id"] or row["email"], "Signed in via hashed password check.")
        resp = make_response(
            jsonify(
                {
                    "token": token,
                    "user": {
                        "id": row["id"],
                        "email": row["email"],
                        "display_name": row["display_name"],
                        "role": row["role"],
                        "candidate_id": row["candidate_id"],
                        "consent_given": row["consent_given"],
                        "retention_days": row["retention_days"],
                    },
                }
            )
        )
        resp.set_cookie("fairscreen_token", token, httponly=True, samesite="Lax", max_age=config.TOKEN_MAX_AGE_SECONDS)
        return resp

    @app.post("/api/auth/logout")
    def api_logout() -> Any:
        resp = make_response(jsonify({"ok": True}))
        resp.delete_cookie("fairscreen_token")
        return resp

    @app.get("/api/auth/me")
    @require_auth
    def api_me() -> Any:
        return jsonify({"user": g.current_user})

    # ------------------------------------------------------------------
    # Bootstrap (Role-Scoped Initial Data)
    # ------------------------------------------------------------------
    @app.get("/api/bootstrap")
    @require_auth
    def api_bootstrap() -> Any:
        user = g.current_user
        jobs = _fetch_all_jobs()
        active_job_id = get_setting("active_job_id", jobs[0]["id"] if jobs else "jd-sde")
        weights = get_setting("weights", config.DEFAULT_WEIGHTS)
        threshold = int(get_setting("threshold", config.DEFAULT_THRESHOLD))
        scoring_mode = get_setting("scoring_mode", "bias_aware")
        blind_mode = bool(get_setting("blind_mode", True))
        active_job = next((j for j in jobs if j["id"] == active_job_id), jobs[0])

        payload: dict[str, Any] = {
            "user": user,
            "modelVersion": config.MODEL_VERSION,
            "jobs": jobs,
            "activeJobId": active_job["id"],
            "weights": weights,
            "threshold": threshold,
            "scoringMode": scoring_mode,
            "blindMode": blind_mode,
            "questions": QUESTION_BANK,
        }

        if user["role"] == "candidate":
            cid = user["candidate_id"]
            with get_conn() as conn:
                cand_row = conn.execute("SELECT * FROM candidates WHERE id = ?", (cid,)).fetchone()
                appeal_rows = conn.execute("SELECT * FROM appeals WHERE candidate_id = ? ORDER BY submitted_at DESC", (cid,)).fetchall()
                hist_rows = conn.execute("SELECT question_id, answer_text, result_json, saved_at FROM practice_history WHERE user_id = ?", (user["id"],)).fetchall()
            raw_text = cand_row["raw_text"] if cand_row else ""
            orig_file = cand_row["original_filename"] if cand_row else ""
            parsed = parse_resume(raw_text) if raw_text.strip() else None
            match = evaluate_match(parsed, active_job, weights, "bias_aware") if parsed else None
            payload["candidate"] = {
                "id": cid,
                "fileName": orig_file or "No file uploaded",
                "rawText": raw_text,
                "parsed": parsed,
                "match": match,
                "appeals": [
                    {
                        "id": a["id"],
                        "section": a["section"],
                        "message": a["message"],
                        "status": a["status"],
                        "resolutionNote": a["resolution_note"],
                        "submittedAt": a["submitted_at"],
                    }
                    for a in appeal_rows
                ],
                "practiceHistory": {
                    h["question_id"]: {
                        "answer": h["answer_text"],
                        "result": json.loads(h["result_json"]),
                        "savedAt": h["saved_at"],
                    }
                    for h in hist_rows
                },
            }
        else:
            scored = _score_queue(active_job, weights, scoring_mode, blind_mode)
            scored_kw = _score_queue(active_job, weights, "keyword", blind_mode)
            scored_aw = _score_queue(active_job, weights, "bias_aware", blind_mode)
            fairness = compute_fairness_audit(scored, threshold, scoring_mode)
            with get_conn() as conn:
                log_rows = conn.execute("SELECT * FROM audit_logs ORDER BY rowid DESC LIMIT 200").fetchall()
            payload["recruiter"] = {
                "candidates": [s["candidate"] for s in scored],
                "queue": scored,
                "fairness": fairness,
                "fairnessCompare": {
                    "keyword": compute_fairness_audit(scored_kw, threshold, "keyword"),
                    "bias_aware": compute_fairness_audit(scored_aw, threshold, "bias_aware"),
                },
                "auditLogs": [dict(lr) for lr in log_rows],
            }
        return jsonify(payload)

    # ------------------------------------------------------------------
    # Candidate Endpoints
    # ------------------------------------------------------------------
    @app.put("/api/candidate/consent")
    @require_role("candidate")
    def api_candidate_consent() -> Any:
        user = g.current_user
        body = request.get_json(silent=True) or {}
        consent = bool(body.get("consentGiven", user["consent_given"]))
        retention = int(body.get("retentionDays", user["retention_days"]))
        if retention not in (7, 30, 90):
            return jsonify({"error": "Retention period must be 7, 30, or 90 days."}), 400
        now = utc_now_iso()
        expires = (datetime.now(timezone.utc) + timedelta(days=retention)).replace(microsecond=0).isoformat().replace("+00:00", "Z")
        with get_conn() as conn:
            conn.execute(
                "UPDATE users SET consent_given = ?, consent_timestamp = ?, retention_days = ? WHERE id = ?",
                (1 if consent else 0, now, retention, user["id"]),
            )
            if user["candidate_id"]:
                conn.execute(
                    "UPDATE candidates SET consent_given = ?, consent_timestamp = ?, retention_expires_at = ?, updated_at = ? WHERE id = ?",
                    (1 if consent else 0, now, expires, now, user["candidate_id"]),
                )
        add_audit_log(user["display_name"], "Candidate", "Consent Updated" if consent else "Consent Withdrawn", user["candidate_id"] or "", f"Consent={consent}, Retention={retention}d.")
        return jsonify({"consentGiven": consent, "retentionDays": retention, "retentionExpiresAt": expires})

    @app.post("/api/candidate/resume/upload")
    @require_role("candidate")
    def api_upload_resume() -> Any:
        user = g.current_user
        if not user["consent_given"]:
            return jsonify({"error": "Consent is withdrawn. Re-grant consent before uploading a resume."}), 403
        if "file" not in request.files:
            return jsonify({"error": "No file attached under field 'file'."}), 400
        f = request.files["file"]
        orig_name = Path(f.filename or "resume.txt").name
        ext = Path(orig_name).suffix.lower()
        if ext not in config.ALLOWED_EXTENSIONS:
            return jsonify({"error": f"Unsupported file type '{ext}'. Allowed: .pdf, .docx, .txt"}), 400

        safe_name = f"{uuid.uuid4().hex}{ext}"
        dest = config.UPLOAD_DIR / safe_name
        f.save(str(dest))

        try:
            extracted_text, extractor = extract_text_from_file(dest, ext)
        except Exception as exc:
            if dest.exists():
                dest.unlink()
            return jsonify({"error": f"Could not extract text from {orig_name}: {exc}"}), 422

        if len(extracted_text.strip()) < 15:
            return jsonify({"error": "Extracted text is too short (scanned image PDFs may require OCR)."}), 422

        now = utc_now_iso()
        expires = (datetime.now(timezone.utc) + timedelta(days=int(user["retention_days"]))).replace(microsecond=0).isoformat().replace("+00:00", "Z")
        cid = user["candidate_id"]
        with get_conn() as conn:
            old = conn.execute("SELECT stored_filename FROM candidates WHERE id = ?", (cid,)).fetchone()
            if old and old["stored_filename"]:
                old_path = config.UPLOAD_DIR / Path(old["stored_filename"]).name
                if old_path.exists():
                    old_path.unlink()
            conn.execute(
                """
                UPDATE candidates
                SET raw_text = ?, stored_filename = ?, original_filename = ?, retention_expires_at = ?, updated_at = ?
                WHERE id = ?
                """,
                (extracted_text, safe_name, orig_name, expires, now, cid),
            )

        parsed = parse_resume(extracted_text)
        active_job = _fetch_job(get_setting("active_job_id", "jd-sde")) or _fetch_all_jobs()[0]
        match = evaluate_match(parsed, active_job, get_setting("weights", config.DEFAULT_WEIGHTS), "bias_aware")
        add_audit_log(user["display_name"], "Candidate", "Resume Parsed & Masked", f"{cid} · {orig_name}", f"Extracted via {extractor}. Masked {len(parsed['mask']['findings'])} direct identifier(s).")
        return jsonify({"fileName": orig_name, "extractor": extractor, "rawText": extracted_text, "parsed": parsed, "match": match})

    @app.post("/api/candidate/resume/text")
    @require_role("candidate")
    def api_save_resume_text() -> Any:
        user = g.current_user
        if not user["consent_given"]:
            return jsonify({"error": "Consent is withdrawn. Re-grant consent before processing."}), 403
        body = request.get_json(silent=True) or {}
        raw_text = str(body.get("rawText", "")).strip()
        file_name = Path(str(body.get("fileName", "pasted_resume_text.txt"))).name
        if len(raw_text) < 20:
            return jsonify({"error": "Please provide at least 20 characters of resume text."}), 400

        now = utc_now_iso()
        cid = user["candidate_id"]
        with get_conn() as conn:
            conn.execute(
                "UPDATE candidates SET raw_text = ?, original_filename = ?, updated_at = ? WHERE id = ?",
                (raw_text, file_name, now, cid),
            )

        parsed = parse_resume(raw_text)
        active_job = _fetch_job(get_setting("active_job_id", "jd-sde")) or _fetch_all_jobs()[0]
        match = evaluate_match(parsed, active_job, get_setting("weights", config.DEFAULT_WEIGHTS), "bias_aware")
        add_audit_log(user["display_name"], "Candidate", "Resume Text Parsed", file_name, f"Masked {len(parsed['mask']['findings'])} identifier(s) locally on Flask server.")
        return jsonify({"fileName": file_name, "extractor": "Direct Text Input", "rawText": raw_text, "parsed": parsed, "match": match})

    @app.delete("/api/candidate/resume")
    @require_role("candidate")
    def api_delete_resume() -> Any:
        user = g.current_user
        cid = user["candidate_id"]
        with get_conn() as conn:
            old = conn.execute("SELECT stored_filename FROM candidates WHERE id = ?", (cid,)).fetchone()
            if old and old["stored_filename"]:
                old_path = config.UPLOAD_DIR / Path(old["stored_filename"]).name
                if old_path.exists():
                    old_path.unlink()
            conn.execute(
                "UPDATE candidates SET raw_text = '', stored_filename = NULL, original_filename = NULL, updated_at = ? WHERE id = ?",
                (utc_now_iso(), cid),
            )
        add_audit_log(user["display_name"], "Candidate", "Resume Data Deleted", cid or "", "Candidate exercised immediate deletion right.")
        return jsonify({"ok": True})

    @app.get("/api/candidate/match")
    @require_role("candidate")
    def api_candidate_match() -> Any:
        user = g.current_user
        job_id = request.args.get("jobId") or get_setting("active_job_id", "jd-sde")
        job = _fetch_job(job_id) or _fetch_all_jobs()[0]
        with get_conn() as conn:
            row = conn.execute("SELECT raw_text FROM candidates WHERE id = ?", (user["candidate_id"],)).fetchone()
        if not row or not row["raw_text"].strip():
            return jsonify({"parsed": None, "match": None, "job": job})
        parsed = parse_resume(row["raw_text"])
        match = evaluate_match(parsed, job, get_setting("weights", config.DEFAULT_WEIGHTS), "bias_aware")
        jd_audit = analyze_job_description(job["description"], job["title"])
        return jsonify({"parsed": parsed, "match": match, "job": job, "jdAudit": jd_audit})

    @app.post("/api/candidate/appeals")
    @require_role("candidate")
    def api_submit_appeal() -> Any:
        user = g.current_user
        body = request.get_json(silent=True) or {}
        section = str(body.get("section", "Skills")).strip()
        message = str(body.get("message", "")).strip()
        if len(message) < 8:
            return jsonify({"error": "Please describe the extraction issue clearly (8+ chars)."}), 400
        now = utc_now_iso()
        with get_conn() as conn:
            count = conn.execute("SELECT COUNT(*) FROM appeals").fetchone()[0]
            aid = f"APL-{401 + count}"
            conn.execute(
                "INSERT INTO appeals (id, candidate_id, section, message, status, resolution_note, submitted_at) VALUES (?, ?, ?, ?, 'Open', '', ?)",
                (aid, user["candidate_id"], section, message, now),
            )
        add_audit_log(user["candidate_id"] or user["display_name"], "Candidate", "Appeal Submitted", f"{aid} · {section}", message)
        return jsonify({"id": aid, "section": section, "message": message, "status": "Open", "submittedAt": now}), 201

    @app.post("/api/interview/evaluate")
    @require_auth
    def api_interview_evaluate() -> Any:
        user = g.current_user
        body = request.get_json(silent=True) or {}
        qid = str(body.get("questionId", "")).strip()
        answer = str(body.get("answer", "")).strip()
        if len(answer) < 10:
            return jsonify({"error": "Please type at least 10 characters for rubric feedback."}), 400
        try:
            result = evaluate_practice_answer(qid, answer)
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 404
        now = utc_now_iso()
        with get_conn() as conn:
            conn.execute(
                """
                INSERT INTO practice_history (user_id, question_id, answer_text, result_json, saved_at)
                VALUES (?, ?, ?, ?, ?)
                ON CONFLICT(user_id, question_id) DO UPDATE SET
                  answer_text = excluded.answer_text,
                  result_json = excluded.result_json,
                  saved_at = excluded.saved_at
                """,
                (user["id"], qid, answer, json.dumps(result), now),
            )
        return jsonify({"questionId": qid, "answer": answer, "result": result, "savedAt": now})

    # ------------------------------------------------------------------
    # Jobs & JD Bias Analyzer
    # ------------------------------------------------------------------
    @app.get("/api/jobs")
    @require_auth
    def api_list_jobs() -> Any:
        return jsonify({"jobs": _fetch_all_jobs()})

    @app.post("/api/jobs/analyze")
    @require_auth
    def api_analyze_jd() -> Any:
        body = request.get_json(silent=True) or {}
        text = str(body.get("description", ""))
        title = str(body.get("title", ""))
        if body.get("neutralize"):
            text = apply_neutral_suggestions(text)
        return jsonify({"description": text, "analysis": analyze_job_description(text, title)})

    @app.post("/api/jobs")
    @require_role("recruiter")
    def api_create_job() -> Any:
        user = g.current_user
        body = request.get_json(silent=True) or {}
        title = str(body.get("title", "")).strip()
        desc = str(body.get("description", "")).strip()
        req_skills = body.get("requiredSkills", [])
        pref_skills = body.get("preferredSkills", [])
        if isinstance(req_skills, str):
            req_skills = [s.strip() for s in req_skills.split(",") if s.strip()]
        if isinstance(pref_skills, str):
            pref_skills = [s.strip() for s in pref_skills.split(",") if s.strip()]
        if not title or not req_skills or not desc:
            return jsonify({"error": "title, requiredSkills, and description are required."}), 400
        job_id = f"jd-{uuid.uuid4().hex[:8]}"
        now = utc_now_iso()
        with get_conn() as conn:
            conn.execute(
                """
                INSERT INTO jobs (id, title, department, location, experience_level, education_req,
                                  required_skills_json, preferred_skills_json, description, created_by, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    job_id,
                    title,
                    str(body.get("department", "Custom Role")),
                    str(body.get("location", "Campus")),
                    str(body.get("experienceLevel", "Entry-level / Custom")),
                    str(body.get("educationReq", "Relevant degree / equivalent skills")),
                    json.dumps(req_skills),
                    json.dumps(pref_skills),
                    desc,
                    user["display_name"],
                    now,
                ),
            )
        set_setting("active_job_id", job_id)
        add_audit_log(user["display_name"], "Recruiter", "JD Created", job_id, f'Created role "{title}" with {len(req_skills)} required skills.')
        return jsonify({"job": _fetch_job(job_id)}), 201

    @app.put("/api/jobs/<job_id>")
    @require_role("recruiter")
    def api_update_job(job_id: str) -> Any:
        user = g.current_user
        body = request.get_json(silent=True) or {}
        existing = _fetch_job(job_id)
        if not existing:
            return jsonify({"error": "Job not found."}), 404
        desc = str(body.get("description", existing["description"]))
        with get_conn() as conn:
            conn.execute("UPDATE jobs SET description = ?, updated_at = ? WHERE id = ?", (desc, utc_now_iso(), job_id))
        analysis = analyze_job_description(desc, existing["title"])
        add_audit_log(user["display_name"], "Recruiter", "JD Updated", job_id, f"Updated JD wording; neutrality score now {analysis['neutralityScore']}%.")
        return jsonify({"job": _fetch_job(job_id), "analysis": analysis})

    @app.delete("/api/jobs/<job_id>")
    @require_role("recruiter")
    def api_delete_job(job_id: str) -> Any:
        user = g.current_user
        jobs = _fetch_all_jobs()
        if len(jobs) <= 1:
            return jsonify({"error": "Cannot delete the last remaining job description."}), 400
        existing = _fetch_job(job_id)
        if not existing:
            return jsonify({"error": "Job not found."}), 404
        with get_conn() as conn:
            conn.execute("DELETE FROM jobs WHERE id = ?", (job_id,))
        remaining = _fetch_all_jobs()
        if get_setting("active_job_id", "") == job_id and remaining:
            set_setting("active_job_id", remaining[0]["id"])
        add_audit_log(user["display_name"], "Recruiter", "JD Deleted", job_id, f'Removed role "{existing["title"]}".')
        return jsonify({"ok": True, "activeJobId": get_setting("active_job_id", remaining[0]["id"])})

    # ------------------------------------------------------------------
    # Recruiter Settings, Queue, Overrides, Fairness & ML Benchmark
    # ------------------------------------------------------------------
    @app.put("/api/recruiter/settings")
    @require_role("recruiter")
    def api_update_settings() -> Any:
        user = g.current_user
        body = request.get_json(silent=True) or {}
        changed: list[str] = []
        if "activeJobId" in body:
            set_setting("active_job_id", str(body["activeJobId"]))
            changed.append(f"activeJob={body['activeJobId']}")
        if "weights" in body and isinstance(body["weights"], dict):
            clean_w = {k: max(0, int(body["weights"].get(k, 0))) for k in ("skills", "projects", "experience", "education")}
            if sum(clean_w.values()) <= 0:
                return jsonify({"error": "At least one criterion weight must be > 0."}), 400
            set_setting("weights", clean_w)
            changed.append(f"weights={clean_w}")
        if "threshold" in body:
            th = max(20, min(95, int(body["threshold"])))
            set_setting("threshold", th)
            changed.append(f"threshold={th}%")
        if "scoringMode" in body and body["scoringMode"] in ("bias_aware", "keyword"):
            set_setting("scoring_mode", body["scoringMode"])
            changed.append(f"mode={body['scoringMode']}")
        if "blindMode" in body:
            set_setting("blind_mode", bool(body["blindMode"]))
            changed.append(f"blindMode={bool(body['blindMode'])}")
        if changed and body.get("logChange", True):
            add_audit_log(user["display_name"], "Recruiter", "Criteria / Setting Updated", "Screening Config", ", ".join(changed))
        return jsonify({"ok": True, "changed": changed})

    @app.get("/api/recruiter/queue")
    @require_role("recruiter")
    def api_recruiter_queue() -> Any:
        job_id = request.args.get("jobId") or get_setting("active_job_id", "jd-sde")
        job = _fetch_job(job_id) or _fetch_all_jobs()[0]
        weights = get_setting("weights", config.DEFAULT_WEIGHTS)
        mode = request.args.get("mode") or get_setting("scoring_mode", "bias_aware")
        blind = bool(get_setting("blind_mode", True))
        return jsonify({"job": job, "queue": _score_queue(job, weights, mode, blind)})

    @app.post("/api/recruiter/candidates/<cid>/reveal")
    @require_role("recruiter")
    def api_reveal_identity(cid: str) -> Any:
        user = g.current_user
        with get_conn() as conn:
            row = conn.execute("SELECT * FROM candidates WHERE id = ?", (cid,)).fetchone()
            if not row:
                return jsonify({"error": "Candidate not found."}), 404
            conn.execute("UPDATE candidates SET identity_revealed = 1, updated_at = ? WHERE id = ?", (utc_now_iso(), cid))
            updated = conn.execute("SELECT * FROM candidates WHERE id = ?", (cid,)).fetchone()
        add_audit_log(user["display_name"], "Recruiter", "Identity Revealed", cid, "Reviewer explicitly unmasked identity during interview review stage.")
        return jsonify({"realName": updated["real_name"], "realEmail": updated["real_email"], "identityRevealed": True})

    @app.post("/api/recruiter/candidates/<cid>/decision")
    @require_role("recruiter")
    def api_record_decision(cid: str) -> Any:
        user = g.current_user
        body = request.get_json(silent=True) or {}
        decision = str(body.get("decision", "")).strip()
        note = str(body.get("note", "")).strip()
        if decision not in ("Shortlisted", "Hold", "Rejected", "Pending Review"):
            return jsonify({"error": "Invalid decision value."}), 400

        with get_conn() as conn:
            row = conn.execute("SELECT * FROM candidates WHERE id = ?", (cid,)).fetchone()
            if not row:
                return jsonify({"error": "Candidate not found."}), 404

        job = _fetch_job(get_setting("active_job_id", "jd-sde")) or _fetch_all_jobs()[0]
        weights = get_setting("weights", config.DEFAULT_WEIGHTS)
        mode = get_setting("scoring_mode", "bias_aware")
        threshold = int(get_setting("threshold", config.DEFAULT_THRESHOLD))
        match = evaluate_match(parse_resume(row["raw_text"]), job, weights, mode) if row["raw_text"].strip() else {"activeScore": 0}
        is_override = (match["activeScore"] >= threshold and decision == "Rejected") or (
            match["activeScore"] < threshold and decision == "Shortlisted"
        )
        if is_override and len(note) < 5:
            return jsonify({"error": "Justification note (5+ chars) is mandatory when overriding the AI cutoff suggestion."}), 400

        now = utc_now_iso()
        with get_conn() as conn:
            conn.execute(
                "UPDATE candidates SET human_decision = ?, override_note = ?, reviewed_at = ?, reviewed_by = ?, updated_at = ? WHERE id = ?",
                (decision, note, now, user["display_name"], now, cid),
            )
        action = "Human Override Recorded" if is_override else "Human Decision Recorded"
        add_audit_log(
            user["display_name"],
            "Recruiter",
            action,
            cid,
            f"Decision={decision} (Score: {match['activeScore']}%, Cutoff: {threshold}%). {('Note: ' + note) if note else ''}".strip(),
        )
        return jsonify({"ok": True, "decision": decision, "isOverride": is_override, "reviewedAt": now})

    @app.post("/api/recruiter/appeals/<aid>/resolve")
    @require_role("recruiter")
    def api_resolve_appeal(aid: str) -> Any:
        user = g.current_user
        body = request.get_json(silent=True) or {}
        note = str(body.get("resolutionNote", "Reviewed by human recruiter.")).strip()
        with get_conn() as conn:
            row = conn.execute("SELECT * FROM appeals WHERE id = ?", (aid,)).fetchone()
            if not row:
                return jsonify({"error": "Appeal not found."}), 404
            conn.execute(
                "UPDATE appeals SET status = 'Resolved', resolution_note = ?, resolved_at = ? WHERE id = ?",
                (note, utc_now_iso(), aid),
            )
        add_audit_log(user["display_name"], "Recruiter", "Appeal Resolved", f"{row['candidate_id']} · {aid}", note)
        return jsonify({"ok": True, "status": "Resolved"})

    @app.get("/api/fairness/audit")
    @require_role("recruiter")
    def api_fairness_audit() -> Any:
        job_id = request.args.get("jobId") or get_setting("active_job_id", "jd-sde")
        job = _fetch_job(job_id) or _fetch_all_jobs()[0]
        weights = get_setting("weights", config.DEFAULT_WEIGHTS)
        threshold = int(request.args.get("threshold") or get_setting("threshold", config.DEFAULT_THRESHOLD))
        mode = request.args.get("mode") or get_setting("scoring_mode", "bias_aware")
        scored = _score_queue(job, weights, mode, True)
        return jsonify(compute_fairness_audit(scored, threshold, mode))

    @app.post("/api/fairness/signoff")
    @require_role("recruiter")
    def api_fairness_signoff() -> Any:
        user = g.current_user
        job_id = get_setting("active_job_id", "jd-sde")
        job = _fetch_job(job_id) or _fetch_all_jobs()[0]
        weights = get_setting("weights", config.DEFAULT_WEIGHTS)
        threshold = int(get_setting("threshold", config.DEFAULT_THRESHOLD))
        mode = get_setting("scoring_mode", "bias_aware")
        audit = compute_fairness_audit(_score_queue(job, weights, mode, True), threshold, mode)
        add_audit_log(
            user["display_name"],
            "Recruiter",
            "Fairness Audit Logged",
            job["id"],
            f"Mode={mode}, Cutoff={threshold}%, DPD={audit['dpd']:.2f}, DIR={audit['dir']:.2f}, EOD={audit['eod']:.2f}, Alerts={len(audit['alerts'])}.",
        )
        return jsonify({"ok": True, "audit": audit})

    @app.get("/api/ml/benchmark")
    @require_role("recruiter")
    def api_ml_benchmark() -> Any:
        if "result" not in ml_cache:
            ml_cache["result"] = run_ml_baseline_benchmark()
        return jsonify(ml_cache["result"])

    # ------------------------------------------------------------------
    # Audit Logs & Exports
    # ------------------------------------------------------------------
    @app.get("/api/audit/logs")
    @require_role("recruiter")
    def api_audit_logs() -> Any:
        with get_conn() as conn:
            rows = conn.execute("SELECT * FROM audit_logs ORDER BY rowid DESC LIMIT 500").fetchall()
        return jsonify({"logs": [dict(r) for r in rows]})

    @app.get("/api/audit/export.csv")
    @require_role("recruiter")
    def api_export_csv() -> Any:
        with get_conn() as conn:
            rows = conn.execute("SELECT * FROM audit_logs ORDER BY rowid DESC").fetchall()
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(["LogID", "Timestamp", "Actor", "Role", "Action", "Target", "Details"])
        for r in rows:
            writer.writerow([r["id"], r["timestamp"], r["actor"], r["role"], r["action"], r["target"], r["details"]])
        return Response(
            buf.getvalue(),
            mimetype="text/csv",
            headers={"Content-Disposition": "attachment; filename=fairscreen_audit_log.csv"},
        )

    @app.get("/api/audit/export.json")
    @require_role("recruiter")
    def api_export_json() -> Any:
        job = _fetch_job(get_setting("active_job_id", "jd-sde")) or _fetch_all_jobs()[0]
        weights = get_setting("weights", config.DEFAULT_WEIGHTS)
        threshold = int(get_setting("threshold", config.DEFAULT_THRESHOLD))
        mode = get_setting("scoring_mode", "bias_aware")
        fairness = compute_fairness_audit(_score_queue(job, weights, mode, True), threshold, mode)
        with get_conn() as conn:
            rows = conn.execute("SELECT * FROM audit_logs ORDER BY rowid DESC").fetchall()
        payload = {
            "modelVersion": config.MODEL_VERSION,
            "exportedAt": utc_now_iso(),
            "activeJob": job["title"],
            "scoringMode": mode,
            "cutoffThreshold": threshold,
            "weights": weights,
            "fairnessSnapshot": fairness,
            "auditLogs": [dict(r) for r in rows],
        }
        return Response(
            json.dumps(payload, indent=2),
            mimetype="application/json",
            headers={"Content-Disposition": "attachment; filename=fairscreen_governance_report.json"},
        )

    @app.post("/api/admin/reset-demo")
    @require_role("recruiter")
    def api_reset_demo() -> Any:
        init_db(reset=True)
        return jsonify({"ok": True, "message": "Database reset to synthetic demo seed."})

    return app


app = create_app()

if __name__ == "__main__":
    print("=" * 64)
    print("  FairScreen — Full-Stack Server Starting")
    print("  URL:      http://127.0.0.1:5000")
    print("  Candidate Demo: candidate@fairscreen.demo / FairDemo@2026")
    print("  Recruiter Demo: recruiter@fairscreen.demo / FairAdmin@2026")
    print("=" * 64)
    app.run(host="127.0.0.1", port=5000, debug=False)
