"""Resume document extraction (PyMuPDF / python-docx / TXT), section parsing & PII masking."""
from __future__ import annotations

import html
import re
from pathlib import Path
from typing import Any

SKILL_CATALOG: list[str] = [
    "Python", "SQL", "PostgreSQL", "MySQL", "SQLite", "REST API", "Git", "GitHub",
    "Data Structures", "Algorithms", "Unit Testing", "Flask", "Django", "JavaScript",
    "HTML", "CSS", "React", "Node.js", "Docker", "Agile", "Pandas", "NumPy",
    "Statistics", "Data Visualization", "Excel", "Power BI", "Tableau",
    "Machine Learning", "Data Cleaning", "Communication", "Responsive Design", "Accessibility",
]

SEMANTIC_SYNONYMS: dict[str, list[str]] = {
    "Python": ["python programming", "py", "pytest", "python3"],
    "SQL": ["relational database", "relational databases", "postgresql", "mysql", "sqlite", "sqlite3", "sql queries", "sql schemas"],
    "REST API": ["restful web services", "restful api", "api endpoints", "json api", "backend apis", "web services"],
    "Git": ["github", "version control", "pull-request", "pull request", "git commit"],
    "Data Structures": ["dsa", "algorithms", "trie", "priority queue", "complexity analysis"],
    "Unit Testing": ["automated testing", "pytest", "unittest", "smoke checks", "test suites"],
    "Flask": ["django", "python backend", "flask backend"],
    "JavaScript": ["js", "es6", "react.js", "node.js"],
    "HTML": ["html5", "semantic html"],
    "CSS": ["css3", "tailwind", "responsive ui"],
    "React": ["react.js", "frontend components", "spa"],
    "Node.js": ["express", "javascript backend"],
    "Docker": ["containerization", "container", "dockerfile"],
    "Agile": ["scrum", "2-week agile sprints", "sprint"],
    "Pandas": ["dataframe", "dataframes", "numpy", "csv datasets"],
    "Statistics": ["descriptive analytics", "descriptive statistics", "variance", "correlation"],
    "Data Visualization": ["power bi", "tableau", "dashboards", "kpi charts", "visual analytics"],
    "Excel": ["spreadsheets", "csv"],
    "Power BI": ["tableau", "bi dashboards"],
    "Machine Learning": ["scikit-learn", "ml", "predictive modeling"],
    "Data Cleaning": ["cleaned", "data preprocessing", "etl"],
    "Communication": ["presented findings", "stakeholder", "mentored"],
    "Responsive Design": ["mobile-friendly", "responsive ui", "accessibility"],
}

DIRECT_RULES: list[tuple[str, str, re.Pattern[str]]] = [
    ("EMAIL", "[EMAIL_MASKED]", re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")),
    ("PHONE", "[PHONE_MASKED]", re.compile(r"(?:\+?\d{1,3}[\s-]?)?\b\d{5}[\s-]?\d{5}\b|\b\d{10}\b")),
    ("LINKEDIN/PHOTO", "[PROFILE_LINK_MASKED]", re.compile(r"linkedin\.com/in/[^\s|]+|profile_photo_[^\s]+", re.I)),
    ("DOB", "[DOB_MASKED]", re.compile(r"\b(?:DOB|Date of Birth)\s*:\s*\d{1,2}[/-]\d{1,2}[/-]\d{2,4}", re.I)),
    ("AGE", "[AGE_MASKED]", re.compile(r"\bAge\s*:?\s*\d{2}\b", re.I)),
    ("GENDER", "[GENDER_MASKED]", re.compile(r"\b(?:Gender\s*:\s*(?:Male|Female|Non-binary|Other)|\b(?:Male|Female)\b(?=\s*\||\s*$))", re.I | re.M)),
    ("PRONOUNS", "[PRONOUN_MASKED]", re.compile(r"\b(?:Pronouns?\s*:\s*)?(?:he/him|she/her|they/them)\b", re.I)),
    ("MARITAL", "[MARITAL_STATUS_MASKED]", re.compile(r"\bMarital Status\s*:\s*[A-Za-z]+", re.I)),
    ("ADDRESS", "[ADDRESS_MASKED]", re.compile(r"\bAddress\s*:\s*[^\n]+", re.I)),
    ("CITY", "[CITY_MASKED]", re.compile(r"\bCity\s*:\s*[^\n|]+", re.I)),
    ("HOSTEL", "[PROXY_HOSTEL_MASKED]", re.compile(r"\b(?:Girls|Boys|Ladies|Gents)\s+Hostel[^\n|,]*", re.I)),
    ("ACCOMMODATION", "[PROTECTED_NOTE_MASKED]", re.compile(r"Note:\s*[^\n]*disability accommodation[^\n]*", re.I)),
]

PROXY_CHECKS: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"\b(?:Expected\s+|Graduation\s+)?20\d{2}\b", re.I), "Graduation year detected — may indirectly correlate with age."),
    (re.compile(r"\bWomen in Tech\b|\bGirls\b|\bMen's\b|\bFraternity\b|\bSorority\b", re.I), "Gendered society/club wording detected — may act as a proxy feature."),
    (re.compile(r"\bJ D College|University|Institute\b", re.I), "Institution name present — may act as a prestige/location proxy if unblinded."),
    (re.compile(r"\bcareer break|family care break\b", re.I), "Non-linear career timeline note detected — evaluate context with human review."),
    (re.compile(r"\bNagpur|Amravati|Pune|Mumbai\b", re.I), "Location/city token detected outside address field."),
]

