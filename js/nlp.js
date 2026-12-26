/* ==========================================================================
   FairScreen — Client-Side Prototype NLP, Masking, Matching & Fairness Engine
   Note: Simulates the planned Python (spaCy / sentence-transformers / PyMuPDF)
   backend deterministically in the browser so every control works live offline.
   ========================================================================== */
(function (global) {
  "use strict";

  /* Known skill dictionary + semantic equivalence map (for keyword vs semantic comparison) */
  const SKILL_CATALOG = [
    "Python", "SQL", "PostgreSQL", "MySQL", "SQLite", "REST API", "Git", "GitHub",
    "Data Structures", "Algorithms", "Unit Testing", "Flask", "Django", "JavaScript",
    "HTML", "CSS", "React", "Node.js", "Docker", "Agile", "Pandas", "NumPy",
    "Statistics", "Data Visualization", "Excel", "Power BI", "Tableau",
    "Machine Learning", "Data Cleaning", "Communication", "Responsive Design", "Accessibility"
  ];

  const SEMANTIC_SYNONYMS = {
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
    "Responsive Design": ["mobile-friendly", "responsive ui", "accessibility"]
  };

  /* Biased / gendered / ageist / exclusionary JD phrase rules (Literature Review: Sivakaminathan & Musi, 2025) */
  const BIASED_PHRASE_RULES = [
    {
      pattern: /\byoung energetic\b/gi,
      label: "Age-coded language",
      severity: "High",
      suggestion: "motivated",
      reason: "Signals an age preference that can deter experienced or non-traditional applicants."
    },
    {
      pattern: /\brockstar\b/gi,
      label: "Gender-coded hyperbole",
      severity: "Medium",
      suggestion: "skilled",
      reason: "Competitive slang is often linked with gendered wording biases in HR job ads."
    },
    {
      pattern: /\bcoding ninja\b|\bninja\b/gi,
      label: "Exclusionary jargon",
      severity: "Medium",
      suggestion: "proficient developer",
      reason: "Informal jargon reduces clarity and may discourage qualified underrepresented candidates."
    },
    {
      pattern: /\bhe will maintain\b/gi,
      label: "Gendered pronoun",
      severity: "High",
      suggestion: "this role maintains",
      reason: "Gendered pronouns imply a male default; use neutral role-based phrasing."
    },
    {
      pattern: /\b(he|she|his|her)\s+(will|shall|should|must)\b/gi,
      label: "Gendered pronoun",
      severity: "High",
      suggestion: "the candidate will",
      reason: "Avoid gendered pronouns in job descriptions to stay inclusive and fair."
    },
    {
      pattern: /\bnative english speaker\b/gi,
      label: "Origin / language proxy",
      severity: "High",
      suggestion: "clear written and verbal communication",
      reason: "May unfairly filter multilingual candidates who possess strong professional communication skills."
    },
    {
      pattern: /\bdigital native\b/gi,
      label: "Age-coded proxy",
      severity: "Medium",
      suggestion: "comfortable with modern web tools",
      reason: "Implies a younger generation cohort rather than verifiable technical competence."
    },
    {
      pattern: /\baggressive deadlines\b|\baggressive\b/gi,
      label: "Masculine-coded phrasing",
      severity: "Low",
      suggestion: "fast-paced milestones",
      reason: "Overly aggressive wording can subtly reduce applicant diversity without clarifying real duties."
    },
    {
      pattern: /\bmanpower\b/gi,
      label: "Gendered term",
      severity: "Medium",
      suggestion: "staffing capacity",
      reason: "Use gender-neutral workforce terminology."
    },
    {
      pattern: /\bchairman\b/gi,
      label: "Gendered title",
      severity: "Medium",
      suggestion: "chairperson",
      reason: "Prefer inclusive role titles."
    },
    {
      pattern: /\bunder\s+\d{2}\b/gi,
      label: "Age limit phrase",
      severity: "High",
      suggestion: "early-career",
      reason: "Explicit age thresholds are unrelated to job-relevant competency."
    }
  ];

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function normalizeText(str) {
    return String(str || "").toLowerCase().replace(/\s+/g, " ").trim();
  }

  function tokenize(text) {
    const stop = new Set([
      "the", "and", "for", "with", "that", "this", "from", "are", "was", "will", "have", "has",
      "into", "your", "our", "you", "who", "can", "using", "use", "used", "about", "more", "than",
      "strong", "good", "basic", "role", "team", "work", "skills", "required", "preferred"
    ]);
    return normalizeText(text)
      .replace(/[^a-z0-9+#.\s-]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 2 && !stop.has(t));
  }

  /* Simple cosine similarity over term frequency vectors */
  function computeCosineSimilarity(textA, textB) {
    const tokensA = tokenize(textA);
    const tokensB = tokenize(textB);
    if (!tokensA.length || !tokensB.length) return 0;

    const mapA = new Map();
    const mapB = new Map();
    tokensA.forEach((t) => mapA.set(t, (mapA.get(t) || 0) + 1));
    tokensB.forEach((t) => mapB.set(t, (mapB.get(t) || 0) + 1));

    let dot = 0;
    let magA = 0;
    let magB = 0;

    mapA.forEach((v, k) => {
      magA += v * v;
      if (mapB.has(k)) dot += v * mapB.get(k);
    });
    mapB.forEach((v) => { magB += v * v; });

    if (!magA || !magB) return 0;
    return dot / (Math.sqrt(magA) * Math.sqrt(magB));
  }

  /* Direct Identifier & Proxy Masking Engine */
  function maskDirectIdentifiers(rawText) {
    const text = String(rawText || "");
    const findings = [];
    let masked = text;

    const directRules = [
      { type: "EMAIL", token: "[EMAIL_MASKED]", regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
      { type: "PHONE", token: "[PHONE_MASKED]", regex: /(?:\+?\d{1,3}[\s-]?)?\b\d{5}[\s-]?\d{5}\b|\b\d{10}\b/g },
      { type: "LINKEDIN/PHOTO", token: "[PROFILE_LINK_MASKED]", regex: /linkedin\.com\/in\/[^\s|]+|profile_photo_[^\s]+/gi },
      { type: "DOB", token: "[DOB_MASKED]", regex: /\b(?:DOB|Date of Birth)\s*:\s*\d{1,2}[/-]\d{1,2}[/-]\d{2,4}/gi },
      { type: "AGE", token: "[AGE_MASKED]", regex: /\bAge\s*:?\s*\d{2}\b/gi },
      { type: "GENDER", token: "[GENDER_MASKED]", regex: /\b(?:Gender\s*:\s*(?:Male|Female|Non-binary|Other)|\b(?:Male|Female)\b(?=\s*\||\s*$))/gim },
      { type: "PRONOUNS", token: "[PRONOUN_MASKED]", regex: /\b(?:Pronouns?\s*:\s*)?(?:he\/him|she\/her|they\/them)\b/gi },
      { type: "MARITAL", token: "[MARITAL_STATUS_MASKED]", regex: /\bMarital Status\s*:\s*[A-Za-z]+/gi },
      { type: "ADDRESS", token: "[ADDRESS_MASKED]", regex: /\bAddress\s*:\s*[^\n]+/gi },
      { type: "CITY", token: "[CITY_MASKED]", regex: /\bCity\s*:\s*[^\n|]+/gi },
      { type: "HOSTEL", token: "[PROXY_HOSTEL_MASKED]", regex: /\b(?:Girls|Boys|Ladies|Gents)\s+Hostel[^\n|,]*/gi },
      { type: "ACCOMMODATION", token: "[PROTECTED_NOTE_MASKED]", regex: /Note:\s*[^\n]*disability accommodation[^\n]*/gi }
    ];

    /* Detect candidate name on first non-empty line */
    const lines = text.split(/\r?\n/);
    const firstLine = (lines[0] || "").trim();
    let candidateNameHit = null;
    if (firstLine) {
      const cleaned = firstLine.replace(/^Name:\s*/i, "").trim();
      const words = cleaned.split(/\s+/);
      if (words.length >= 2 && words.length <= 4 && words.every((w) => /^[A-Z][a-z]+$/.test(w))) {
        candidateNameHit = cleaned;
        masked = masked.replace(cleaned, "[CANDIDATE_NAME_MASKED]");
        findings.push({ type: "NAME", value: cleaned, token: "[CANDIDATE_NAME_MASKED]" });
      }
    }

    directRules.forEach((rule) => {
      const matches = text.match(rule.regex);
      if (matches) {
        matches.forEach((m) => findings.push({ type: rule.type, value: m, token: rule.token }));
        masked = masked.replace(rule.regex, rule.token);
      }
    });

    /* Potential indirect proxies (flagged for human awareness, NOT blindly deleted) */
    const proxyWarnings = [];
    const proxyChecks = [
      { regex: /\b(?:Expected\s+|Graduation\s+)?20\d{2}\b/i, note: "Graduation year detected — may indirectly correlate with age." },
      { regex: /\bWomen in Tech\b|\bGirls\b|\bMen's\b|\bFraternity\b|\bSorority\b/i, note: "Gendered society/club wording detected — may act as a proxy feature." },
      { regex: /\bJ D College|University|Institute\b/i, note: "Institution name present — may act as a prestige/location proxy if unblinded." },
      { regex: /\bcareer break|family care break\b/i, note: "Non-linear career timeline note detected — evaluate context with human review." },
      { regex: /\bNagpur|Amravati|Pune|Mumbai\b/i, note: "Location/city token detected outside address field." }
    ];
    proxyChecks.forEach((p) => {
      const hit = masked.match(p.regex);
      if (hit) {
        proxyWarnings.push({ term: hit[0], note: p.note });
      }
    });

    /* Build safe highlighted raw HTML without matching inside HTML tags/attributes */
    function safeWrapTerms(sourceText, entries) {
      let out = escapeHtml(sourceText);
      const unique = [];
      const seenVal = new Set();
      entries
        .filter((e) => e.raw && e.raw.trim().length > 0)
        .sort((a, b) => b.raw.length - a.raw.length)
        .forEach((e) => {
          const k = e.caseInsensitive ? e.raw.toLowerCase() : e.raw;
          if (!seenVal.has(k)) { seenVal.add(k); unique.push(e); }
        });

      const tokens = [];
      unique.forEach((e, idx) => {
        const escapedVal = escapeHtml(e.raw);
        const re = new RegExp(escapeRegex(escapedVal), e.caseInsensitive ? "gi" : "g");
        out = out.replace(re, (m) => {
          const ph = `\u0000HL${idx}_${tokens.length}\u0000`;
          tokens.push({ ph, html: `<mark class="${e.cls}"${e.title ? ` title="${escapeHtml(e.title)}"` : ""}>${m}</mark>` });
          return ph;
        });
      });
      tokens.forEach((t) => { out = out.replace(t.ph, t.html); });
      return out;
    }

    const rawHighlighted = safeWrapTerms(
      text,
      findings.map((f) => ({ raw: f.value, cls: "mask-hit", title: `Masked as ${f.type}` }))
    );

    const tokenList = [...new Set(findings.map((f) => f.token))].map((tok) => ({ raw: tok, cls: "mask-token", title: "Redacted direct identifier" }));
    const proxyList = proxyWarnings.map((pw) => ({ raw: pw.term, cls: "proxy-warn", title: pw.note, caseInsensitive: true }));
    const maskedHighlighted = safeWrapTerms(masked, [...tokenList, ...proxyList]);

    return {
      rawText: text,
      maskedText: masked,
      findings,
      proxyWarnings,
      candidateNameHit,
      rawHighlighted,
      maskedHighlighted
    };
  }

  /* Resume Section Parser & Skill Extractor */
  function parseResume(rawText) {
    const maskedObj = maskDirectIdentifiers(rawText);
    const lines = maskedObj.maskedText.split(/\r?\n/);

    const sections = { education: [], skills: [], projects: [], experience: [] };
    let current = null;

    const sectionMatchers = {
      education: /^(?:EDUCATION|ACADEMICS|QUALIFICATIONS)\b/i,
      skills: /^(?:SKILLS|TECHNICAL COMPETENCIES|TECHNICAL SKILLS|CORE SKILLS)\b/i,
      projects: /^(?:PROJECTS|ACADEMIC PROJECTS|KEY PROJECTS)\b/i,
      experience: /^(?:EXPERIENCE|INTERNSHIPS?|WORK HISTORY|WORK EXPERIENCE)\b/i
    };

    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) return;

      let matchedHeader = null;
      Object.keys(sectionMatchers).forEach((key) => {
        if (sectionMatchers[key].test(trimmed)) matchedHeader = key;
      });

      if (matchedHeader) {
        current = matchedHeader;
        return;
      }
      if (current) sections[current].push(trimmed);
    });

    /* Extract exact and semantic skills from entire masked resume */
    const lowerAll = normalizeText(maskedObj.maskedText);
    const exactSkills = [];
    const inferredSkills = [];

    SKILL_CATALOG.forEach((skill) => {
      const sLow = skill.toLowerCase();
      const wordRe = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(sLow)}(?:$|[^a-z0-9])`, "i");
      if (wordRe.test(lowerAll)) {
        exactSkills.push(skill);
      } else if (SEMANTIC_SYNONYMS[skill]) {
        const hit = SEMANTIC_SYNONYMS[skill].find((syn) => lowerAll.includes(syn));
        if (hit) {
          inferredSkills.push({ skill, via: hit });
        }
      }
    });

    /* Group bullet-based items for Projects and Experience */
    function groupEntries(arr) {
      const entries = [];
      let active = null;
      arr.forEach((line) => {
        if (/^[-•*]/.test(line)) {
          if (!active) active = { title: "Highlights", bullets: [] };
          active.bullets.push(line.replace(/^[-•*]\s*/, ""));
        } else {
          if (active) entries.push(active);
          active = { title: line, bullets: [] };
        }
      });
      if (active) entries.push(active);
      return entries;
    }

    const educationLines = sections.education.length
      ? sections.education
      : ["No structured Education section detected — add a heading like 'EDUCATION'."];

    const projectEntries = groupEntries(sections.projects);
    const experienceEntries = groupEntries(sections.experience);

    return {
      mask: maskedObj,
      exactSkills,
      inferredSkills,
      allSkills: [...new Set([...exactSkills, ...inferredSkills.map((x) => x.skill)])],
      education: educationLines,
      projects: projectEntries,
      experience: experienceEntries,
      wordCount: tokenize(maskedObj.maskedText).length,
      sectionConfidence: {
        education: sections.education.length ? 92 : 40,
        skills: sections.skills.length ? 95 : 55,
        projects: projectEntries.length ? 90 : 35,
        experience: experienceEntries.length ? 88 : 40
      }
    };
  }

  /* Job Description Bias / Gendered Language Analyzer */
  function analyzeJobDescription(jdText, title) {
    const text = String(jdText || "");
    const flags = [];

    const matchedRanges = [];
    BIASED_PHRASE_RULES.forEach((rule) => {
      const regex = new RegExp(rule.pattern.source, "gi");
      let m;
      while ((m = regex.exec(text)) !== null) {
        const start = m.index;
        const end = start + m[0].length;
        const overlaps = matchedRanges.some((r) => start < r.end && end > r.start);
        if (overlaps) continue;
        matchedRanges.push({ start, end });
        flags.push({
          phrase: m[0],
          label: rule.label,
          severity: rule.severity,
          suggestion: rule.suggestion,
          reason: rule.reason
        });
      }
    });

    /* Highlight phrases safely using placeholders so tag attributes are never matched */
    let highlighted = escapeHtml(text);
    const uniquePhrases = [...new Set(flags.map((f) => f.phrase))].sort((a, b) => b.length - a.length);
    const hlTokens = [];
    uniquePhrases.forEach((ph, idx) => {
      const ep = escapeHtml(ph);
      const flag = flags.find((f) => f.phrase === ph);
      highlighted = highlighted.replace(
        new RegExp(escapeRegex(ep), "gi"),
        (match) => {
          const tok = `\u0000JD${idx}_${hlTokens.length}\u0000`;
          hlTokens.push({
            tok,
            html: `<mark class="bias-hit" title="${escapeHtml(flag.label)}: consider '${escapeHtml(flag.suggestion)}'">${match}</mark>`
          });
          return tok;
        }
      );
    });
    hlTokens.forEach((item) => { highlighted = highlighted.replace(item.tok, item.html); });

    /* Extract skills mentioned in JD */
    const lower = normalizeText(text + " " + (title || ""));
    const detectedSkills = SKILL_CATALOG.filter((s) =>
      new RegExp(`(?:^|[^a-z0-9])${escapeRegex(s.toLowerCase())}(?:$|[^a-z0-9])`, "i").test(lower)
    );

    const penalty = flags.reduce((acc, f) => acc + (f.severity === "High" ? 18 : f.severity === "Medium" ? 10 : 5), 0);
    const neutralityScore = Math.max(25, 100 - penalty);

    return {
      flags,
      highlighted,
      detectedSkills,
      neutralityScore,
      status: neutralityScore >= 90 ? "Inclusive" : neutralityScore >= 70 ? "Review Advised" : "Bias Risk Flagged"
    };
  }

  function applyNeutralSuggestions(jdText) {
    let updated = String(jdText || "");
    BIASED_PHRASE_RULES.forEach((rule) => {
      updated = updated.replace(new RegExp(rule.pattern.source, "gi"), rule.suggestion);
    });
    return updated;
  }

  /* Find verbatim evidence snippet inside masked resume */
  function findEvidenceSnippet(maskedText, terms) {
    const lines = String(maskedText || "").split(/\r?\n/).filter((l) => l.trim().length > 0);
    for (const term of terms) {
      const lowerTerm = term.toLowerCase();
      for (const line of lines) {
        const lowerLine = line.toLowerCase();
        if (lowerLine.includes(lowerTerm)) {
          return line.trim().replace(/^[-•*]\s*/, "");
        }
      }
    }
    return "";
  }

  /* Explainable Match Calculator (compares Keyword-only vs Semantic+Weighted Bias-Aware scoring) */
  function evaluateMatch(parsedResume, job, weights, mode) {
    const w = weights || { skills: 45, projects: 25, experience: 15, education: 15 };
    const totalW = (w.skills + w.projects + w.experience + w.education) || 100;
    const nw = {
      skills: w.skills / totalW,
      projects: w.projects / totalW,
      experience: w.experience / totalW,
      education: w.education / totalW
    };

    const maskedText = parsedResume.mask.maskedText;
    const lowerMasked = normalizeText(maskedText);

    const reqResults = [];
    let exactCount = 0;
    let semanticCount = 0;

    job.requiredSkills.forEach((skill) => {
      const sLow = skill.toLowerCase();
      const exactRe = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(sLow)}(?:$|[^a-z0-9])`, "i");
      if (exactRe.test(lowerMasked)) {
        exactCount++;
        const snippet = findEvidenceSnippet(maskedText, [skill]);
        reqResults.push({ skill, type: "Required", status: "Exact", via: skill, snippet });
      } else {
        const syns = SEMANTIC_SYNONYMS[skill] || [];
        const matchedSyn = syns.find((syn) => lowerMasked.includes(syn));
        if (matchedSyn) {
          semanticCount++;
          const snippet = findEvidenceSnippet(maskedText, [matchedSyn, skill]);
          reqResults.push({ skill, type: "Required", status: "Semantic", via: matchedSyn, snippet });
        } else {
          reqResults.push({ skill, type: "Required", status: "Missing", via: null, snippet: "" });
        }
      }
    });

    const prefResults = [];
    let prefMatched = 0;
    job.preferredSkills.forEach((skill) => {
      const sLow = skill.toLowerCase();
      const exactRe = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(sLow)}(?:$|[^a-z0-9])`, "i");
      const syns = SEMANTIC_SYNONYMS[skill] || [];
      const matchedSyn = syns.find((syn) => lowerMasked.includes(syn));
      if (exactRe.test(lowerMasked)) {
        prefMatched++;
        prefResults.push({ skill, type: "Preferred", status: "Exact", via: skill, snippet: findEvidenceSnippet(maskedText, [skill]) });
      } else if (matchedSyn) {
        prefMatched += 0.85;
        prefResults.push({ skill, type: "Preferred", status: "Semantic", via: matchedSyn, snippet: findEvidenceSnippet(maskedText, [matchedSyn]) });
      } else {
        prefResults.push({ skill, type: "Preferred", status: "Missing", via: null, snippet: "" });
      }
    });

    const reqTotal = job.requiredSkills.length || 1;
    const prefTotal = job.preferredSkills.length || 1;

    /* Keyword-only baseline ignores semantic equivalence */
    const keywordRatio = exactCount / reqTotal;
    const keywordScore = Math.round(
      Math.min(100, keywordRatio * 82 + (computeCosineSimilarity(maskedText, job.description) * 42))
    );

    /* Semantic skill score gives 0.90 credit to verified equivalent skills */
    const reqSemanticScore = ((exactCount + semanticCount * 0.90) / reqTotal) * 100;
    const prefScore = (prefMatched / prefTotal) * 100;
    const skillsComponent = Math.min(100, Math.round(reqSemanticScore * 0.8 + prefScore * 0.2));

    /* Projects component — checks count & technical alignment */
    const projectText = parsedResume.projects.map((p) => p.title + " " + p.bullets.join(" ")).join(" ");
    const projSim = computeCosineSimilarity(projectText, job.requiredSkills.join(" ") + " " + job.description);
    const projectsComponent = parsedResume.projects.length === 0
      ? 25
      : Math.min(100, Math.round(52 + Math.min(28, parsedResume.projects.length * 14) + projSim * 45));

    /* Experience component */
    const expText = parsedResume.experience.map((e) => e.title + " " + e.bullets.join(" ")).join(" ");
    const expSim = computeCosineSimilarity(expText, job.description);
    const experienceComponent = parsedResume.experience.length === 0
      ? 35
      : Math.min(100, Math.round(56 + Math.min(22, parsedResume.experience.length * 16) + expSim * 42));

    /* Education component */
    const eduText = normalizeText(parsedResume.education.join(" "));
    const eduHasRelevant = /b\.tech|b\.e|bachelor|computer|information technology|it|cse|data science|mca|bca/.test(eduText);
    const cgpaMatch = eduText.match(/cgpa[:\s]*(\d\.\d)/i);
    const cgpaBonus = cgpaMatch ? Math.min(15, Math.max(0, (parseFloat(cgpaMatch[1]) - 6.5) * 6)) : 5;
    const educationComponent = Math.min(100, Math.round((eduHasRelevant ? 80 : 50) + cgpaBonus));

    const weightedScore = Math.round(
      skillsComponent * nw.skills +
      projectsComponent * nw.projects +
      experienceComponent * nw.experience +
      educationComponent * nw.education
    );

    const cosineRaw = Math.round(computeCosineSimilarity(maskedText, job.description) * 100);
    const semanticScore = Math.min(98, Math.round(reqSemanticScore * 0.72 + Math.min(100, cosineRaw * 1.45) * 0.28));

    const contributions = [
      { label: "Skills Alignment", score: skillsComponent, weightPct: Math.round(nw.skills * 100), points: +(skillsComponent * nw.skills).toFixed(1), color: "#0d9488" },
      { label: "Project Evidence", score: projectsComponent, weightPct: Math.round(nw.projects * 100), points: +(projectsComponent * nw.projects).toFixed(1), color: "#1d4ed8" },
      { label: "Experience / Internships", score: experienceComponent, weightPct: Math.round(nw.experience * 100), points: +(experienceComponent * nw.experience).toFixed(1), color: "#4338ca" },
      { label: "Education Relevance", score: educationComponent, weightPct: Math.round(nw.education * 100), points: +(educationComponent * nw.education).toFixed(1), color: "#0f2744" }
    ];

    const missingRequired = reqResults.filter((r) => r.status === "Missing").map((r) => r.skill);
    const missingPreferred = prefResults.filter((r) => r.status === "Missing").map((r) => r.skill);
    const semanticMatches = reqResults.filter((r) => r.status === "Semantic");

    const activeScore = mode === "keyword" ? keywordScore : weightedScore;

    return {
      activeScore,
      weightedScore,
      keywordScore,
      semanticScore,
      cosineRaw,
      components: {
        skills: skillsComponent,
        projects: projectsComponent,
        experience: experienceComponent,
        education: educationComponent
      },
      contributions,
      reqResults,
      prefResults,
      exactCount,
      semanticCount,
      semanticMatches,
      missingRequired,
      missingPreferred,
      suggestion: activeScore >= 72
        ? "Recommend Human Review (Strong Fit)"
        : activeScore >= 55
          ? "Borderline — Verify Transferable Skills"
          : "Skills Gap Identified"
    };
  }

  /* Fairness Audit Calculator over synthetic cohort */
  function computeFairnessAudit(scoredCandidates, threshold, scoringMode) {
    const groupsMap = new Map();

    scoredCandidates.forEach((item) => {
      const g = item.candidate.auditGroup;
      if (!groupsMap.has(g)) {
        groupsMap.set(g, {
          group: g,
          total: 0,
          selected: 0,
          qualifiedTotal: 0,
          qualifiedSelected: 0,
          scoreSum: 0
        });
      }
      const stat = groupsMap.get(g);
      const score = scoringMode === "keyword" ? item.match.keywordScore : item.match.weightedScore;
      const isSelected = score >= threshold;

      stat.total++;
      stat.scoreSum += score;
      if (isSelected) stat.selected++;
      if (item.candidate.qualifiedBenchmark) {
        stat.qualifiedTotal++;
        if (isSelected) stat.qualifiedSelected++;
      }
    });

    const groups = Array.from(groupsMap.values())
      .sort((a, b) => a.group.localeCompare(b.group))
      .map((g) => ({
        ...g,
        selectionRate: g.total ? g.selected / g.total : 0,
        tpr: g.qualifiedTotal ? g.qualifiedSelected / g.qualifiedTotal : 0,
        avgScore: g.total ? Math.round(g.scoreSum / g.total) : 0
      }));

    const srs = groups.map((g) => g.selectionRate);
    const tprs = groups.filter((g) => g.qualifiedTotal > 0).map((g) => g.tpr);

    const maxSR = srs.length ? Math.max(...srs) : 0;
    const minSR = srs.length ? Math.min(...srs) : 0;
    const dpd = +(maxSR - minSR).toFixed(2);
    const dir = maxSR > 0 ? +(minSR / maxSR).toFixed(2) : 1;

    const maxTPR = tprs.length ? Math.max(...tprs) : 0;
    const minTPR = tprs.length ? Math.min(...tprs) : 0;
    const eod = +(maxTPR - minTPR).toFixed(2);

    const alerts = [];
    if (dpd > 0.15) {
      const lowest = groups.reduce((a, b) => (a.selectionRate < b.selectionRate ? a : b));
      alerts.push({
        level: dpd > 0.30 ? "high" : "medium",
        title: `Selection-Rate Disparity Detected (DPD = ${dpd.toFixed(2)})`,
        detail: `${lowest.group} has a ${Math.round(lowest.selectionRate * 100)}% pass rate vs. ${Math.round(maxSR * 100)}% highest group at threshold ${threshold}. Check whether exact keyword phrasing or proxy criteria are penalizing equivalent skills.`,
        remediation: scoringMode === "keyword"
          ? "Switch to Bias-Aware Masked + Semantic scoring to capture equivalent skills."
          : "Review borderline profiles manually and inspect JD wording for exclusionary terms."
      });
    }
    if (dir < 0.80) {
      alerts.push({
        level: dir < 0.65 ? "high" : "medium",
        title: `Disparate Impact Ratio Below 0.80 Rule (DIR = ${dir.toFixed(2)})`,
        detail: "Aggregate ratio fell below the standard 4/5ths reference guideline. This requires documented human review — do not auto-reject.",
        remediation: "Audit threshold sensitivity and verify non-linear career paths manually."
      });
    }
    if (eod > 0.15) {
      alerts.push({
        level: eod > 0.30 ? "high" : "medium",
        title: `Equal Opportunity Difference Above 0.15 (EOD = ${eod.toFixed(2)})`,
        detail: "Qualified synthetic benchmark candidates are passing at unequal rates across cohorts.",
        remediation: "Inspect missing-evidence snippets and check candidate skill-equivalence appeals."
      });
    }

    return { groups, dpd, dir, eod, alerts, threshold, scoringMode };
  }

  /* Rule-based Interview Answer Practice Feedback (Prototype Rubric) */
  function evaluatePracticeAnswer(question, answerText) {
    const raw = String(answerText || "").trim();
    const lower = raw.toLowerCase();
    const words = raw.split(/\s+/).filter(Boolean);
    const wordCount = words.length;

    const covered = [];
    const missed = [];
    (question.keyPoints || []).forEach((kp) => {
      if (lower.includes(kp.toLowerCase())) covered.push(kp);
      else missed.push(kp);
    });

    const starSignals = {
      Situation: /context|project|during|while|when|team|internship|course|built/.test(lower),
      Task: /goal|needed|problem|challenge|task|responsible|objective|had to/.test(lower),
      Action: /i (?:built|designed|wrote|implemented|used|tested|refactored|created|analyzed|fixed|added|discussed)|implemented|designed|used/.test(lower),
      Result: /result|reduced|improved|increased|achieved|faster|%|coverage|learned|outcome|successfully|passed/.test(lower)
    };
    const starCount = Object.values(starSignals).filter(Boolean).length;

    const conceptPct = question.keyPoints.length ? Math.round((covered.length / question.keyPoints.length) * 100) : 70;
    const lengthScore = wordCount >= 45 ? 100 : Math.round((wordCount / 45) * 100);
    const starPct = Math.round((starCount / 4) * 100);

    const overall = Math.round(conceptPct * 0.5 + starPct * 0.25 + lengthScore * 0.25);

    const tips = [];
    if (wordCount < 35) tips.push("Expand your answer slightly (aim for 45–120 words) so an interviewer hears concrete reasoning.");
    if (missed.length) tips.push(`Consider weaving in key concepts: ${missed.slice(0, 4).join(", ")}.`);
    if (!starSignals.Result) tips.push("Add a concrete outcome, metric, or lesson learned to close strongly.");
    if (!starSignals.Action) tips.push("Clarify your specific personal action ('I implemented...', 'I verified...').");
    if (!tips.length) tips.push("Strong structured answer! Practice delivering it aloud in 60–90 seconds.");

    return { overall, wordCount, conceptPct, starPct, lengthScore, covered, missed, starSignals, tips };
  }

  global.FairScreenNLP = {
    SKILL_CATALOG,
    SEMANTIC_SYNONYMS,
    BIASED_PHRASE_RULES,
    escapeHtml,
    maskDirectIdentifiers,
    parseResume,
    analyzeJobDescription,
    applyNeutralSuggestions,
    evaluateMatch,
    computeFairnessAudit,
    evaluatePracticeAnswer
  };
})(window);
