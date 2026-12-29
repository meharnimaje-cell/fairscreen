# Project Documentation & Viva Guide — FairScreen

**Title:** Bias-Aware AI Resume Screening and Interview Readiness Platform  
**Institute:** Jaidev Education Society's J D College of Engineering and Management, Katol Road, Nagpur (Autonomous, NAAC "A")  
**Department:** Information Technology · **Session:** 2026–27 (ODD)  
**Team:** Piyush Sakhre (`BT250066-IT`), Princy Kawle (`BT250121-IT`), Kunal Padole (`BT250117-IT`), Mehar Nimje (`BT250058-IT`)  
**Guide:** Prof. Jeevan Mangulak

---

## 1. System Architecture (6 Layers)

```mermaid
flowchart TD
  A["USER INTERFACE: Candidate Portal | Recruiter Dashboard | Interview Practice"] --> B["APPLICATION SERVICES: Auth (Hashed PW + RBAC) | Consent | Role Management | Secure Upload"]
  B --> C["RESUME PROCESSING: PyMuPDF / python-docx Extraction | Cleaning | Section Detection | Masking"]
  C --> D["MATCHING ENGINE: JD Criteria Mapping | TF-IDF Cosine + Semantic Map | ML Baselines"]
  D --> E["FAIRNESS & AUDIT: Sensitive-Data Exclusion | DPD / DIR / EOD | Bias Alerts | Audit Logs"]
  E --> F["OUTPUT + HUMAN REVIEW: Candidate Report | Blind Review Queue | Final Human Decision"]
```

---

## 2. SQLite Database Schema (ER Diagram)

```mermaid
erDiagram
  USERS ||--o{ PRACTICE_HISTORY : records
  USERS ||--o| CANDIDATES : owns
  CANDIDATES ||--o{ APPEALS : submits

  USERS {
    int id PK
    string email UK
    string display_name
    string role
    string password_hash
    string candidate_id FK
    int consent_given
    int retention_days
  }
  CANDIDATES {
    string id PK
    string masked_display_name
    string real_name
    string real_email
    string audit_group
    int qualified_benchmark
    text raw_text
    string stored_filename
    string retention_expires_at
    string human_decision
    text override_note
    int identity_revealed
  }
  JOBS {
    string id PK
    string title
    text required_skills_json
    text preferred_skills_json
    text description
  }
  APPEALS {
    string id PK
    string candidate_id FK
    string section
    text message
    string status
    text resolution_note
  }
  PRACTICE_HISTORY {
    int id PK
    int user_id FK
    string question_id
    text answer_text
    text result_json
  }
  AUDIT_LOGS {
    string id PK
    string timestamp
    string actor
    string role
    string action
    string target
    text details
  }
```

---

## 3. REST API Reference (`app.py`)

| Method | Endpoint | Role | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | Backend health check, version & active stack |
| `POST` | `/api/auth/register` | Public | Register candidate with hashed password & consent |
| `POST` | `/api/auth/login` | Public | Verify password hash, issue Bearer token & `HttpOnly` cookie |
| `POST` | `/api/auth/logout` | Public | Clear session cookie |
| `GET` | `/api/bootstrap` | Auth | Role-scoped initial workspace payload |
| `PUT` | `/api/candidate/consent` | Candidate | Update informed consent & retention days (`7`/`30`/`90`) |
| `POST` | `/api/candidate/resume/upload` | Candidate | Multipart `.pdf`/`.docx`/`.txt` upload (5 MB max, UUID storage) |
| `POST` | `/api/candidate/resume/text` | Candidate | Parse pasted/sample resume text |
| `DELETE` | `/api/candidate/resume` | Candidate | Immediate deletion of stored file & extracted text |
| `GET` | `/api/candidate/match` | Candidate | Explainable job-fit score + evidence snippets |
| `POST` | `/api/candidate/appeals` | Candidate | Submit parsing correction / appeal |
| `POST` | `/api/interview/evaluate` | Auth | Score practice answer (STAR + concepts) & persist |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/jobs`, `/api/jobs/<id>` | Auth / Recruiter | Full Job Description CRUD (guards last JD) |
| `POST` | `/api/jobs/analyze` | Auth | Biased wording audit + optional neutral rewrite |
| `PUT` | `/api/recruiter/settings` | Recruiter | Persist cutoff, weights, scoring mode & blind mode |
| `GET` | `/api/recruiter/queue` | Recruiter | Server-side blind-masked candidate queue |
| `POST` | `/api/recruiter/candidates/<cid>/reveal` | Recruiter | Logged explicit identity unmask |
| `POST` | `/api/recruiter/candidates/<cid>/decision` | Recruiter | Human decision/override (note required on override) |
| `POST` | `/api/recruiter/appeals/<aid>/resolve` | Recruiter | Resolve candidate appeal |
| `GET` | `/api/fairness/audit` | Recruiter | Aggregate `DPD`, `DIR`, `EOD` & alerts |
| `POST` | `/api/fairness/signoff` | Recruiter | Record fairness snapshot to audit log |
| `GET` | `/api/ml/benchmark` | Recruiter | Evaluate Logistic Regression, SVM & Random Forest |
| `GET` | `/api/audit/logs` | Recruiter | Chronological governance log |
| `GET` | `/api/audit/export.csv` / `.json` | Recruiter | Download governance reports |
| `POST` | `/api/admin/reset-demo` | Recruiter | Restore seeded synthetic SQLite dataset |

---

## 4. Security & Privacy Controls Implemented
- **Password Hashing:** `werkzeug.security.generate_password_hash` / `check_password_hash` (no plaintext passwords ever stored).
- **RBAC:** Signed `itsdangerous` tokens + `HttpOnly; SameSite=Lax` cookie + `@require_role` decorators (`401`/`403` enforced).
- **Server-Side Blind Mode:** Real names and emails are never transmitted to the browser in `/api/recruiter/queue` while `blind_mode=True` unless explicitly revealed (and logged).
- **Upload Safety:** Strict allow-list (`.pdf`, `.docx`, `.txt`), 5 MB max limit, UUID filenames (zero path traversal).
- **Retention & Deletion:** Automatic expired-file cleanup (`purge_expired_resumes()`) + immediate user deletion endpoint.
- **SQL Injection Protection:** 100% parameterized `?` queries.
- **HTTP Security Headers:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`.

