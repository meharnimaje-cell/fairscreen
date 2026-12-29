"""Explainable matching engine (TF-IDF + cosine similarity + semantic mapping)
plus baseline ML classifier evaluation (Logistic Regression, Linear SVM, Random Forest).

Uses scikit-learn when available, and gracefully falls back to pure-NumPy/Python
equivalents if an environment policy (e.g., Windows Application Control) blocks a
compiled sklearn extension DLL.
"""
from __future__ import annotations

import math
import re
from collections import Counter
from typing import Any

import numpy as np

from backend.parser import SEMANTIC_SYNONYMS

_STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has", "have",
    "in", "is", "it", "of", "on", "or", "that", "the", "this", "to", "with", "will",
    "who", "using", "use", "our", "your", "you", "can", "into", "more", "than",
}


def _tokenize_tfidf(text: str) -> list[str]:
    words = [w for w in re.findall(r"[a-z0-9+#.]{2,}", (text or "").lower()) if w not in _STOP_WORDS]
    bigrams = [f"{words[i]} {words[i + 1]}" for i in range(len(words) - 1)]
    return words + bigrams


def tfidf_cosine(text_a: str, text_b: str) -> tuple[float, str]:
    """Compute sublinear TF-IDF cosine similarity. Returns (score, engine_label)."""
    a = (text_a or "").strip()
    b = (text_b or "").strip()
    if len(a) < 3 or len(b) < 3:
        return 0.0, "empty"

    try:
        from sklearn.feature_extraction.text import TfidfVectorizer
        from sklearn.metrics.pairwise import cosine_similarity

        vec = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), sublinear_tf=True)
        matrix = vec.fit_transform([a, b])
        sim = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])
        return max(0.0, min(1.0, sim)), "scikit-learn TF-IDF + Cosine"
    except (ImportError, OSError, ValueError):
        docs = [_tokenize_tfidf(a), _tokenize_tfidf(b)]
        if not docs[0] or not docs[1]:
            return 0.0, "Python TF-IDF + Cosine"
        vocab = sorted(set(docs[0]) | set(docs[1]))
        n_docs = len(docs)
        df = {t: sum(1 for d in docs if t in d) for t in vocab}

        vecs: list[dict[str, float]] = []
        for d in docs:
            counts = Counter(d)
            v: dict[str, float] = {}
            for term, tf in counts.items():
                sub_tf = 1.0 + math.log(tf)
                idf = math.log((1.0 + n_docs) / (1.0 + df[term])) + 1.0
                v[term] = sub_tf * idf
            vecs.append(v)

        dot = sum(vecs[0].get(t, 0.0) * vecs[1].get(t, 0.0) for t in vocab)
        mag0 = math.sqrt(sum(val * val for val in vecs[0].values()))
        mag1 = math.sqrt(sum(val * val for val in vecs[1].values()))
        sim = (dot / (mag0 * mag1)) if (mag0 and mag1) else 0.0
        return max(0.0, min(1.0, sim)), "Python TF-IDF + Cosine"


def _find_evidence_snippet(masked_text: str, terms: list[str]) -> str:
    lines = [line.strip() for line in masked_text.splitlines() if line.strip()]
    for term in terms:
        t_low = term.lower()
        for line in lines:
            if t_low in line.lower():
                return re.sub(r"^[-•*]\s*", "", line)
    return ""


