# FairScreen — Bias-Aware AI Resume Screening & Interview Readiness Platform (Frontend)

**Institute:** Jaidev Education Society's J D College of Engineering and Management, Katol Road, Nagpur (Autonomous, NAAC "A")  
**Department:** Information Technology · Session **2026–27 (ODD)**  
**Team:** Piyush Sakhre (`BT250066-IT`), Princy Kawle (`BT250121-IT`), Kunal Padole (`BT250117-IT`), Mehar Nimje (`BT250058-IT`)  
**Guide:** Prof. Jeevan Mangulak  

---

## Quick Start (Zero Installation Needed!)
This frontend is built with clean **HTML5 + CSS3 + Vanilla JavaScript (ES6)** — no Node.js, npm, or internet CDN required.

1. Double-click **`index.html`** to open directly in Chrome / Edge / Firefox (works offline over `file://`).
2. Or open this folder in **VS Code** and click **Go Live** (Live Server extension).

---

## Included Modules (Aligned with Project Presentation)

| Portal / View | Mapped PPT Module | Interactive Features |
|---|---|---|
| **Login & Role Gate** | Module 1 (User & Access) | Separate Candidate / Recruiter access, informed consent checkbox, processing notice modal |
| **Candidate: Overview & Flow** | Flowchart (Slide 9) | 4-step pipeline progress stepper, target job switcher, summary metrics |
| **Candidate: Upload & Masking** | Modules 1 & 2 | Drag-and-drop upload (`.txt` live, `.pdf`/`.docx` preview note), paste text, 3 synthetic sample resumes, **Side-by-Side Diff** highlighting masked PII & proxy warnings, **Appeal Extraction** modal |
| **Candidate: Job-Fit & Evidence** | Modules 3 & 4 | Radial SVG match gauge, Keyword vs Semantic vs Weighted bars, Feature Contribution chart, verbatim **Evidence Snippets** table, print / JSON report export |
| **Candidate: Interview Readiness** | Module 6 | Prioritized skill-gap action plan, category-filtered practice questions, interactive Answer Studio with STAR + concept rubric feedback |
| **Candidate: Privacy & Appeals** | Sec. 15 Ethics & Privacy | Toggle consent, retention policy selector, immediate resume deletion, appeals status tracker |
| **Recruiter: Overview** | HR-in-the-Loop (Lit. Review) | KPI strip, dynamic score distribution histogram with live cutoff threshold slider, active alerts |
| **Recruiter: JD Analyzer & Weights** | Module 3 | Custom JD creation, **gendered / age-coded phrase detector**, 1-click neutral replacement suggestions, live normalized criteria weight sliders |
| **Recruiter: Review Queue** | Modules 4 & 5 | Blind Mode toggle (ON by default), search & status filters, slide-over candidate detail inspector, logged **Reveal Identity**, appeal resolution, **Human Decision & Override** controls with mandatory rationale |
| **Recruiter: Fairness Audit** | Module 5 | Live comparison of **Keyword-Only Baseline** vs **Bias-Aware Masked + Semantic** across synthetic cohorts (`DPD`, `DIR` 4/5ths rule, `EOD`), grouped SVG chart & remediation alerts |
| **Recruiter: Audit Logs & Export** | Module 7 & Governance | Searchable chronological log, CSV & JSON governance report export, demo reset |
| **Project Info & Viva Guide** | Slides 1–18 | College header, team, 6-layer architecture, 7-step methodology, timeline, stack, advantages, limitations, ethics & literature review DOIs |

---

## Folder Structure
```text
bias-aware-resume-platform/
├── index.html          # Main SPA entry point
├── styles.css          # Responsive design system & print styles
├── js/
│   ├── data.js         # Synthetic demo resumes, JDs, questions & PPT metadata
│   ├── nlp.js          # Client-side masking, parser, JD bias checker, matcher & fairness calc
│   ├── charts.js       # Crisp offline SVG gauges & bar charts
│   └── app.js          # Stateful UI controller, RBAC navigation, modals & exports
└── README.md
```

---

## Future Backend Integration Contract (Python Flask / Django)
When connecting the planned backend (`spaCy`, `sentence-transformers`, `scikit-learn`, `PyMuPDF`, `python-docx`, `SQLite/PostgreSQL`):
- `POST /api/auth/consent` — Store signed role session & consent timestamp
- `POST /api/resumes/parse` — Accept multipart PDF/DOCX, extract via `PyMuPDF`/`python-docx`, mask PII via `spaCy` NER
- `POST /api/jobs/analyze` — Extract required/preferred skills and run biased-phrase audit
- `POST /api/match/evaluate` — Return weighted semantic similarity score (`sentence-transformers`) + evidence snippets
- `GET  /api/fairness/audit` — Compute aggregate `DPD`, `DIR`, `EOD` over consented cohorts
- `POST /api/reviews/decision` — Record human recruiter decision/override & immutable audit entry
- `POST /api/appeals` — Save and resolve candidate correction requests

> **Note:** All candidate profiles, audit cohorts (`Group A`, `Group B`, `Group C`), and practice evaluations in this frontend are synthetic/rule-based prototype demonstrations. This tool provides decision support only; final hiring decisions remain with human recruiters.