---

## 5. Implementation Note on ML / TF-IDF Fallback
`backend/matcher.py` uses `scikit-learn` (`TfidfVectorizer`, `cosine_similarity`, `LogisticRegression`, `SVC`, `RandomForestClassifier`) when permitted by the host OS. If an OS policy (e.g., Windows Application Control blocking `_libsvm_sparse.pyd`) prevents loading a compiled sklearn DLL, the module automatically falls back to mathematically equivalent pure-Python/NumPy TF-IDF cosine similarity and pure-NumPy Logistic Regression, Linear SVM, and Bagged Stump Forest baselines so demos never crash.

---

## 6. Automated Testing Results (`pytest`)
Command: `python -m pytest -v`  
Result: **`14 passed in 14.93s`** (functional, RBAC, blind mode redaction, PDF/DOCX extraction, masking, JD bias overlap check, appeals, override justification, exports, ML benchmark, fairness audit, registration, CORS preflight & cloud origins, JD CRUD + last-JD guard, retention purge, favicon 204).

### Baseline ML Evaluation (Synthetic `n=240`, Zero Protected Features)
| Classifier | Accuracy | Precision | Recall | F1-Score |
|---|---:|---:|---:|---:|
| Logistic Regression | 88.3% | 88.9% | 76.2% | 82.1% |
| Linear SVM *(Top F1)* | **90.0%** | **89.5%** | **81.0%** | **85.0%** |
| Random Forest (Depth-2 Ensemble) | 85.0% | 80.0% | 76.2% | 78.0% |

---

## 7. Quick Viva Q&A Prep
1. **Why not let AI auto-reject candidates?** Because models reflect historical bias and miss unusual career paths; FairScreen is strictly decision-support with logged human overrides.
2. **Does removing names eliminate all bias?** No — proxy features (graduation year, gendered societies like "Women in Tech", institution, career breaks) can still correlate with protected traits. FairScreen surfaces amber proxy warnings for human context.
3. **Why compare Keyword-Only vs Semantic matching?** Candidates often phrase equivalent skills differently (`"RESTful web services"` vs `"REST API"`, `"automated testing"` vs `"Unit Testing"`). Keyword-only unfairly lowers fit and widens cohort disparity (`DPD`).
4. **How do you measure fairness?** Aggregate cohort metrics over consented/synthetic groups: **Demographic Parity Difference (DPD)** (`≤ 0.15`), **Disparate Impact Ratio (DIR)** (`≥ 0.80` 4/5ths rule), and **Equal Opportunity Difference (EOD)** (`≤ 0.15`).
5. **What is the future scope?** Multilingual resume parsing (Hindi/Marathi/English), OCR for scanned PDFs (`Tesseract`), `spaCy` custom NER & `sentence-transformers` embeddings, PostgreSQL scaling, and independent fairness evaluation on governed datasets.
