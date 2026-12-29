"""SQLite database layer with parameterized queries, synthetic seeding & retention cleanup."""
from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Iterator

from werkzeug.security import generate_password_hash

from backend import config


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


@contextmanager
def get_conn(db_path: Path | None = None) -> Iterator[sqlite3.Connection]:
    path = db_path or config.DB_PATH
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(path))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('candidate', 'recruiter')),
    password_hash TEXT NOT NULL,
    candidate_id TEXT,
    consent_given INTEGER NOT NULL DEFAULT 1,
    consent_timestamp TEXT,
    retention_days INTEGER NOT NULL DEFAULT 30,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    department TEXT NOT NULL,
    location TEXT NOT NULL,
    experience_level TEXT NOT NULL,
    education_req TEXT NOT NULL,
    required_skills_json TEXT NOT NULL,
    preferred_skills_json TEXT NOT NULL,
    description TEXT NOT NULL,
    created_by TEXT NOT NULL DEFAULT 'system',
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS candidates (
    id TEXT PRIMARY KEY,
    masked_display_name TEXT NOT NULL,
    real_name TEXT NOT NULL,
    real_email TEXT NOT NULL,
    audit_group TEXT NOT NULL,
    qualified_benchmark INTEGER NOT NULL DEFAULT 0,
    consent_given INTEGER NOT NULL DEFAULT 1,
    consent_timestamp TEXT,
    raw_text TEXT NOT NULL,
    stored_filename TEXT,
    original_filename TEXT,
    retention_expires_at TEXT,
    human_decision TEXT NOT NULL DEFAULT 'Pending Review',
    override_note TEXT NOT NULL DEFAULT '',
    reviewed_at TEXT,
    reviewed_by TEXT,
    identity_revealed INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS appeals (
    id TEXT PRIMARY KEY,
    candidate_id TEXT NOT NULL,
    section TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Open',
    resolution_note TEXT NOT NULL DEFAULT '',
    submitted_at TEXT NOT NULL,
    resolved_at TEXT,
    FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS practice_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    question_id TEXT NOT NULL,
    answer_text TEXT NOT NULL,
    result_json TEXT NOT NULL,
    saved_at TEXT NOT NULL,
    UNIQUE(user_id, question_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    timestamp TEXT NOT NULL,
    actor TEXT NOT NULL,
    role TEXT NOT NULL,
    action TEXT NOT NULL,
    target TEXT NOT NULL,
    details TEXT NOT NULL
);
"""


SEED_JOBS = [
    {
        "id": "jd-sde",
        "title": "Junior Software Developer",
        "department": "Campus Placement · IT Engineering",
        "location": "Nagpur / Hybrid",
        "experience_level": "0–1 years (Entry-level / Fresher)",
        "education_req": "B.Tech / B.E. in IT, CSE or related field",
        "required_skills": ["Python", "SQL", "REST API", "Git", "Data Structures", "Unit Testing"],
        "preferred_skills": ["Flask", "JavaScript", "Docker", "Agile"],
        "description": (
            "We are seeking a young energetic rockstar Junior Software Developer to join our engineering team. "
            "He will maintain backend services, build REST API endpoints in Python, and write clean SQL queries.\n\n"
            "Required Skills:\n- Strong fundamentals in Python, Data Structures, and SQL\n"
            "- Experience building or consuming REST API services\n- Version control using Git and familiarity with Unit Testing\n"
            "- Education: B.Tech / B.E. in IT, CSE or related discipline\n\n"
            "Preferred Skills:\n- Exposure to Flask or Django, JavaScript, Docker, and Agile workflows\n"
            "- Hands-on academic project experience demonstrating problem solving."
        ),
    },
    {
        "id": "jd-data",
        "title": "Data Analyst Intern",
        "department": "Analytics & BI Cohort",
        "location": "Pune / Remote",
        "experience_level": "Internship / Final Year Student",
        "education_req": "B.Tech / B.Sc in IT, Data Science or Statistics",
        "required_skills": ["Python", "SQL", "Pandas", "Statistics", "Data Visualization", "Excel"],
        "preferred_skills": ["Power BI", "Machine Learning", "Data Cleaning", "Communication"],
        "description": (
            "Looking for a detail-oriented Data Analyst Intern and native English speaker who thrives under aggressive deadlines. "
            "The candidate will clean datasets, compute descriptive Statistics, and build dashboards.\n\n"
            "Required Skills:\n- Proficiency in Python, Pandas, SQL, and Excel\n"
            "- Solid grasp of Statistics and Data Visualization principles\n"
            "- Degree track: B.Tech / B.Sc in IT, Data Science or Statistics\n\n"
            "Preferred Skills:\n- Hands-on projects using Power BI or Tableau, Data Cleaning pipelines, and introductory Machine Learning\n"
            "- Clear stakeholder Communication."
        ),
    },
    {
        "id": "jd-fullstack",
        "title": "Full Stack Trainee",
        "department": "Web Platform Engineering",
        "location": "Nagpur / On-site",
        "experience_level": "0–1 years (Graduate Trainee)",
        "education_req": "B.Tech / MCA / BCA in Computer Science or IT",
        "required_skills": ["HTML", "CSS", "JavaScript", "React", "REST API", "SQL"],
        "preferred_skills": ["Node.js", "Python", "Git", "Responsive Design"],
        "description": (
            "We need a coding ninja and digital native to help design and deliver responsive web portals. "
            "Work with senior mentors on frontend components and backend API integrations.\n\n"
            "Required Skills:\n- Strong foundation in HTML, CSS, JavaScript, and React\n"
            "- Understanding of REST API integration and relational SQL databases\n"
            "- Education: B.Tech / MCA / BCA in IT or Computer Science\n\n"
            "Preferred Skills:\n- Familiarity with Node.js or Python (Flask), Git collaboration, and Responsive Design accessibility."
        ),
    },
]

SEED_CANDIDATES = [
    {
        "id": "CAND-1041",
        "masked_display_name": "Candidate A-1041",
        "real_name": "Aarav Deshmukh (Synthetic)",
        "real_email": "aarav.d@synthetic.demo",
        "audit_group": "Group A",
        "qualified_benchmark": 1,
        "original_filename": "aarav_deshmukh_2026.txt",
        "human_decision": "Pending Review",
        "override_note": "",
        "reviewed_at": None,
        "raw_text": (
            "Name: Aarav Deshmukh\n"
            "Email: aarav.deshmukh26@example.com\n"
            "Phone: +91 98234 55102\n"
            "Gender: Male (he/him) | Age: 21 | DOB: 14/05/2005\n"
            "Address: 42 Dharampeth, Nagpur, Maharashtra 440010\n"
            "LinkedIn: linkedin.com/in/aarav-deshmukh-photo\n\n"
            "EDUCATION\n"
            "B.Tech in Information Technology, J D College of Engineering and Management, Nagpur (Expected 2026) — CGPA: 8.6/10\n"
            "Higher Secondary (HSC), Maharashtra State Board — 89%\n\n"
            "SKILLS\n"
            "Python, SQL, PostgreSQL, REST API, Git, GitHub, Data Structures, Algorithms, Flask, HTML, CSS, JavaScript, Agile, Unit Testing (pytest)\n\n"
            "PROJECTS\n"
            "Student Placement Portal (Flask & PostgreSQL)\n"
            "- Built REST API endpoints in Python Flask for resume upload, role-based access, and query filtering with SQL joins.\n"
            "- Wrote automated Unit Testing suites using pytest covering 85% of backend routes; managed branches with Git.\n\n"
            "Library Issue Tracker (DSA Mini-Project)\n"
            "- Implemented search, trie autocomplete, and priority queue waitlists using core Data Structures in Python.\n\n"
            "EXPERIENCE\n"
            "Software Engineering Intern, Vidarbha Tech Labs (May 2025 – Jul 2025)\n"
            "- Developed JSON API integration modules in Python and optimized SQL reporting queries, reducing load time by 34%.\n"
            "- Collaborated in 2-week Agile sprints and participated in code reviews via Git."
        ),
    },
    {
        "id": "CAND-1042",
        "masked_display_name": "Candidate B-1042",
        "real_name": "Sneha Patil (Synthetic)",
        "real_email": "sneha.p@synthetic.demo",
        "audit_group": "Group B",
        "qualified_benchmark": 1,
        "original_filename": "sneha_patil_2026.txt",
        "human_decision": "Pending Review",
        "override_note": "",
        "reviewed_at": None,
        "raw_text": (
            "Sneha Patil\n"
            "sneha.patil.it@example.edu | +91 97654 22018\n"
            "Pronouns: she/her | Marital Status: Single\n"
            "City: Amravati, Maharashtra | Girls Hostel Block B\n"
            "Photo: profile_photo_attached.jpg\n\n"
            "EDUCATION\n"
            "Bachelor of Technology in Computer Science & IT, Graduation 2026 — CGPA: 8.9/10\n\n"
            "TECHNICAL COMPETENCIES\n"
            "Programming: Python, JS, Relational Databases, MySQL, sqlite3\n"
            "Web & APIs: Django, RESTful web services, HTML5, CSS3, React.js, UI Accessibility\n"
            "Data & Testing: Pandas, numpy, descriptive analytics, Automated Testing, Version Control (GitHub)\n"
            "Leadership: Coordinator, Women in Tech Coding Circle\n\n"
            "PROJECTS\n"
            "Campus Fairness Analytics Dashboard\n"
            "- Designed RESTful web services with Django and relational databases (MySQL) to inspect placement metrics.\n"
            "- Built visual analytics dashboards using Pandas and numpy, producing clear data visualization summaries.\n"
            "- Added automated testing checks and structured GitHub pull-request reviews.\n\n"
            "Responsive Quiz & Practice Web App\n"
            "- Created mobile-friendly frontend screens using HTML5, CSS3, JS, and React.js components.\n\n"
            "EXPERIENCE\n"
            "Student Teaching Assistant — Data Structures & Algorithms Lab (Aug 2025 – Dec 2025)\n"
            "- Mentored 45 junior students in Python problem solving, complexity analysis, and debugging relational database queries."
        ),
    },
    {
        "id": "CAND-1043",
        "masked_display_name": "Candidate C-1043",
        "real_name": "Karan Verma (Synthetic)",
        "real_email": "karan.v@synthetic.demo",
        "audit_group": "Group A",
        "qualified_benchmark": 1,
        "original_filename": "karan_verma_2026.txt",
        "human_decision": "Shortlisted",
        "override_note": "Strong alignment with core backend & testing requirements.",
        "reviewed_at": "2026-12-22T10:12:00Z",
        "raw_text": (
            "Karan Verma\n"
            "karan.verma@synthetic.demo | +91 90111 22334\n"
            "Pronouns: he/him | Age: 22\n\n"
            "EDUCATION\n"
            "B.E. in Computer Engineering (2026) — CGPA: 8.1/10\n\n"
            "SKILLS\n"
            "Python, SQL, REST API, Git, Data Structures, Unit Testing, Docker, JavaScript, Agile\n\n"
            "PROJECTS\n"
            "API Health Monitor\n"
            "- Engineered a Python REST API monitor using SQL logging and Docker containerization with Git CI checks.\n"
            "- Implemented Unit Testing and basic alerting scripts.\n\n"
            "EXPERIENCE\n"
            "Backend Trainee, CloudCore Solutions (Jun 2025 – Aug 2025)\n"
            "- Contributed to Python backend endpoints and refactored slow SQL queries inside an Agile squad."
        ),
    },
    {
        "id": "CAND-1044",
        "masked_display_name": "Candidate B-1044",
        "real_name": "Meera Joshi (Synthetic)",
        "real_email": "meera.j@synthetic.demo",
        "audit_group": "Group B",
        "qualified_benchmark": 1,
        "original_filename": "meera_joshi_2025.txt",
        "human_decision": "Pending Review",
        "override_note": "",
        "reviewed_at": None,
        "raw_text": (
            "Meera Joshi\n"
            "meera.joshi@synthetic.demo | +91 98888 44112\n"
            "Gender: Female (she/her) | DOB: 09/03/2003\n\n"
            "EDUCATION\n"
            "B.Tech in Information Technology (2025) — CGPA: 8.4/10\n\n"
            "SKILLS\n"
            "Python programming, relational databases, MySQL, Django, RESTful web services, GitHub, Algorithms, Automated Testing, JS, Responsive UI\n\n"
            "PROJECTS\n"
            "Clinic Appointment Backend\n"
            "- Created RESTful web services using Python programming and Django connected to relational databases (MySQL).\n"
            "- Applied Automated Testing workflows and documented Algorithms used for slot scheduling.\n\n"
            "EXPERIENCE\n"
            "Freelance Web Developer (2025 – Present, 6 months part-time following family care break)\n"
            "- Delivered JS frontend screens and backend APIs for two local small businesses; tracked issues on GitHub."
        ),
    },
    {
        "id": "CAND-1045",
        "masked_display_name": "Candidate C-1045",
        "real_name": "Rohan Kulkarni (Synthetic)",
        "real_email": "rohan.k@synthetic.demo",
        "audit_group": "Group C",
        "qualified_benchmark": 0,
        "original_filename": "rohan_kulkarni_2026.txt",
        "human_decision": "Pending Review",
        "override_note": "",
        "reviewed_at": None,
        "raw_text": (
            "Rohan Kulkarni\n"
            "Email: rohan.k@example.com | Mobile: 9123456780\n"
            "DOB: 02-11-2004 (Age 22) | Male\n\n"
            "EDUCATION\n"
            "B.Tech in Information Technology (2026) — CGPA: 7.8/10\n\n"
            "SKILLS\n"
            "Python, SQL, Excel, Power BI, Data Cleaning, Descriptive Statistics, Data Visualization, Communication\n\n"
            "PROJECTS\n"
            "Retail Sales Exploratory Analysis\n"
            "- Cleaned 40,000 transaction rows using Python and Excel; designed interactive Power BI dashboards showing monthly trends.\n"
            "- Applied descriptive Statistics (mean, variance, correlation) to highlight seasonal stockout patterns.\n\n"
            "Campus Attendance Tracker\n"
            "- Built a simple SQL query report for faculty attendance summaries and presented findings clearly.\n\n"
            "EXPERIENCE\n"
            "Data Intern (Virtual Program), Analytics Hub (Jan 2026 – Feb 2026)\n"
            "- Performed Data Cleaning on CSV datasets and produced weekly KPI charts for mentor review."
        ),
    },
    {
        "id": "CAND-1046",
        "masked_display_name": "Candidate C-1046",
        "real_name": "Neha Sawant (Synthetic)",
        "real_email": "neha.s@synthetic.demo",
        "audit_group": "Group C",
        "qualified_benchmark": 1,
        "original_filename": "neha_sawant_2026.txt",
        "human_decision": "Pending Review",
        "override_note": "",
        "reviewed_at": None,
        "raw_text": (
            "Neha Sawant\n"
            "neha.sawant@synthetic.demo | +91 97777 65432\n"
            "Note: Prefers screen-reader accessible interview link (disability accommodation).\n\n"
            "EDUCATION\n"
            "B.Tech in Computer Science & Engineering (2026) — CGPA: 8.7/10\n\n"
            "SKILLS\n"
            "Python, SQL, PostgreSQL, REST API, Git, Data Structures, React, HTML, CSS, JavaScript, Accessibility\n\n"
            "PROJECTS\n"
            "Accessible Notes & Study API\n"
            "- Designed REST API backend in Python connected to PostgreSQL SQL schemas with clean Git commit history.\n"
            "- Built keyboard-accessible React, HTML, CSS, and JavaScript frontend views.\n\n"
            "EXPERIENCE\n"
            "Web Engineering Intern, CivicApps Studio (Jun 2025 – Aug 2025)\n"
            "- Built Data Structures utilities and automated API smoke checks; collaborated across accessibility reviews."
        ),
    },
]


def add_audit_log(
    actor: str,
    role: str,
    action: str,
    target: str,
    details: str,
    db_path: Path | None = None,
) -> dict[str, Any]:
    with get_conn(db_path) as conn:
        count = conn.execute("SELECT COUNT(*) FROM audit_logs").fetchone()[0]
        log_id = f"LOG-{9000 + count + 1}"
        ts = utc_now_iso()
        conn.execute(
            "INSERT INTO audit_logs (id, timestamp, actor, role, action, target, details) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (log_id, ts, actor, role, action, target, details),
        )
    return {
        "id": log_id,
        "timestamp": ts,
        "actor": actor,
        "role": role,
        "action": action,
        "target": target,
        "details": details,
    }


def get_setting(key: str, default: Any, db_path: Path | None = None) -> Any:
    with get_conn(db_path) as conn:
        row = conn.execute("SELECT value_json FROM settings WHERE key = ?", (key,)).fetchone()
        if not row:
            return default
        return json.loads(row["value_json"])


def set_setting(key: str, value: Any, db_path: Path | None = None) -> None:
    with get_conn(db_path) as conn:
        conn.execute(
            """
            INSERT INTO settings (key, value_json, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at
            """,
            (key, json.dumps(value), utc_now_iso()),
        )


def purge_expired_resumes(db_path: Path | None = None) -> int:
    """Delete uploaded files and blank text for records whose retention date has expired."""
    now_iso = utc_now_iso()
    removed = 0
    with get_conn(db_path) as conn:
        rows = conn.execute(
            "SELECT id, stored_filename FROM candidates WHERE retention_expires_at IS NOT NULL AND retention_expires_at < ? AND raw_text != ''",
            (now_iso,),
        ).fetchall()
        for r in rows:
            if r["stored_filename"]:
                fpath = config.UPLOAD_DIR / Path(r["stored_filename"]).name
                if fpath.exists():
                    try:
                        fpath.unlink()
                    except OSError:
                        pass
            conn.execute(
                "UPDATE candidates SET raw_text = '', stored_filename = NULL, original_filename = NULL, updated_at = ? WHERE id = ?",
                (now_iso, r["id"]),
            )
            removed += 1
    if removed:
        add_audit_log("System", "Retention Job", "Expired Resumes Purged", f"{removed} record(s)", "Controlled deletion policy applied.", db_path)
    return removed


def init_db(db_path: Path | None = None, reset: bool = False) -> None:
    """Create schema and seed synthetic demo data if empty (or when reset=True)."""
    config.ensure_dirs()
    with get_conn(db_path) as conn:
        if reset:
            conn.executescript(
                """
                DROP TABLE IF EXISTS practice_history;
                DROP TABLE IF EXISTS appeals;
                DROP TABLE IF EXISTS audit_logs;
                DROP TABLE IF EXISTS settings;
                DROP TABLE IF EXISTS candidates;
                DROP TABLE IF EXISTS jobs;
                DROP TABLE IF EXISTS users;
                """
            )
        conn.executescript(SCHEMA_SQL)

        has_jobs = conn.execute("SELECT COUNT(*) FROM jobs").fetchone()[0] > 0
        if not has_jobs:
            now = utc_now_iso()
            expires = (datetime.now(timezone.utc) + timedelta(days=config.DEFAULT_RETENTION_DAYS)).replace(microsecond=0).isoformat().replace("+00:00", "Z")

            for j in SEED_JOBS:
                conn.execute(
                    """
                    INSERT INTO jobs (id, title, department, location, experience_level, education_req,
                                      required_skills_json, preferred_skills_json, description, created_by, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        j["id"], j["title"], j["department"], j["location"], j["experience_level"], j["education_req"],
                        json.dumps(j["required_skills"]), json.dumps(j["preferred_skills"]), j["description"], "system", now,
                    ),
                )

            for c in SEED_CANDIDATES:
                conn.execute(
                    """
                    INSERT INTO candidates (id, masked_display_name, real_name, real_email, audit_group, qualified_benchmark,
                                            consent_given, consent_timestamp, raw_text, stored_filename, original_filename,
                                            retention_expires_at, human_decision, override_note, reviewed_at, reviewed_by,
                                            identity_revealed, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, NULL, ?, ?, ?, ?, ?, ?, 0, ?)
                    """,
                    (
                        c["id"], c["masked_display_name"], c["real_name"], c["real_email"], c["audit_group"],
                        c["qualified_benchmark"], now, c["raw_text"], c["original_filename"], expires,
                        c["human_decision"], c["override_note"], c["reviewed_at"],
                        "HR Reviewer" if c["reviewed_at"] else None, now,
                    ),
                )

            conn.execute(
                """
                INSERT INTO appeals (id, candidate_id, section, message, status, resolution_note, submitted_at, resolved_at)
                VALUES (?, ?, ?, ?, 'Open', '', ?, NULL)
                """,
                (
                    "APL-301",
                    "CAND-1042",
                    "Skills",
                    "My resume lists 'RESTful web services' and 'automated testing' which were equivalent to REST API and Unit Testing.",
                    "2026-12-21T14:22:00Z",
                ),
            )

            # Demo accounts (passwords strictly hashed with Werkzeug scrypt/pbkdf2)
            conn.execute(
                """
                INSERT INTO users (email, display_name, role, password_hash, candidate_id, consent_given, consent_timestamp, retention_days, created_at)
                VALUES (?, ?, 'candidate', ?, 'CAND-1041', 1, ?, 30, ?)
                """,
                ("candidate@fairscreen.demo", "Demo Student", generate_password_hash("FairDemo@2026"), now, now),
            )
            conn.execute(
                """
                INSERT INTO users (email, display_name, role, password_hash, candidate_id, consent_given, consent_timestamp, retention_days, created_at)
                VALUES (?, ?, 'recruiter', ?, NULL, 1, ?, 30, ?)
                """,
                ("recruiter@fairscreen.demo", "HR Reviewer", generate_password_hash("FairAdmin@2026"), now, now),
            )

            default_settings = {
                "active_job_id": "jd-sde",
                "weights": config.DEFAULT_WEIGHTS,
                "threshold": config.DEFAULT_THRESHOLD,
                "scoring_mode": "bias_aware",
                "blind_mode": True,
            }
            for k, v in default_settings.items():
                conn.execute(
                    "INSERT INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)",
                    (k, json.dumps(v), now),
                )

            seed_logs = [
                ("LOG-9001", "2026-12-20T09:15:00Z", "System", "Consent Engine", "Model Initialized", config.MODEL_VERSION,
                 "Seeded SQLite with 6 synthetic anonymized profiles & 3 campus job descriptions. Protected traits excluded."),
                ("LOG-9002", "2026-12-21T14:22:00Z", "CAND-1042", "Candidate", "Appeal Submitted", "CAND-1042 · Skills",
                 "Candidate requested human review of semantic mapping for 'RESTful web services' and 'automated testing'."),
                ("LOG-9003", "2026-12-22T10:12:00Z", "HR Reviewer", "Recruiter", "Human Decision Recorded", "CAND-1043",
                 "Marked Shortlisted. Note: Strong alignment with core backend & testing requirements."),
            ]
            conn.executemany(
                "INSERT INTO audit_logs (id, timestamp, actor, role, action, target, details) VALUES (?, ?, ?, ?, ?, ?, ?)",
                seed_logs,
            )
