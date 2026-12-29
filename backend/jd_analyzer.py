"""Job Description skill extraction and biased / gendered wording checker."""
from __future__ import annotations

import html
import re
from typing import Any

from backend.parser import SKILL_CATALOG

BIASED_PHRASE_RULES: list[dict[str, Any]] = [
    {
        "pattern": re.compile(r"\byoung energetic\b", re.I),
        "label": "Age-coded language",
        "severity": "High",
        "suggestion": "motivated",
        "reason": "Signals an age preference that can deter experienced or non-traditional applicants.",
    },
    {
        "pattern": re.compile(r"\brockstar\b", re.I),
        "label": "Gender-coded hyperbole",
        "severity": "Medium",
        "suggestion": "skilled",
        "reason": "Competitive slang is often linked with gendered wording biases in HR job ads.",
    },
    {
        "pattern": re.compile(r"\bcoding ninja\b|\bninja\b", re.I),
        "label": "Exclusionary jargon",
        "severity": "Medium",
        "suggestion": "proficient developer",
        "reason": "Informal jargon reduces clarity and may discourage qualified underrepresented candidates.",
    },
    {
        "pattern": re.compile(r"\bhe will maintain\b", re.I),
        "label": "Gendered pronoun",
        "severity": "High",
        "suggestion": "this role maintains",
        "reason": "Gendered pronouns imply a male default; use neutral role-based phrasing.",
    },
    {
        "pattern": re.compile(r"\b(?:he|she|his|her)\s+(?:will|shall|should|must)\b", re.I),
        "label": "Gendered pronoun",
        "severity": "High",
        "suggestion": "the candidate will",
        "reason": "Avoid gendered pronouns in job descriptions to stay inclusive and fair.",
    },
    {
        "pattern": re.compile(r"\bnative english speaker\b", re.I),
        "label": "Origin / language proxy",
        "severity": "High",
        "suggestion": "clear written and verbal communication",
        "reason": "May unfairly filter multilingual candidates who possess strong professional communication skills.",
    },
    {
        "pattern": re.compile(r"\bdigital native\b", re.I),
        "label": "Age-coded proxy",
        "severity": "Medium",
        "suggestion": "comfortable with modern web tools",
        "reason": "Implies a younger generation cohort rather than verifiable technical competence.",
    },
    {
        "pattern": re.compile(r"\baggressive deadlines\b|\baggressive\b", re.I),
        "label": "Masculine-coded phrasing",
        "severity": "Low",
        "suggestion": "fast-paced milestones",
        "reason": "Overly aggressive wording can subtly reduce applicant diversity without clarifying real duties.",
    },
    {
        "pattern": re.compile(r"\bmanpower\b", re.I),
        "label": "Gendered term",
        "severity": "Medium",
        "suggestion": "staffing capacity",
        "reason": "Use gender-neutral workforce terminology.",
    },
    {
        "pattern": re.compile(r"\bchairman\b", re.I),
        "label": "Gendered title",
        "severity": "Medium",
        "suggestion": "chairperson",
        "reason": "Prefer inclusive role titles.",
    },
    {
        "pattern": re.compile(r"\bunder\s+\d{2}\b", re.I),
        "label": "Age limit phrase",
        "severity": "High",
        "suggestion": "early-career",
        "reason": "Explicit age thresholds are unrelated to job-relevant competency.",
    },
]


def analyze_job_description(jd_text: str, title: str = "") -> dict[str, Any]:
    text = str(jd_text or "")
    flags: list[dict[str, str]] = []
    matched_ranges: list[tuple[int, int]] = []

    for rule in BIASED_PHRASE_RULES:
        for m in rule["pattern"].finditer(text):
            start, end = m.span()
            if any(start < r_end and end > r_start for r_start, r_end in matched_ranges):
                continue
            matched_ranges.append((start, end))
            flags.append(
                {
                    "phrase": m.group(0),
                    "label": rule["label"],
                    "severity": rule["severity"],
                    "suggestion": rule["suggestion"],
                    "reason": rule["reason"],
                }
            )

    # Placeholder-safe highlighting
    highlighted = html.escape(text)
    tokens: list[tuple[str, str]] = []
    unique_phrases = sorted({f["phrase"] for f in flags}, key=len, reverse=True)
    for idx, phrase in enumerate(unique_phrases):
        flag = next(f for f in flags if f["phrase"] == phrase)
        esc_ph = html.escape(phrase)
        pat = re.compile(re.escape(esc_ph), re.I)

        def _sub(match: re.Match[str], _idx: int = idx, _flag: dict[str, str] = flag) -> str:
            tok = f"\x00JD{_idx}_{len(tokens)}\x00"
            title_val = html.escape(f"{_flag['label']}: consider '{_flag['suggestion']}'")
            tokens.append((tok, f'<mark class="bias-hit" title="{title_val}">{match.group(0)}</mark>'))
            return tok

        highlighted = pat.sub(_sub, highlighted)

    for tok, markup in tokens:
        highlighted = highlighted.replace(tok, markup)

    combined = f"{text} {title}".lower()
    detected_skills = [
        s
        for s in SKILL_CATALOG
        if re.search(rf"(?:^|[^a-z0-9]){re.escape(s.lower())}(?:$|[^a-z0-9])", combined, re.I)
    ]

    penalty = sum(18 if f["severity"] == "High" else 10 if f["severity"] == "Medium" else 5 for f in flags)
    neutrality_score = max(25, 100 - penalty)
    status = "Inclusive" if neutrality_score >= 90 else "Review Advised" if neutrality_score >= 70 else "Bias Risk Flagged"

    return {
        "flags": flags,
        "highlighted": highlighted,
        "detectedSkills": detected_skills,
        "neutralityScore": neutrality_score,
        "status": status,
    }


def apply_neutral_suggestions(jd_text: str) -> str:
    updated = str(jd_text or "")
    for rule in BIASED_PHRASE_RULES:
        updated = rule["pattern"].sub(rule["suggestion"], updated)
    return updated