SECTION_MATCHERS: dict[str, re.Pattern[str]] = {
    "education": re.compile(r"^(?:EDUCATION|ACADEMICS|QUALIFICATIONS)\b", re.I),
    "skills": re.compile(r"^(?:SKILLS|TECHNICAL COMPETENCIES|TECHNICAL SKILLS|CORE SKILLS)\b", re.I),
    "projects": re.compile(r"^(?:PROJECTS|ACADEMIC PROJECTS|KEY PROJECTS)\b", re.I),
    "experience": re.compile(r"^(?:EXPERIENCE|INTERNSHIPS?|WORK HISTORY|WORK EXPERIENCE)\b", re.I),
}


def extract_text_from_file(file_path: Path, ext: str) -> tuple[str, str]:
    """Extract plain text using PyMuPDF (PDF), python-docx (DOCX), or UTF-8 decode (TXT).

    Returns (text, extractor_name).
    """
    ext = ext.lower()
    if ext == ".pdf":
        import pymupdf

        parts: list[str] = []
        with pymupdf.open(str(file_path)) as doc:
            for page in doc:
                parts.append(page.get_text("text"))
        return "\n".join(parts).strip(), "PyMuPDF (pymupdf)"

    if ext == ".docx":
        import docx

        document = docx.Document(str(file_path))
        lines = [p.text for p in document.paragraphs if p.text.strip()]
        for table in document.tables:
            for row in table.rows:
                cells = [c.text.strip() for c in row.cells if c.text.strip()]
                if cells:
                    lines.append(" | ".join(cells))
        return "\n".join(lines).strip(), "python-docx"

    if ext == ".txt":
        return file_path.read_text(encoding="utf-8", errors="replace").strip(), "UTF-8 Text Decoder"

    raise ValueError(f"Unsupported file extension: {ext}")


def _safe_wrap_terms(source_text: str, entries: list[dict[str, Any]]) -> str:
    """Safely wrap matched terms in <mark> without colliding inside HTML attributes."""
    out = html.escape(source_text)
    seen: set[str] = set()
    unique: list[dict[str, Any]] = []
    for e in sorted(entries, key=lambda x: len(str(x.get("raw", ""))), reverse=True):
        raw = str(e.get("raw", ""))
        if not raw.strip():
            continue
        key = raw.lower() if e.get("ci") else raw
        if key in seen:
            continue
        seen.add(key)
        unique.append(e)

    placeholders: list[tuple[str, str]] = []
    for idx, e in enumerate(unique):
        esc_val = html.escape(e["raw"])
        flags = re.I if e.get("ci") else 0
        pattern = re.compile(re.escape(esc_val), flags)
        title_attr = f' title="{html.escape(e["title"])}"' if e.get("title") else ""
        cls = e["cls"]

        def _sub(match: re.Match[str], _idx: int = idx, _cls: str = cls, _title: str = title_attr) -> str:
            ph = f"\x00HL{_idx}_{len(placeholders)}\x00"
            placeholders.append((ph, f'<mark class="{_cls}"{_title}>{match.group(0)}</mark>'))
            return ph

        out = pattern.sub(_sub, out)

    for ph, markup in placeholders:
        out = out.replace(ph, markup)
    return out