def evaluate_match(
    parsed_resume: dict[str, Any],
    job: dict[str, Any],
    weights: dict[str, int] | None = None,
    mode: str = "bias_aware",
) -> dict[str, Any]:
    w = weights or {"skills": 45, "projects": 25, "experience": 15, "education": 15}
    total_w = float(w.get("skills", 0) + w.get("projects", 0) + w.get("experience", 0) + w.get("education", 0)) or 100.0
    nw = {
        "skills": w.get("skills", 0) / total_w,
        "projects": w.get("projects", 0) / total_w,
        "experience": w.get("experience", 0) / total_w,
        "education": w.get("education", 0) / total_w,
    }

    masked_text = parsed_resume["mask"]["maskedText"]
    lower_masked = re.sub(r"\s+", " ", masked_text.lower()).strip()

    req_skills = job.get("requiredSkills", [])
    pref_skills = job.get("preferredSkills", [])

    req_results: list[dict[str, Any]] = []
    exact_count = 0
    semantic_count = 0

    for skill in req_skills:
        exact_re = re.compile(rf"(?:^|[^a-z0-9]){re.escape(skill.lower())}(?:$|[^a-z0-9])", re.I)
        if exact_re.search(lower_masked):
            exact_count += 1
            req_results.append({
                "skill": skill, "type": "Required", "status": "Exact", "via": skill,
                "snippet": _find_evidence_snippet(masked_text, [skill]),
            })
        else:
            syns = SEMANTIC_SYNONYMS.get(skill, [])
            hit = next((syn for syn in syns if syn in lower_masked), None)
            if hit:
                semantic_count += 1
                req_results.append({
                    "skill": skill, "type": "Required", "status": "Semantic", "via": hit,
                    "snippet": _find_evidence_snippet(masked_text, [hit, skill]),
                })
            else:
                req_results.append({"skill": skill, "type": "Required", "status": "Missing", "via": None, "snippet": ""})

    pref_results: list[dict[str, Any]] = []
    pref_matched = 0.0
    for skill in pref_skills:
        exact_re = re.compile(rf"(?:^|[^a-z0-9]){re.escape(skill.lower())}(?:$|[^a-z0-9])", re.I)
        syns = SEMANTIC_SYNONYMS.get(skill, [])
        hit = next((syn for syn in syns if syn in lower_masked), None)
        if exact_re.search(lower_masked):
            pref_matched += 1.0
            pref_results.append({
                "skill": skill, "type": "Preferred", "status": "Exact", "via": skill,
                "snippet": _find_evidence_snippet(masked_text, [skill]),
            })
        elif hit:
            pref_matched += 0.85
            pref_results.append({
                "skill": skill, "type": "Preferred", "status": "Semantic", "via": hit,
                "snippet": _find_evidence_snippet(masked_text, [hit]),
            })
        else:
            pref_results.append({"skill": skill, "type": "Preferred", "status": "Missing", "via": None, "snippet": ""})

    req_total = max(1, len(req_skills))
    pref_total = max(1, len(pref_skills))

    jd_sim, tfidf_engine = tfidf_cosine(masked_text, job.get("description", ""))
    keyword_score = round(min(100, (exact_count / req_total) * 78 + jd_sim * 52))

    req_sem_score = ((exact_count + semantic_count * 0.90) / req_total) * 100
    pref_score = (pref_matched / pref_total) * 100
    skills_comp = min(100, round(req_sem_score * 0.8 + pref_score * 0.2))

    project_text = " ".join(p["title"] + " " + " ".join(p["bullets"]) for p in parsed_resume["projects"])
    proj_sim, _ = tfidf_cosine(project_text, " ".join(req_skills) + " " + job.get("description", ""))
    projects_comp = 25 if not parsed_resume["projects"] else min(100, round(52 + min(28, len(parsed_resume["projects"]) * 14) + proj_sim * 55))

    exp_text = " ".join(e["title"] + " " + " ".join(e["bullets"]) for e in parsed_resume["experience"])
    exp_sim, _ = tfidf_cosine(exp_text, job.get("description", ""))
    experience_comp = 35 if not parsed_resume["experience"] else min(100, round(56 + min(22, len(parsed_resume["experience"]) * 16) + exp_sim * 55))

    edu_text = " ".join(parsed_resume["education"]).lower()
    edu_rel = bool(re.search(r"b\.tech|b\.e|bachelor|computer|information technology|\bit\b|cse|data science|mca|bca", edu_text))
    cgpa_m = re.search(r"cgpa[:\s]*(\d\.\d)", edu_text)
    cgpa_bonus = min(15, max(0, (float(cgpa_m.group(1)) - 6.5) * 6)) if cgpa_m else 5
    education_comp = min(100, round((80 if edu_rel else 50) + cgpa_bonus))

    weighted_score = round(
        skills_comp * nw["skills"]
        + projects_comp * nw["projects"]
        + experience_comp * nw["experience"]
        + education_comp * nw["education"]
    )
    cosine_raw = round(jd_sim * 100)
    semantic_score = min(98, round(req_sem_score * 0.72 + min(100, cosine_raw * 1.9) * 0.28))

    contributions = [
        {"label": "Skills Alignment", "score": skills_comp, "weightPct": round(nw["skills"] * 100), "points": round(skills_comp * nw["skills"], 1), "color": "#0d9488"},
        {"label": "Project Evidence", "score": projects_comp, "weightPct": round(nw["projects"] * 100), "points": round(projects_comp * nw["projects"], 1), "color": "#1d4ed8"},
        {"label": "Experience / Internships", "score": experience_comp, "weightPct": round(nw["experience"] * 100), "points": round(experience_comp * nw["experience"], 1), "color": "#4338ca"},
        {"label": "Education Relevance", "score": education_comp, "weightPct": round(nw["education"] * 100), "points": round(education_comp * nw["education"], 1), "color": "#0f2744"},
    ]

    missing_required = [r["skill"] for r in req_results if r["status"] == "Missing"]
    missing_preferred = [r["skill"] for r in pref_results if r["status"] == "Missing"]
    semantic_matches = [r for r in req_results if r["status"] == "Semantic"]
    active_score = keyword_score if mode == "keyword" else weighted_score

    suggestion = (
        "Recommend Human Review (Strong Fit)"
        if active_score >= 72
        else "Borderline — Verify Transferable Skills"
        if active_score >= 55
        else "Skills Gap Identified"
    )

    return {
        "activeScore": active_score,
        "weightedScore": weighted_score,
        "keywordScore": keyword_score,
        "semanticScore": semantic_score,
        "cosineRaw": cosine_raw,
        "engine": f"{tfidf_engine} + Semantic Map",
        "components": {
            "skills": skills_comp,
            "projects": projects_comp,
            "experience": experience_comp,
            "education": education_comp,
        },
        "contributions": contributions,
        "reqResults": req_results,
        "prefResults": pref_results,
        "exactCount": exact_count,
        "semanticCount": semantic_count,
        "semanticMatches": semantic_matches,
        "missingRequired": missing_required,
        "missingPreferred": missing_preferred,
        "suggestion": suggestion,
    }


