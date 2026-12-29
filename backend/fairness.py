"""Aggregate fairness metrics (DPD, DIR, EOD) and bias alert generation."""
from __future__ import annotations

from typing import Any


def compute_fairness_audit(
    scored_candidates: list[dict[str, Any]],
    threshold: int,
    scoring_mode: str = "bias_aware",
) -> dict[str, Any]:
    groups_map: dict[str, dict[str, Any]] = {}

    for item in scored_candidates:
        cand = item["candidate"]
        match = item["match"]
        g_name = cand["auditGroup"]
        if g_name not in groups_map:
            groups_map[g_name] = {
                "group": g_name,
                "total": 0,
                "selected": 0,
                "qualifiedTotal": 0,
                "qualifiedSelected": 0,
                "scoreSum": 0,
            }
        stat = groups_map[g_name]
        score = match["keywordScore"] if scoring_mode == "keyword" else match["weightedScore"]
        selected = score >= threshold

        stat["total"] += 1
        stat["scoreSum"] += score
        if selected:
            stat["selected"] += 1
        if cand.get("qualifiedBenchmark"):
            stat["qualifiedTotal"] += 1
            if selected:
                stat["qualifiedSelected"] += 1

    groups: list[dict[str, Any]] = []
    for g_name in sorted(groups_map.keys()):
        g = groups_map[g_name]
        total = g["total"]
        q_total = g["qualifiedTotal"]
        groups.append(
            {
                **g,
                "selectionRate": round(g["selected"] / total, 4) if total else 0.0,
                "tpr": round(g["qualifiedSelected"] / q_total, 4) if q_total else 0.0,
                "avgScore": round(g["scoreSum"] / total) if total else 0,
            }
        )

    srs = [g["selectionRate"] for g in groups]
    tprs = [g["tpr"] for g in groups if g["qualifiedTotal"] > 0]

    max_sr = max(srs) if srs else 0.0
    min_sr = min(srs) if srs else 0.0
    dpd = round(max_sr - min_sr, 2)
    dir_ratio = round(min_sr / max_sr, 2) if max_sr > 0 else 1.0

    max_tpr = max(tprs) if tprs else 0.0
    min_tpr = min(tprs) if tprs else 0.0
    eod = round(max_tpr - min_tpr, 2)

    alerts: list[dict[str, str]] = []
    if dpd > 0.15 and groups:
        lowest = min(groups, key=lambda x: x["selectionRate"])
        alerts.append(
            {
                "level": "high" if dpd > 0.30 else "medium",
                "title": f"Selection-Rate Disparity Detected (DPD = {dpd:.2f})",
                "detail": (
                    f"{lowest['group']} has a {round(lowest['selectionRate'] * 100)}% pass rate vs. "
                    f"{round(max_sr * 100)}% highest group at threshold {threshold}. "
                    "Check whether exact keyword phrasing or proxy criteria are penalizing equivalent skills."
                ),
                "remediation": (
                    "Switch to Bias-Aware Masked + Semantic scoring to capture equivalent skills."
                    if scoring_mode == "keyword"
                    else "Review borderline profiles manually and inspect JD wording for exclusionary terms."
                ),
            }
        )
    if dir_ratio < 0.80:
        alerts.append(
            {
                "level": "high" if dir_ratio < 0.65 else "medium",
                "title": f"Disparate Impact Ratio Below 0.80 Rule (DIR = {dir_ratio:.2f})",
                "detail": "Aggregate ratio fell below the standard 4/5ths reference guideline. Requires documented human review.",
                "remediation": "Audit threshold sensitivity and verify non-linear career paths manually.",
            }
        )
    if eod > 0.15:
        alerts.append(
            {
                "level": "high" if eod > 0.30 else "medium",
                "title": f"Equal Opportunity Difference Above 0.15 (EOD = {eod:.2f})",
                "detail": "Qualified synthetic benchmark candidates are passing at unequal rates across cohorts.",
                "remediation": "Inspect missing-evidence snippets and check candidate skill-equivalence appeals.",
            }
        )

    return {
        "groups": groups,
        "dpd": dpd,
        "dir": dir_ratio,
        "eod": eod,
        "alerts": alerts,
        "threshold": threshold,
        "scoringMode": scoring_mode,
    }
