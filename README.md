# FairScreen — Bias-Aware AI Resume Screening & Interview Readiness Platform

**Institute:** Jaidev Education Society's J D College of Engineering and Management, Katol Road, Nagpur (An Autonomous Institute, NAAC "A" Grade)  
**Department:** Department of Information Technology  
**Session:** 2026–27 (ODD)  
**Team:**
- Piyush Sakhre (`BT250066-IT`)
- Princy Kawle (`BT250121-IT`)
- Kunal Padole (`BT250117-IT`)
- Mehar Nimje (`BT250058-IT`)

**Guide:** Prof. Jeevan Mangulak

---

## Dual-Mode Architecture (Live Online Demo + Full-Stack Backend!)

| Mode | How to Open | What Runs |
|---|---|---|
| **Full-Stack Mode (Recommended for Viva)** | Double-click **`run.bat`** or run `python app.py` → `http://127.0.0.1:5000` | **Flask + SQLite + Werkzeug Password Hashing + PyMuPDF + python-docx + TF-IDF Cosine + ML Baseline Evaluation + Fairness Audit** |
| **Offline / Live Frontend Mode** | https://meharnimaje-cell.github.io/fairscreen/ or double-click `index.html` | Zero-install responsive frontend running client-side simulation automatically |

---

## Quick Start (Full-Stack Mode on Windows)

1. Install dependencies (already installed on this PC):
   ```powershell
   python -m pip install -r requirements.txt
   ```
2. Optional — generate real synthetic `.pdf` and `.docx` sample resumes:
   ```powershell
   python sample_resumes\generate_samples.py
   ```
3. Launch the server:
   - Double-click **`run.bat`**, **OR** run:
     ```powershell
     python app.py
     ```
4. Open **http://127.0.0.1:5000** in your browser.
5. Demo logins (hashed in SQLite via `werkzeug.security`):
   - **Candidate:** `candidate@fairscreen.demo` / `FairDemo@2026`
   - **Recruiter:** `recruiter@fairscreen.demo` / `FairAdmin@2026`
   *(You can also click the **Demo Candidate** / **Demo Recruiter** quick-fill buttons on the login card, or register a brand-new candidate account!)*

---

## Automated Test Suite (Module 7)
```powershell
python -m pytest -v
```
Verified **10 / 10 passing tests** covering:
- Health & stack endpoint (`/api/health`)
- RBAC authentication (`401` unauthenticated, `403` candidate blocked from recruiter/ML/audit routes)
- Server-side **Blind Mode** redaction (real names/emails never leave server until logged Reveal!)
- Direct identifier masking (`NAME`, `EMAIL`, `PHONE`, `DOB`, `AGE`, `GENDER`, `PRONOUNS`, `HOSTEL`, `ACCOMMODATION`) & proxy warnings
- JD biased-language detector (overlap-safe) & 1-click neutralizer
- Real binary **PDF (`PyMuPDF`)** & **DOCX (`python-docx`)** extraction + multipart upload
- Appeal submission & recruiter resolution + STAR interview rubric persistence
- Mandatory justification note on human overrides + CSV / JSON audit exports
- Baseline ML benchmark (`Logistic Regression`, `SVM`, `Random Forest`) & Fairness Audit (`DPD`, `DIR`, `EOD`)
- New candidate account registration with hashed passwords

---

## Project Structure
```text
FairScreen/
├── app.py                      # Main Flask server & REST APIs (serves frontend + API)
├── run.bat                     # 1-click Windows launcher
├── requirements.txt            # Core deps + optional spaCy / sentence-transformers
├── .gitignore                  # Excludes instance/, *.db, .secret_key, __pycache__
├── index.html                  # Responsive SPA entry point
├── styles.css                  # Academic-enterprise CSS design system + print styles
├── js/
│   ├── api.js                  # REST client auto-detecting Flask backend vs Offline Mode
│   ├── data.js                 # Synthetic demo dataset & PPT metadata
│   ├── nlp.js                  # Offline fallback NLP/masking/fairness engine
│   ├── charts.js               # Responsive offline SVG gauges & charts
│   └── app.js                  # Role-based UI controller
├── backend/
│   ├── config.py               # Secure paths, secret key, upload limits, retention defaults
│   ├── database.py             # SQLite schema, seeding, audit log helper & retention purge
│   ├── auth.py                 # Signed Bearer/Cookie tokens & RBAC decorators
│   ├── parser.py               # PyMuPDF + python-docx + TXT extractor, masking & NER sections
│   ├── jd_analyzer.py          # JD skill extractor & gendered/age-coded phrase checker
│   ├── matcher.py              # TF-IDF cosine + semantic mapping + ML baseline benchmark
│   ├── fairness.py             # Aggregate DPD, DIR (0.80 rule), EOD & bias alerts
│   └── interview.py            # Role question bank & STAR rubric evaluator
├── sample_resumes/
│   └── generate_samples.py     # Generates synthetic .txt, .pdf, and .docx test resumes
├── tests/
│   └── test_fairscreen.py      # 10 automated pytest checks
├── PROJECT_REPORT.md           # Full documentation, ER diagram, API spec & Viva Q&A
└── README.md
```

> **Responsible AI Disclaimer:** All candidate profiles and audit cohorts (`Group A`, `Group B`, `Group C`) are synthetic demo data. FairScreen provides decision support only; final shortlisting and hiring decisions remain with human recruiters.