def _metrics(y_true: np.ndarray, y_pred: np.ndarray) -> dict[str, Any]:
    tp = int(np.sum((y_true == 1) & (y_pred == 1)))
    tn = int(np.sum((y_true == 0) & (y_pred == 0)))
    fp = int(np.sum((y_true == 0) & (y_pred == 1)))
    fn = int(np.sum((y_true == 1) & (y_pred == 0)))
    acc = (tp + tn) / max(1, len(y_true))
    prec = tp / max(1, tp + fp)
    rec = tp / max(1, tp + fn)
    f1 = (2 * prec * rec / (prec + rec)) if (prec + rec) else 0.0
    return {
        "accuracy": round(acc * 100, 1),
        "precision": round(prec * 100, 1),
        "recall": round(rec * 100, 1),
        "f1": round(f1 * 100, 1),
        "confusionMatrix": [[tn, fp], [fn, tp]],
    }


def _numpy_benchmark(X_train: np.ndarray, X_test: np.ndarray, y_train: np.ndarray, y_test: np.ndarray) -> list[dict[str, Any]]:
    """Pure-NumPy implementations of Logistic Regression, Linear SVM, and Bagged Stump Forest."""
    mean = X_train.mean(axis=0)
    std = np.where(X_train.std(axis=0) > 1e-8, X_train.std(axis=0), 1.0)
    Xtr = (X_train - mean) / std
    Xte = (X_test - mean) / std

    # 1. Logistic Regression (L2-regularized gradient descent)
    w = np.zeros(Xtr.shape[1])
    b = 0.0
    for _ in range(400):
        z = np.clip(Xtr @ w + b, -30, 30)
        p = 1.0 / (1.0 + np.exp(-z))
        grad_w = (Xtr.T @ (p - y_train)) / len(y_train) + 0.02 * w
        grad_b = float(np.mean(p - y_train))
        w -= 0.25 * grad_w
        b -= 0.25 * grad_b
    pred_lr = ((1.0 / (1.0 + np.exp(-(Xte @ w + b)))) >= 0.5).astype(int)

    # 2. Linear SVM (hinge loss subgradient descent)
    ys = np.where(y_train == 1, 1.0, -1.0)
    ws = np.zeros(Xtr.shape[1])
    bs = 0.0
    for _ in range(450):
        margins = ys * (Xtr @ ws + bs)
        mask = (margins < 1.0).astype(float)
        grad_ws = 0.05 * ws - (Xtr.T @ (mask * ys)) / len(y_train)
        grad_bs = -float(np.mean(mask * ys))
        ws -= 0.12 * grad_ws
        bs -= 0.12 * grad_bs
    pred_svm = ((Xte @ ws + bs) >= 0.0).astype(int)

    # 3. Bagged Depth-2 Decision Tree Ensemble (Random Forest fallback with balanced Gini splits)
    def _gini(labels: np.ndarray) -> float:
        if len(labels) == 0:
            return 0.0
        p1 = float(np.mean(labels))
        return 2.0 * p1 * (1.0 - p1)

    def _best_split(X_sub: np.ndarray, y_sub: np.ndarray, feat_ids: np.ndarray) -> tuple[int, float, float]:
        best_f, best_t, best_gain = int(feat_ids[0]), 0.5, -1.0
        parent_g = _gini(y_sub)
        n = len(y_sub)
        for f in feat_ids:
            col = X_sub[:, f]
            for thr in np.quantile(col, [0.2, 0.35, 0.5, 0.65, 0.8]):
                left_mask = col < thr
                right_mask = ~left_mask
                if left_mask.sum() < 3 or right_mask.sum() < 3:
                    continue
                gain = parent_g - (left_mask.sum() / n) * _gini(y_sub[left_mask]) - (right_mask.sum() / n) * _gini(y_sub[right_mask])
                if gain > best_gain:
                    best_gain = gain
                    best_f = int(f)
                    best_t = float(thr)
        return best_f, best_t, best_gain

    rng = np.random.default_rng(7)
    n_trees = 35
    prob_sum = np.zeros(len(X_test))
    n_feats = X_train.shape[1]
    for _ in range(n_trees):
        idx = rng.integers(0, len(X_train), size=len(X_train))
        Xb, yb = X_train[idx], y_train[idx]
        f_root = rng.choice(n_feats, size=3, replace=False)
        rf_i, rt_t, _ = _best_split(Xb, yb, f_root)
        l_mask = Xb[:, rf_i] < rt_t
        r_mask = ~l_mask
        # Depth-2 splits
        f_l = rng.choice(n_feats, size=3, replace=False)
        f_r = rng.choice(n_feats, size=3, replace=False)
        lf, lt, lg = _best_split(Xb[l_mask], yb[l_mask], f_l) if l_mask.sum() >= 8 else (0, 0.5, -1.0)
        rf2, rt2, rg = _best_split(Xb[r_mask], yb[r_mask], f_r) if r_mask.sum() >= 8 else (0, 0.5, -1.0)

        def _leaf_prob(arr: np.ndarray, fallback: float) -> float:
            return float(np.mean(arr)) if len(arr) > 0 else fallback

        base_p = float(np.mean(yb))
        p_ll = _leaf_prob(yb[l_mask & (Xb[:, lf] < lt)], base_p) if lg > 0 else _leaf_prob(yb[l_mask], base_p)
        p_lr = _leaf_prob(yb[l_mask & (Xb[:, lf] >= lt)], base_p) if lg > 0 else _leaf_prob(yb[l_mask], base_p)
        p_rl = _leaf_prob(yb[r_mask & (Xb[:, rf2] < rt2)], base_p) if rg > 0 else _leaf_prob(yb[r_mask], base_p)
        p_rr = _leaf_prob(yb[r_mask & (Xb[:, rf2] >= rt2)], base_p) if rg > 0 else _leaf_prob(yb[r_mask], base_p)

        for row_i in range(len(X_test)):
            x = X_test[row_i]
            if x[rf_i] < rt_t:
                prob_sum[row_i] += p_ll if (lg > 0 and x[lf] < lt) else p_lr
            else:
                prob_sum[row_i] += p_rl if (rg > 0 and x[rf2] < rt2) else p_rr

    pred_rf = ((prob_sum / n_trees) >= 0.5).astype(int)

    return [
        {"model": "Logistic Regression", **_metrics(y_test, pred_lr)},
        {"model": "Linear SVM", **_metrics(y_test, pred_svm)},
        {"model": "Random Forest (Depth-2 Ensemble)", **_metrics(y_test, pred_rf)},
    ]


