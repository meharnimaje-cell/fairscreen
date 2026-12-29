"""Automated functional, parsing, masking, fairness, RBAC & privacy tests (Module 7)."""
from __future__ import annotations

import io
import json
from pathlib import Path

import docx
import pymupdf
import pytest

from app import create_app
from backend import config
from backend.database import init_db
from backend.fairness import compute_fairness_audit
from backend.jd_analyzer import analyze_job_description, apply_neutral_suggestions
from backend.matcher import evaluate_match, run_ml_baseline_benchmark
from backend.parser import extract_text_from_file, parse_resume


@pytest.fixture()
def client(tmp_path: Path):
    db_file = tmp_path / "test_fairscreen.db"
    up_dir = tmp_path / "uploads"
    up_dir.mkdir(parents=True, exist_ok=True)
    app = create_app({"TESTING": True, "DB_PATH": str(db_file), "UPLOAD_DIR": str(up_dir)})
    init_db(db_path=db_file, reset=True)
    config.DB_PATH = db_file
    config.UPLOAD_DIR = up_dir
    with app.test_client() as c:
        yield c


def _login(client, email: str, password: str):
    resp = client.post("/api/auth/login", json={"email": email, "password": password, "consent": True})
    assert resp.status_code == 200, resp.get_data(as_text=True)
    return resp.get_json()["token"]


