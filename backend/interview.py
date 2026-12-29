"""Interview readiness question bank & STAR/concept rubric evaluator."""
from __future__ import annotations

import re
from typing import Any

QUESTION_BANK: list[dict[str, Any]] = [
    {
        "id": "q-py-1",
        "category": "Technical",
        "difficulty": "Foundational",
        "skills": ["Python"],
        "prompt": "Explain the difference between a list, tuple, and dictionary in Python. When would you pick one over another in a backend API?",
        "keyPoints": ["mutable", "immutable", "hash", "lookup", "O(1)", "json", "key", "value"],
        "rubricHint": "Mention mutability, time complexity (O(1) dict lookup), memory/hashability, and a real API payload/cache use case.",
    },
    {
        "id": "q-sql-1",
        "category": "Technical",
        "difficulty": "Intermediate",
        "skills": ["SQL"],
        "prompt": "How would you design tables and write a query to list candidates who applied to a job role and have matching skills without duplicates?",
        "keyPoints": ["join", "distinct", "primary key", "foreign key", "index", "normalize", "group by"],
        "rubricHint": "Cover table normalization (PK/FK), INNER/LEFT JOIN, DISTINCT or GROUP BY to prevent duplicates, and indexing for scale.",
    },
    {
        "id": "q-api-1",
        "category": "Skill-Gap",
        "difficulty": "Foundational",
        "skills": ["REST API", "Flask"],
        "prompt": "What makes an API RESTful? Walk through designing GET, POST, and PATCH endpoints for a resume screening resource with proper status codes.",
        "keyPoints": ["stateless", "http", "200", "201", "400", "404", "json", "resource", "auth", "idempotent"],
        "rubricHint": "Include statelessness, resource-based URLs, HTTP verbs & status codes (200/201/400/404), validation, and auth.",
    },
    {
        "id": "q-test-1",
        "category": "Skill-Gap",
        "difficulty": "Intermediate",
        "skills": ["Unit Testing"],
        "prompt": "How would you write unit tests for a resume identifier-masking function to ensure emails, phone numbers, and edge cases are reliably redacted?",
        "keyPoints": ["pytest", "unittest", "edge case", "assert", "mock", "regex", "regression", "coverage"],
        "rubricHint": "Discuss positive/negative cases, boundary/edge formats (international phones, missing fields), assertions, and regression tests.",
    },
    {
        "id": "q-dsa-1",
        "category": "Technical",
        "difficulty": "Intermediate",
        "skills": ["Data Structures"],
        "prompt": "Suppose you must match 5,000 resumes against 50 required skills quickly. Which data structure gives faster lookups than nested loops, and why?",
        "keyPoints": ["set", "hash", "O(1)", "O(n)", "time complexity", "dictionary", "index"],
        "rubricHint": "Contrast nested O(n*m) loops with hash sets / inverted indices achieving near O(1) lookup per skill term.",
    },
    {
        "id": "q-git-1",
        "category": "Skill-Gap",
        "difficulty": "Foundational",
        "skills": ["Git"],
        "prompt": "Explain your branching and pull-request workflow when two team members edit the same file on Git and hit a merge conflict.",
        "keyPoints": ["branch", "pull request", "conflict", "commit", "review", "merge", "test", "main"],
        "rubricHint": "Describe feature branches, pull requests, code reviews, resolving conflict markers locally, and re-running tests before merging.",
    },
    {
        "id": "q-docker-1",
        "category": "Skill-Gap",
        "difficulty": "Foundational",
        "skills": ["Docker"],
        "prompt": "Why do engineering teams package a Python backend inside a Docker container instead of saying 'it works on my machine'?",
        "keyPoints": ["image", "container", "reproducible", "dependency", "environment", "dockerfile", "isolation", "deploy"],
        "rubricHint": "Cover consistent runtime/dependencies, Dockerfile, isolation, lightweight images vs VMs, and smooth deployment.",
    },
    {
        "id": "q-stats-1",
        "category": "Skill-Gap",
        "difficulty": "Intermediate",
        "skills": ["Statistics", "Pandas", "Data Visualization"],
        "prompt": "How do you identify skewed distributions, missing values, and misleading averages when presenting hiring or placement metrics?",
        "keyPoints": ["median", "mean", "outlier", "missing", "null", "histogram", "boxplot", "variance", "sample"],
        "rubricHint": "Contrast mean vs median under outliers, check sample sizes, explain missing-value handling, and pick appropriate charts.",
    },
    {
        "id": "q-react-1",
        "category": "Technical",
        "difficulty": "Intermediate",
        "skills": ["React", "JavaScript", "HTML", "CSS"],
        "prompt": "How do you structure state, loading states, and accessible form controls (labels, keyboard focus) in a React upload interface?",
        "keyPoints": ["state", "props", "aria", "label", "keyboard", "error", "loading", "component", "effect"],
        "rubricHint": "Talk about controlled components, clear validation/loading feedback, semantic HTML labels, and keyboard navigation.",
    },
    {
        "id": "q-proj-1",
        "category": "Project",
        "difficulty": "Intermediate",
        "skills": ["Python", "SQL", "REST API", "Flask", "React"],
        "prompt": "Pick one technical project from your resume: what problem did it solve, what architectural trade-off did you make, and what was the measurable result?",
        "keyPoints": ["problem", "built", "designed", "trade-off", "result", "improved", "tested", "reduced", "%"],
        "rubricHint": "Use STAR: concise Situation/Task, specific Actions & tech choices, trade-offs weighed, and measurable outcome.",
    },
    {
        "id": "q-beh-1",
        "category": "Behavioral",
        "difficulty": "Foundational",
        "skills": ["Communication", "Agile"],
        "prompt": "Tell me about a time an automated tool or teammate's assumption looked unfair or incorrect. How did you verify it and communicate the fix respectfully?",
        "keyPoints": ["situation", "task", "action", "result", "data", "verified", "discussed", "team", "learned"],
        "rubricHint": "Frame objectively using STAR: focus on evidence, constructive collaboration, and concrete process improvement.",
    },
]