def run_ml_baseline_benchmark() -> dict[str, Any]:
    """Train & evaluate Logistic Regression, SVM, and Random Forest on synthetic job-related features.

    Strictly excludes gender, name, age, or any protected attributes.
    """
    rng = np.random.default_rng(42)
    n_samples = 240
    skills = rng.uniform(0.15, 1.0, n_samples)
    semantic = np.clip(skills * 0.8 + rng.normal(0.05, 0.12, n_samples), 0.1, 1.0)
    projects = rng.uniform(0.2, 1.0, n_samples)
    experience = rng.uniform(0.2, 1.0, n_samples)
    education = rng.uniform(0.45, 1.0, n_samples)

    X = np.column_stack([skills, semantic, projects, experience, education])
    latent = 0.42 * skills + 0.18 * semantic + 0.18 * projects + 0.12 * experience + 0.10 * education + rng.normal(0, 0.06, n_samples)
    y = (latent >= 0.64).astype(int)

    # Deterministic 75/25 split
    perm = rng.permutation(n_samples)
    split = int(0.75 * n_samples)
    X_train, X_test = X[perm[:split]], X[perm[split:]]
    y_train, y_test = y[perm[:split]], y[perm[split:]]

    engine = "scikit-learn"
    try:
        from sklearn.ensemble import RandomForestClassifier
        from sklearn.linear_model import LogisticRegression
        from sklearn.svm import SVC

        models = [
            ("Logistic Regression", LogisticRegression(max_iter=500, random_state=42)),
            ("Support Vector Machine (RBF)", SVC(kernel="rbf", random_state=42)),
            ("Random Forest", RandomForestClassifier(n_estimators=100, random_state=42)),
        ]
        results = []
        for name, clf in models:
            clf.fit(X_train, y_train)
            pred = clf.predict(X_test)
            results.append({"model": name, **_metrics(y_test, pred)})
    except (ImportError, OSError):
        engine = "NumPy Fallback (sklearn DLL blocked by OS policy)"
        results = _numpy_benchmark(X_train, X_test, y_train, y_test)

    best = max(results, key=lambda r: r["f1"])
    return {
        "engine": engine,
        "datasetNote": "Synthetic balanced benchmark (n=240, 75/25 split). Zero protected attributes included.",
        "features": ["skills_match", "semantic_similarity", "project_evidence", "experience_score", "education_relevance"],
        "models": results,
        "topModel": best["model"],
    }