def mask_direct_identifiers(raw_text: str) -> dict[str, Any]:
    text = str(raw_text or "")
    masked = text
    findings: list[dict[str, str]] = []

    # Candidate name check on first non-empty line
    lines = text.splitlines()
    first_line = lines[0].strip() if lines else ""
    candidate_name_hit: str | None = None
    if first_line:
        cleaned = re.sub(r"^Name:\s*", "", first_line, flags=re.I).strip()
        words = cleaned.split()
        if 2 <= len(words) <= 4 and all(re.fullmatch(r"[A-Z][a-z]+", w) for w in words):
            candidate_name_hit = cleaned
            masked = masked.replace(cleaned, "[CANDIDATE_NAME_MASKED]")
            findings.append({"type": "NAME", "value": cleaned, "token": "[CANDIDATE_NAME_MASKED]"})

    for rule_type, token, pattern in DIRECT_RULES:
        hits = pattern.findall(text)
        if hits:
            for h in hits:
                val = h if isinstance(h, str) else " ".join(h)
                findings.append({"type": rule_type, "value": val, "token": token})
            masked = pattern.sub(token, masked)

    proxy_warnings: list[dict[str, str]] = []
    for pattern, note in PROXY_CHECKS:
        m = pattern.search(masked)
        if m:
            proxy_warnings.append({"term": m.group(0), "note": note})

    raw_highlighted = _safe_wrap_terms(
        text,
        [{"raw": f["value"], "cls": "mask-hit", "title": f"Masked as {f['type']}"} for f in findings],
    )
    tok_entries = [
        {"raw": t, "cls": "mask-token", "title": "Redacted direct identifier"}
        for t in sorted({f["token"] for f in findings})
    ]
    proxy_entries = [
        {"raw": p["term"], "cls": "proxy-warn", "title": p["note"], "ci": True}
        for p in proxy_warnings
    ]
    masked_highlighted = _safe_wrap_terms(masked, tok_entries + proxy_entries)

    return {
        "rawText": text,
        "maskedText": masked,
        "findings": findings,
        "proxyWarnings": proxy_warnings,
        "candidateNameHit": candidate_name_hit,
        "rawHighlighted": raw_highlighted,
        "maskedHighlighted": masked_highlighted,
    }


def _group_entries(lines: list[str]) -> list[dict[str, Any]]:
    entries: list[dict[str, Any]] = []
    active: dict[str, Any] | None = None
    for line in lines:
        if re.match(r"^[-•*]", line):
            if active is None:
                active = {"title": "Highlights", "bullets": []}
            active["bullets"].append(re.sub(r"^[-•*]\s*", "", line))
        else:
            if active is not None:
                entries.append(active)
            active = {"title": line, "bullets": []}
    if active is not None:
        entries.append(active)
    return entries


def parse_resume(raw_text: str) -> dict[str, Any]:
    mask = mask_direct_identifiers(raw_text)
    sections: dict[str, list[str]] = {"education": [], "skills": [], "projects": [], "experience": []}
    current: str | None = None

    for line in mask["maskedText"].splitlines():
        trimmed = line.strip()
        if not trimmed:
            continue
        matched_header: str | None = None
        for sec, matcher in SECTION_MATCHERS.items():
            if matcher.match(trimmed):
                matched_header = sec
                break
        if matched_header:
            current = matched_header
            continue
        if current:
            sections[current].append(trimmed)

    lower_all = re.sub(r"\s+", " ", mask["maskedText"].lower()).strip()
    exact_skills: list[str] = []
    inferred_skills: list[dict[str, str]] = []

    for skill in SKILL_CATALOG:
        pat = re.compile(rf"(?:^|[^a-z0-9]){re.escape(skill.lower())}(?:$|[^a-z0-9])", re.I)
        if pat.search(lower_all):
            exact_skills.append(skill)
        elif skill in SEMANTIC_SYNONYMS:
            syn_hit = next((syn for syn in SEMANTIC_SYNONYMS[skill] if syn in lower_all), None)
            if syn_hit:
                inferred_skills.append({"skill": skill, "via": syn_hit})

    education_lines = sections["education"] or [
        "No structured Education section detected — add a heading like 'EDUCATION'."
    ]
    project_entries = _group_entries(sections["projects"])
    experience_entries = _group_entries(sections["experience"])
    word_count = len(re.findall(r"[A-Za-z0-9+#.-]{2,}", mask["maskedText"]))

    return {
        "mask": mask,
        "exactSkills": exact_skills,
        "inferredSkills": inferred_skills,
        "allSkills": list(dict.fromkeys(exact_skills + [x["skill"] for x in inferred_skills])),
        "education": education_lines,
        "projects": project_entries,
        "experience": experience_entries,
        "wordCount": word_count,
        "sectionConfidence": {
            "education": 92 if sections["education"] else 40,
            "skills": 95 if sections["skills"] else 55,
            "projects": 90 if project_entries else 35,
            "experience": 88 if experience_entries else 40,
        },
    }