def evaluate_practice_answer(question_id: str, answer_text: str) -> dict[str, Any]:
    question = next((q for q in QUESTION_BANK if q["id"] == question_id), None)
    if not question:
        raise ValueError(f"Unknown question_id: {question_id}")

    raw = str(answer_text or "").strip()
    lower = raw.lower()
    word_count = len([w for w in raw.split() if w])

    covered = [kp for kp in question["keyPoints"] if kp.lower() in lower]
    missed = [kp for kp in question["keyPoints"] if kp.lower() not in lower]

    star_signals = {
        "Situation": bool(re.search(r"context|project|during|while|when|team|internship|course|built", lower)),
        "Task": bool(re.search(r"goal|needed|problem|challenge|task|responsible|objective|had to", lower)),
        "Action": bool(re.search(r"i (?:built|designed|wrote|implemented|used|tested|refactored|created|analyzed|fixed|added|discussed)|implemented|designed|used", lower)),
        "Result": bool(re.search(r"result|reduced|improved|increased|achieved|faster|%|coverage|learned|outcome|successfully|passed", lower)),
    }
    star_count = sum(1 for ok in star_signals.values() if ok)

    concept_pct = round((len(covered) / len(question["keyPoints"])) * 100) if question["keyPoints"] else 70
    length_score = 100 if word_count >= 45 else round((word_count / 45) * 100)
    star_pct = round((star_count / 4) * 100)
    overall = round(concept_pct * 0.5 + star_pct * 0.25 + length_score * 0.25)

    tips: list[str] = []
    if word_count < 35:
        tips.append("Expand your answer slightly (aim for 45–120 words) so an interviewer hears concrete reasoning.")
    if missed:
        tips.append(f"Consider weaving in key concepts: {', '.join(missed[:4])}.")
    if not star_signals["Result"]:
        tips.append("Add a concrete outcome, metric, or lesson learned to close strongly.")
    if not star_signals["Action"]:
        tips.append("Clarify your specific personal action ('I implemented...', 'I verified...').")
    if not tips:
        tips.append("Strong structured answer! Practice delivering it aloud in 60–90 seconds.")

    return {
        "overall": overall,
        "wordCount": word_count,
        "conceptPct": concept_pct,
        "starPct": star_pct,
        "lengthScore": length_score,
        "covered": covered,
        "missed": missed,
        "starSignals": star_signals,
        "tips": tips,
    }
