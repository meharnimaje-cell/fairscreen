# FairScreen — 3-Minute Live Viva & Presentation Demo Script

**Project:** Bias-Aware AI Resume Screening and Interview Readiness Platform  
**Team:** Piyush Sakhre (`BT250066-IT`), Princy Kawle (`BT250121-IT`), Kunal Padole (`BT250117-IT`), Mehar Nimje (`BT250058-IT`)  
**Guide:** Prof. Jeevan Mangulak · **JDCOEM, Nagpur (Dept. of IT, 2026–27 ODD)**

---

## Pre-Demo Setup (10 Seconds)
1. Open **`C:\Users\mehar\Documents\FairScreen`** and double-click **`run.bat`**.
2. Browser opens **`http://127.0.0.1:5000`** — point out the green **`● Live Backend`** pill (`Flask + SQLite + PyMuPDF + python-docx + TF-IDF`).

---

## Step-by-Step Walkthrough (3 Minutes)

### 1. Problem & Role-Based Login (20 sec)
- Show the landing page: explain **Informed Consent** checkbox + *"Decision Support Only — final decisions remain with human recruiters."*
- Click **Demo Candidate** → **Sign In**.

### 2. Candidate Portal — Masking & Explainability (60 sec)
- Open **Upload & Masking**:
  - Upload a real sample binary file from `sample_resumes\aarav_deshmukh_2026.pdf` or `sneha_patil_2026.docx` (extracted live on Flask via **PyMuPDF / python-docx**!).
  - Point out the **Side-by-Side Diff**: Name, email, phone, pronouns (`he/him`, `she/her`), DOB, age, hostel, and disability note are **masked in teal**; subtle **proxy hints** (e.g., graduation year, `"Women in Tech"`) are flagged in **amber**.
  - Mention Slide 14 honest limitation: *"Removing names doesn't eliminate all proxy bias."*
- Open **Job-Fit & Evidence**:
  - Show the blue server badge **`Server: scikit-learn TF-IDF + Cosine + Semantic Map`**.
  - Contrast **Keyword-Only Baseline** vs **Semantic** vs **Weighted Explainable Fit** + verbatim **Evidence Snippets**.
- Open **Interview Readiness**:
  - Pick a **Skill-Gap** question, click **Insert Sample Outline** → **Check Rubric Feedback** (STAR signals + concepts persisted to SQLite!).

### 3. Recruiter Dashboard — Bias Audit, ML Baselines & Overrides (80 sec)
- Click **`Switch`** → **Demo Recruiter** → **Sign In**.
- Open **JD Analyzer & Weights**:
  - Point out flagged wording in `Junior Software Developer` (*"young energetic"*, *"rockstar"*, *"He will maintain"* — inspired by Literature Review paper #3, Sivakaminathan & Musi 2025!).
  - Click **Apply Neutral Suggestions** → Neutrality jumps to **100%**! Click **Save JD & Rescore Queue**.
- Open **Review Queue**:
  - Show **Blind Mode ON** (`masked@blind-review.local` enforced on the Flask server!).
  - Click **`CAND-1042`** → resolve the candidate's open **Semantic Appeal**.
  - Try overriding a high-score candidate to **Not Selected** without a note → system blocks and forces a **mandatory rationale**!
- Open **Fairness Audit**:
  - Toggle **Keyword-Only Baseline** vs **Bias-Aware Masked + Semantic** to show live **`DPD`**, **`DIR` (0.80 rule)**, **`EOD`**, and **Bias Alerts**.
  - Click **Run ML Benchmark** → show grouped **Accuracy / F1** chart comparing **Logistic Regression**, **SVM**, and **Random Forest**!
- Open **Audit Logs & Export** → click **Export CSV** / **Export JSON** to prove full traceability.

### 4. Academic Wrap-Up (20 sec)
- Open **Architecture & Info** from the sidebar: show college header, team, 6-layer architecture, 7-week completed modules table, tech stack, ethics, limitations & DOIs.
- Mention automated test proof: **`python -m pytest -v` (all tests passed!)**.

---

## Backup Plan if Offline
If presenting without Python installed on a college lab PC, just open the **live GitHub Pages URL**:  
**https://meharnimaje-cell.github.io/fairscreen/**