def test_health_endpoint(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    data = r.get_json()
    assert data["status"] == "ok"
    assert "PyMuPDF" in data["stack"]
    assert "scikit-learn" in data["stack"]


def test_rbac_protection(client):
    # Unauthenticated blocked
    assert client.get("/api/recruiter/queue").status_code == 401
    # Candidate cannot access recruiter endpoints
    cand_tok = _login(client, "candidate@fairscreen.demo", "FairDemo@2026")
    headers = {"Authorization": f"Bearer {cand_tok}"}
    assert client.get("/api/recruiter/queue", headers=headers).status_code == 403
    assert client.get("/api/ml/benchmark", headers=headers).status_code == 403
    assert client.get("/api/audit/logs", headers=headers).status_code == 403


def test_blind_mode_server_side_redaction(client):
    rec_tok = _login(client, "recruiter@fairscreen.demo", "FairAdmin@2026")
    headers = {"Authorization": f"Bearer {rec_tok}"}
    r = client.get("/api/recruiter/queue", headers=headers)
    assert r.status_code == 200
    items = r.get_json()["queue"]
    assert len(items) == 6
    first = items[0]["candidate"]
    assert "Synthetic" not in first["realName"]
    assert first["realEmail"] == "masked@blind-review.local"

    # Reveal logs audit entry and returns real synthetic name
    rev = client.post(f"/api/recruiter/candidates/{first['id']}/reveal", headers=headers)
    assert rev.status_code == 200
    assert rev.get_json()["identityRevealed"] is True


def test_identifier_masking_and_proxy_warnings():
    raw = (
        "Sneha Patil\n"
        "sneha.p@example.edu | +91 98234 55102\n"
        "Pronouns: she/her | Age: 21 | DOB: 12/05/2005\n"
        "Girls Hostel Block B\n"
        "EDUCATION\nB.Tech IT 2026 CGPA: 8.8\n"
        "SKILLS\nPython, RESTful web services, automated testing, GitHub\n"
        "Leadership: Women in Tech\n"
    )
    parsed = parse_resume(raw)
    masked = parsed["mask"]["maskedText"]
    assert "sneha.p@example.edu" not in masked
    assert "98234 55102" not in masked
    assert "she/her" not in masked.lower()
    assert "Sneha Patil" not in masked
    assert "[EMAIL_MASKED]" in masked
    assert any("Women in Tech" in pw["term"] for pw in parsed["mask"]["proxyWarnings"])
    inferred_names = {x["skill"] for x in parsed["inferredSkills"]}
    assert "REST API" in inferred_names
    assert "Unit Testing" in inferred_names
    assert "Git" in inferred_names


def test_jd_bias_detection_no_overlap_double_count():
    jd = "Seeking a young energetic rockstar. He will maintain REST API services."
    res = analyze_job_description(jd, "Junior Dev")
    phrases = [f["phrase"].lower() for f in res["flags"]]
    assert phrases.count("young energetic") == 1
    assert phrases.count("rockstar") == 1
    assert phrases.count("he will maintain") == 1
    assert not any(p == "he will" for p in phrases)
    clean = apply_neutral_suggestions(jd)
    assert analyze_job_description(clean, "Junior Dev")["neutralityScore"] == 100


def test_pdf_and_docx_real_extraction(tmp_path: Path):
    sample = "Aarav Test\nemail@test.edu\nSKILLS\nPython, SQL, Git\nPROJECTS\n- Built REST API"
    pdf_path = tmp_path / "resume.pdf"
    doc = pymupdf.open()
    page = doc.new_page()
    page.insert_textbox(pymupdf.Rect(40, 40, 540, 400), sample, fontsize=11)
    doc.save(str(pdf_path))
    doc.close()

    extracted_pdf, engine_pdf = extract_text_from_file(pdf_path, ".pdf")
    assert "Python" in extracted_pdf and "PyMuPDF" in engine_pdf

    docx_path = tmp_path / "resume.docx"
    d = docx.Document()
    for line in sample.splitlines():
        d.add_paragraph(line)
    d.save(str(docx_path))

    extracted_docx, engine_docx = extract_text_from_file(docx_path, ".docx")
    assert "REST API" in extracted_docx and engine_docx == "python-docx"


def test_candidate_upload_appeal_delete_flow(client):
    tok = _login(client, "candidate@fairscreen.demo", "FairDemo@2026")
    headers = {"Authorization": f"Bearer {tok}"}

    # Upload real DOCX via multipart
    buf = io.BytesIO()
    d = docx.Document()
    d.add_paragraph("Demo Student")
    d.add_paragraph("demo@example.edu | 9876543210")
    d.add_paragraph("SKILLS\nPython, SQL, REST API, Git, Unit Testing")
    d.add_paragraph("PROJECTS\nAPI Tool\n- Built Flask REST API and pytest suite.")
    d.save(buf)
    buf.seek(0)

    up = client.post(
        "/api/candidate/resume/upload",
        data={"file": (buf, "demo_student.docx")},
        content_type="multipart/form-data",
        headers=headers,
    )
    assert up.status_code == 200
    assert up.get_json()["extractor"] == "python-docx"
    assert "demo@example.edu" not in up.get_json()["parsed"]["mask"]["maskedText"]

    # Submit appeal
    apl = client.post(
        "/api/candidate/appeals",
        json={"section": "Skills", "message": "Please verify RESTful web service mapping."},
        headers=headers,
    )
    assert apl.status_code == 201
    aid = apl.get_json()["id"]

    # Evaluate interview answer & persist
    ev = client.post(
        "/api/interview/evaluate",
        json={
            "questionId": "q-py-1",
            "answer": "In my project I used a mutable list for ordered items, an immutable tuple for fixed config, and a hash dictionary for O(1) key-value lookup in JSON API payloads. As a result, latency improved.",
        },
        headers=headers,
    )
    assert ev.status_code == 200
    assert ev.get_json()["result"]["overall"] >= 60

    # Recruiter resolves appeal
    rec_tok = _login(client, "recruiter@fairscreen.demo", "FairAdmin@2026")
    rec_headers = {"Authorization": f"Bearer {rec_tok}"}
    res_apl = client.post(f"/api/recruiter/appeals/{aid}/resolve", json={"resolutionNote": "Verified equivalent skill."}, headers=rec_headers)
    assert res_apl.status_code == 200

    # Immediate deletion works
    dl = client.delete("/api/candidate/resume", headers=headers)
    assert dl.status_code == 200


def test_override_requires_justification_and_exports_work(client):
    rec_tok = _login(client, "recruiter@fairscreen.demo", "FairAdmin@2026")
    headers = {"Authorization": f"Bearer {rec_tok}"}

    # Override high-score candidate to Rejected without reason must fail 400
    bad = client.post("/api/recruiter/candidates/CAND-1041/decision", json={"decision": "Rejected", "note": ""}, headers=headers)
    assert bad.status_code == 400

    good = client.post(
        "/api/recruiter/candidates/CAND-1041/decision",
        json={"decision": "Rejected", "note": "Role filled earlier in cycle; invite to next drive."},
        headers=headers,
    )
    assert good.status_code == 200
    assert good.get_json()["isOverride"] is True

    csv_resp = client.get("/api/audit/export.csv", headers=headers)
    assert csv_resp.status_code == 200
    assert "Human Override Recorded" in csv_resp.get_data(as_text=True)

    json_resp = client.get("/api/audit/export.json", headers=headers)
    assert json_resp.status_code == 200
    payload = json.loads(json_resp.get_data(as_text=True))
    assert "fairnessSnapshot" in payload and len(payload["auditLogs"]) >= 4


def test_ml_benchmark_and_fairness_audit():
    bench = run_ml_baseline_benchmark()
    assert len(bench["models"]) == 3
    assert all(m["accuracy"] >= 70.0 for m in bench["models"])
    assert all(m["f1"] >= 60.0 for m in bench["models"])

    sample_scored = [
        {"candidate": {"auditGroup": "Group A", "qualifiedBenchmark": True}, "match": {"weightedScore": 80, "keywordScore": 80}},
        {"candidate": {"auditGroup": "Group B", "qualifiedBenchmark": True}, "match": {"weightedScore": 78, "keywordScore": 42}},
    ]
    kw_audit = compute_fairness_audit(sample_scored, threshold=65, scoring_mode="keyword")
    aw_audit = compute_fairness_audit(sample_scored, threshold=65, scoring_mode="bias_aware")
    assert kw_audit["dpd"] == 1.0 and len(kw_audit["alerts"]) >= 2
    assert aw_audit["dpd"] == 0.0 and len(aw_audit["alerts"]) == 0


def test_register_new_candidate(client):
    r = client.post(
        "/api/auth/register",
        json={"displayName": "Test Student", "email": "new@college.edu", "password": "Password123", "consent": True},
    )
    assert r.status_code == 201
    tok = r.get_json()["token"]
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {tok}"})
    assert me.status_code == 200
    assert me.get_json()["user"]["role"] == "candidate"


def test_cors_preflight_and_cloud_origin(client, monkeypatch):
    monkeypatch.setenv("FAIRSCREEN_ALLOWED_ORIGINS", "https://meharnimaje-cell.github.io")
    pre = client.options("/api/health", headers={"Origin": "http://127.0.0.1:5500"})
    assert pre.status_code == 204
    assert pre.headers.get("Access-Control-Allow-Origin") == "http://127.0.0.1:5500"

    cloud = client.get("/api/health", headers={"Origin": "https://meharnimaje-cell.github.io"})
    assert cloud.status_code == 200
    assert cloud.headers.get("Access-Control-Allow-Origin") == "https://meharnimaje-cell.github.io"


def test_job_crud_and_last_job_guard(client):
    tok = _login(client, "recruiter@fairscreen.demo", "FairAdmin@2026")
    headers = {"Authorization": f"Bearer {tok}"}

    created = client.post(
        "/api/jobs",
        json={"title": "QA Intern", "location": "Nagpur", "requiredSkills": "Python, Unit Testing", "description": "Test web apps."},
        headers=headers,
    )
    assert created.status_code == 201
    jid = created.get_json()["job"]["id"]

    deleted = client.delete(f"/api/jobs/{jid}", headers=headers)
    assert deleted.status_code == 200

    # Cannot delete the last remaining job
    all_jobs = client.get("/api/jobs", headers=headers).get_json()["jobs"]
    for j in all_jobs[:-1]:
        assert client.delete(f"/api/jobs/{j['id']}", headers=headers).status_code == 200
    blocked = client.delete(f"/api/jobs/{all_jobs[-1]['id']}", headers=headers)
    assert blocked.status_code == 400


def test_retention_purge_deletes_expired_resumes(client):
    from backend.database import get_conn, purge_expired_resumes

    with get_conn() as conn:
        conn.execute("UPDATE candidates SET retention_expires_at = '2020-01-01T00:00:00Z' WHERE id = 'CAND-1045'")
    removed = purge_expired_resumes()
    assert removed >= 1
    with get_conn() as conn:
        row = conn.execute("SELECT raw_text FROM candidates WHERE id = 'CAND-1045'").fetchone()
    assert row["raw_text"] == ""


def test_favicon_no_404(client):
    r = client.get("/favicon.ico")
    assert r.status_code == 204
