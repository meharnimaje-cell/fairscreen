/* ==========================================================================
   FairScreen — Main SPA Controller
   Roles: Candidate Portal | Recruiter Dashboard | Project Info & Ethics
   ========================================================================== */
(function () {
  "use strict";

  const { PROJECT_INFO, INITIAL_JOBS, SAMPLE_RESUMES, INITIAL_CANDIDATES, QUESTION_BANK, INITIAL_AUDIT_LOGS } = window.FairScreenData;
  const NLP = window.FairScreenNLP;
  const Charts = window.FairScreenCharts;
  const API = window.FairScreenAPI || { isConnected: () => false, detectBackend: async () => null };
  const esc = NLP.escapeHtml;

  const STORAGE_KEY = "fairscreen_proto_state_v1";
  let backendReady = false;
  let mlBenchmark = null;
  let mlBenchmarkLoading = false;
  let serverData = { parsed: null, match: null, queue: null, queueKey: "" };

  /* Compact crisp inline SVG icon set (zero CDN dependency) */
  const ICONS = {
    shield: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
    user: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    briefcase: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>`,
    home: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
    upload: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>`,
    fileText: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/></svg>`,
    target: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`,
    mic: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>`,
    lock: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
    scale: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>`,
    users: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    alert: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/></svg>`,
    check: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    info: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`,
    eye: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
    eyeOff: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>`,
    clipboard: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/></svg>`,
    book: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`,
    menu: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`,
    x: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" x2="6" y1="6" y2="18"/><line x1="6" x2="18" y1="6" y2="18"/></svg>`,
    download: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>`,
    printer: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/></svg>`,
    refresh: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>`,
    logout: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>`,
    sparkle: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z"/></svg>`,
    arrowRight: `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" x2="19" y1="12" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`
  };

  function defaultState() {
    return {
      screen: "auth", // "auth" | "app" | "public_about"
      authRole: "candidate",
      authMode: "login", // "login" | "register" (used when live Flask backend connected)
      authEmail: "candidate@fairscreen.demo",
      authPassword: "",
      authName: "",
      authConsent: true,
      sessionRole: "candidate",
      userName: "Demo Student",
      consentGiven: true,
      retentionDays: 30,
      activeTab: "cand-overview",
      sidebarOpen: false,

      /* Shared domain data */
      jobs: JSON.parse(JSON.stringify(INITIAL_JOBS)),
      activeJobId: INITIAL_JOBS[0].id,
      weights: { skills: 45, projects: 25, experience: 15, education: 15 },
      threshold: 68,
      scoringMode: "bias_aware", // "bias_aware" | "keyword"
      blindMode: true,

      /* Candidate portal state */
      candidateFileName: SAMPLE_RESUMES[0].fileName,
      candidateFileTypeNote: "",
      candidateRawText: SAMPLE_RESUMES[0].text,
      uploadMode: "sample", // "file" | "paste" | "sample"
      maskViewMode: "diff", // "diff" | "masked" | "raw"
      candidateAppeals: [
        {
          id: "APL-DEMO-1",
          section: "Skills",
          message: "Sample appeal record: Verified 'pytest' mapped under Unit Testing.",
          status: "Resolved",
          submittedAt: "2026-12-22T09:00:00Z"
        }
      ],
      selectedQuestionId: QUESTION_BANK[0].id,
      qFilterCategory: "All",
      practiceDraft: "",
      practiceHistory: {}, // questionId -> { answer, result, savedAt }

      /* Recruiter portal state */
      candidates: JSON.parse(JSON.stringify(INITIAL_CANDIDATES)),
      recruiterFilterStatus: "All",
      recruiterSearch: "",
      inspectedCandidateId: null,
      jdEditDraft: null,
      auditLogs: JSON.parse(JSON.stringify(INITIAL_AUDIT_LOGS)),
      auditSearch: ""
    };
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return defaultState();
      const parsed = JSON.parse(saved);
      return Object.assign(defaultState(), parsed, { sidebarOpen: false, inspectedCandidateId: null });
    } catch (e) {
      return defaultState();
    }
  }

  let state = loadState();
  let activeModal = null; // { title, bodyHtml, footHtml, wide }

  function saveState() {
    try {
      const toSave = Object.assign({}, state, { sidebarOpen: false, inspectedCandidateId: null });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch (e) {
      /* Safe no-op if storage unavailable */
    }
  }

  function addAuditLog(actor, role, action, target, details) {
    const entry = {
      id: "LOG-" + (9000 + state.auditLogs.length + 1),
      timestamp: new Date().toISOString(),
      actor,
      role,
      action,
      target,
      details
    };
    state.auditLogs.unshift(entry);
    saveState();
  }

  function showToast(message, tone) {
    const root = document.getElementById("toast-root");
    if (!root) return;
    const el = document.createElement("div");
    el.className = "toast" + (tone ? " " + tone : "");
    el.innerHTML = `<span style="color:${tone === "amber" ? "#fbbf24" : tone === "rose" ? "#fb7185" : "#2dd4bf"};margin-top:1px;">${tone === "rose" || tone === "amber" ? ICONS.alert : ICONS.check}</span><span>${esc(message)}</span>`;
    root.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(8px)";
      el.style.transition = "all 200ms ease";
      setTimeout(() => el.remove(), 220);
    }, 3400);
  }

  function formatDate(iso) {
    if (!iso) return "—";
    try {
      const d = new Date(iso);
      return d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
    } catch (e) {
      return iso;
    }
  }

  function getActiveJob() {
    return state.jobs.find((j) => j.id === state.activeJobId) || state.jobs[0];
  }

  function getScoredCandidates(job, modeOverride) {
    const targetJob = job || getActiveJob();
    const mode = modeOverride || state.scoringMode;
    const key = `${targetJob.id}|${mode}|${state.weights.skills}-${state.weights.projects}-${state.weights.experience}-${state.weights.education}`;
    if (backendReady && serverData.queue && serverData.queueKey === key) {
      return serverData.queue;
    }
    return state.candidates
      .map((cand) => {
        const parsed = NLP.parseResume(cand.rawText);
        const match = NLP.evaluateMatch(parsed, targetJob, state.weights, mode);
        return { candidate: cand, parsed, match };
      })
      .sort((a, b) => b.match.activeScore - a.match.activeScore);
  }

  function getCandidateParsedAndMatch() {
    const hasResume = Boolean(state.candidateRawText && state.candidateRawText.trim().length > 20);
    if (!hasResume) return { parsed: null, match: null };
    if (backendReady && serverData.parsed && serverData.match) {
      return { parsed: serverData.parsed, match: serverData.match };
    }
    const parsed = NLP.parseResume(state.candidateRawText);
    const match = NLP.evaluateMatch(parsed, getActiveJob(), state.weights, "bias_aware");
    return { parsed, match };
  }

  function decisionBadge(decision) {
    switch (decision) {
      case "Shortlisted": return `<span class="badge badge-teal">${ICONS.check} Shortlisted</span>`;
      case "Hold": return `<span class="badge badge-amber">Hold / Clarify</span>`;
      case "Rejected": return `<span class="badge badge-rose">Not Selected</span>`;
      default: return `<span class="badge badge-neutral">Pending Review</span>`;
    }
  }

  /* ==========================================================================
     Modals
     ========================================================================== */
  function openModal(config) {
    activeModal = config;
    renderModal();
  }

  function closeModal() {
    activeModal = null;
    renderModal();
  }

  function renderModal() {
    const root = document.getElementById("modal-root");
    if (!root) return;
    if (!activeModal) {
      root.innerHTML = "";
      return;
    }
    root.innerHTML = `
      <div class="modal-backdrop" id="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="modal-dialog ${activeModal.wide ? "wide" : ""}">
          <div class="modal-head">
            <h3 id="modal-title">${esc(activeModal.title)}</h3>
            <button class="modal-close" type="button" data-action="close-modal" aria-label="Close modal">${ICONS.x}</button>
          </div>
          <div class="modal-body">${activeModal.bodyHtml}</div>
          ${activeModal.footHtml ? `<div class="modal-foot">${activeModal.footHtml}</div>` : ""}
        </div>
      </div>
    `;
    const bd = document.getElementById("modal-backdrop");
    if (bd) {
      bd.addEventListener("click", (e) => {
        if (e.target === bd) closeModal();
      });
    }
  }

  /* ==========================================================================
     Download / Export Helpers
     ========================================================================== */
  function triggerDownload(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* ==========================================================================
     Screens: Auth / Landing Gate
     ========================================================================== */
  function renderAuthScreen() {
    return `
      <div class="auth-screen">
        <section class="auth-hero">
          <div>
            <div class="brand-row">
              <div class="brand-mark">${ICONS.shield}</div>
              <div>
                <div class="brand-title">${esc(PROJECT_INFO.shortTitle)}</div>
                <div class="brand-sub">Transparent &amp; Bias-Aware Recruitment Support</div>
              </div>
            </div>

            <div class="hero-content">
              <div class="hero-eyebrow">${ICONS.sparkle} Prototype · Session ${esc(PROJECT_INFO.session)}</div>
              <h1>Bias-Aware AI Resume Screening &amp; Interview Readiness Platform</h1>
              <p class="hero-lead">
                Evaluate resumes using explainable, job-related criteria — mask direct personal identifiers, surface potential fairness disparities, prepare candidates for interviews, and keep every final hiring decision with human recruiters.
              </p>

              <div class="hero-pillars">
                <div class="pillar-item">
                  <div class="pillar-icon">${ICONS.eyeOff}</div>
                  <div>
                    <strong>Identifier Masking</strong>
                    <span>Strips names, emails, phones, pronouns &amp; age cues before scoring; flags subtle proxies.</span>
                  </div>
                </div>
                <div class="pillar-item">
                  <div class="pillar-icon">${ICONS.target}</div>
                  <div>
                    <strong>Explainable Job Fit</strong>
                    <span>Semantic + keyword matching with weighted breakdowns and verbatim resume evidence.</span>
                  </div>
                </div>
                <div class="pillar-item">
                  <div class="pillar-icon">${ICONS.scale}</div>
                  <div>
                    <strong>Aggregate Fairness Audit</strong>
                    <span>Demographic parity, disparate impact &amp; equal opportunity alerts with HR override logs.</span>
                  </div>
                </div>
                <div class="pillar-item">
                  <div class="pillar-icon">${ICONS.mic}</div>
                  <div>
                    <strong>Interview Readiness</strong>
                    <span>Role-specific skill-gap plans, targeted questions &amp; instant rubric practice feedback.</span>
                  </div>
                </div>
              </div>

              <div class="arch-strip" aria-label="System pipeline flow">
                <span class="arch-node">Consent &amp; Upload</span><span class="arch-arrow">→</span>
                <span class="arch-node">Parse &amp; Mask</span><span class="arch-arrow">→</span>
                <span class="arch-node">Match &amp; Explain</span><span class="arch-arrow">→</span>
                <span class="arch-node">Fairness Audit</span><span class="arch-arrow">→</span>
                <span class="arch-node">Human Review</span>
              </div>
            </div>
          </div>

          <div class="hero-footer">
            <div>
              <strong>${esc(PROJECT_INFO.institute)}</strong><br/>
              ${esc(PROJECT_INFO.department)} · Guide: ${esc(PROJECT_INFO.guide)}
            </div>
            <button type="button" class="btn btn-sm" style="background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.2);" data-action="open-public-about">
              ${ICONS.book} Project Info &amp; Viva Guide
            </button>
          </div>
        </section>

        <section class="auth-panel">
          <div class="auth-card">
            <div class="auth-card-head">
              <div class="flex items-center gap-2 flex-wrap mb-2">
                <span class="badge badge-navy">Role-Based Access</span>
                <span class="badge ${backendReady ? "badge-teal" : "badge-neutral"}">${backendReady ? "Live Backend · Flask + SQLite + ML" : "Offline Prototype Mode"}</span>
              </div>
              <h2>${backendReady && state.authMode === "register" ? "Create Candidate Account" : "Enter FairScreen Workspace"}</h2>
              <p>${backendReady ? "Connected to Flask REST API with hashed passwords, SQLite persistence &amp; PyMuPDF/python-docx parsing." : "Choose your role to explore separate Candidate and Recruiter portals with consent-gated processing."}</p>
            </div>

            ${backendReady ? `
              <div class="tabs mb-3" style="width:100%;">
                <button type="button" class="tab-btn ${state.authMode !== "register" ? "active" : ""}" data-action="set-auth-mode" data-mode="login">Sign In</button>
                <button type="button" class="tab-btn ${state.authMode === "register" ? "active" : ""}" data-action="set-auth-mode" data-mode="register">Register Candidate</button>
              </div>
            ` : `
              <div class="role-grid" role="radiogroup" aria-label="Select access role">
                <button type="button" class="role-card ${state.authRole === "candidate" ? "active" : ""}" data-action="select-auth-role" data-role="candidate">
                  <div class="role-card-icon">${ICONS.user}</div>
                  <strong>Candidate Portal</strong>
                  <span>Upload resume, inspect masking, check job-fit evidence &amp; practice interviews.</span>
                </button>
                <button type="button" class="role-card ${state.authRole === "recruiter" ? "active" : ""}" data-action="select-auth-role" data-role="recruiter">
                  <div class="role-card-icon">${ICONS.briefcase}</div>
                  <strong>Recruiter Dashboard</strong>
                  <span>Audit JD wording, adjust criteria weights, run fairness checks &amp; review queue.</span>
                </button>
              </div>
            `}

            ${backendReady ? `
              ${state.authMode === "register" ? `
                <div class="form-group">
                  <label class="form-label" for="auth-name-input">Full Name</label>
                  <input id="auth-name-input" class="form-input" type="text" placeholder="e.g., Priya Verma" value="${esc(state.authName)}" />
                </div>
              ` : `
                <div class="flex gap-2 mb-3 flex-wrap">
                  <button type="button" class="btn btn-sm btn-secondary" data-action="fill-demo-creds" data-role="candidate">${ICONS.user} Demo Candidate</button>
                  <button type="button" class="btn btn-sm btn-secondary" data-action="fill-demo-creds" data-role="recruiter">${ICONS.briefcase} Demo Recruiter</button>
                </div>
              `}
              <div class="form-group">
                <label class="form-label" for="auth-email-input">Email</label>
                <input id="auth-email-input" class="form-input" type="email" placeholder="you@college.edu" value="${esc(state.authEmail)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="auth-password-input">Password</label>
                <input id="auth-password-input" class="form-input" type="password" placeholder="${state.authMode === "register" ? "Min 6 characters" : "Enter password"}" value="${esc(state.authPassword)}" />
              </div>
            ` : `
              <div class="form-group">
                <label class="form-label" for="auth-name-input">
                  <span>Display Label <span class="text-muted" style="font-weight:400;">(optional for demo)</span></span>
                </label>
                <input id="auth-name-input" class="form-input" type="text" placeholder="${state.authRole === "candidate" ? "e.g., Campus Applicant (Demo)" : "e.g., HR Reviewer — IT Drive"}" value="${esc(state.authName)}" />
              </div>
            `}

            <label class="consent-box">
              <input type="checkbox" id="auth-consent-cb" ${state.authConsent ? "checked" : ""} />
              <span>
                <strong>Informed Consent &amp; Data Notice:</strong> I understand this system processes synthetic or user-supplied data for job-related explainability only — no protected attributes are used to rank candidates.
                <a href="#" data-action="show-privacy-modal" style="font-weight:600;color:#0f766e;">Read processing notice</a>
              </span>
            </label>

            <button type="button" class="btn btn-primary btn-lg btn-block" data-action="${backendReady ? "submit-backend-auth" : "enter-workspace"}" ${!state.authConsent ? "disabled" : ""}>
              ${backendReady
                ? (state.authMode === "register" ? "Create Account &amp; Enter" : "Sign In to Workspace")
                : `Launch ${state.authRole === "candidate" ? "Candidate Portal" : "Recruiter Dashboard"}`} ${ICONS.arrowRight}
            </button>

            <div class="auth-disclaimer">
              <span style="color:var(--amber-bright);flex-shrink:0;">${ICONS.info}</span>
              <span><strong>Human Oversight Notice:</strong> This platform provides decision support only. Final shortlisting and hiring decisions remain with human recruiters.</span>
            </div>

            <div class="auth-links">
              <a href="#" class="text-xs fw-600" data-action="open-backend-modal">${backendReady ? "Backend Connected ⚙" : "Connect Backend ⚙"}</a>
              <a href="#" class="text-xs fw-600" data-action="open-public-about">View Architecture, Team &amp; References →</a>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  /* ==========================================================================
     Candidate Portal Views
     ========================================================================== */
  function renderCandidateOverview() {
    const { parsed, match } = getCandidateParsedAndMatch();
    const job = getActiveJob();
    const practicedCount = Object.keys(state.practiceHistory).length;
    const maskedCount = parsed ? parsed.mask.findings.length : 0;

    return `
      <div class="section-stack view-animate">
        <div class="banner banner-teal">
          <div class="banner-lead">
            <span>${ICONS.shield}</span>
            <div>
              <strong>Transparent Screening Mode Active:</strong> Your name, email, phone, pronouns, age/DOB, and location markers are masked before calculating fit. You can view every evidence snippet or appeal any parsing error anytime.
            </div>
          </div>
          <button type="button" class="btn btn-sm btn-secondary" data-action="nav" data-tab="cand-privacy">Manage Consent</button>
        </div>

        <div class="card card-pad">
          <div class="flex justify-between items-center flex-wrap gap-3 mb-3">
            <div>
              <h3 style="font-size:15.5px;">Candidate Workflow Pipeline</h3>
              <p class="text-xs text-muted">Follow the 4-step bias-aware screening &amp; interview readiness flow.</p>
            </div>
            <div class="flex items-center gap-2">
              <label class="text-xs fw-600 text-muted" for="cand-job-sel">Target Role:</label>
              <select id="cand-job-sel" class="form-select" style="width:auto;padding:6px 10px;font-size:13px;" data-action="change-job">
                ${state.jobs.map((j) => `<option value="${esc(j.id)}" ${j.id === job.id ? "selected" : ""}>${esc(j.title)}</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="stepper">
            <button type="button" class="step-card ${state.consentGiven && parsed ? "done" : ""}" data-action="nav" data-tab="cand-upload">
              <div class="step-num">${parsed ? "✓" : "1"}</div>
              <div>
                <strong>Consent &amp; Upload</strong>
                <span>${parsed ? esc(state.candidateFileName) : "Upload PDF/DOCX/TXT or sample"}</span>
              </div>
            </button>
            <button type="button" class="step-card ${parsed ? "done" : ""}" data-action="nav" data-tab="cand-upload">
              <div class="step-num">${parsed ? "✓" : "2"}</div>
              <div>
                <strong>Parse &amp; Mask PII</strong>
                <span>${maskedCount} identifier(s) masked</span>
              </div>
            </button>
            <button type="button" class="step-card ${match ? "done" : ""}" data-action="nav" data-tab="cand-match">
              <div class="step-num">${match ? "✓" : "3"}</div>
              <div>
                <strong>Explainable Match</strong>
                <span>${match ? `${match.weightedScore}% fit · ${match.missingRequired.length} gap(s)` : "Run job-fit analysis"}</span>
              </div>
            </button>
            <button type="button" class="step-card ${practicedCount > 0 ? "done" : ""}" data-action="nav" data-tab="cand-interview">
              <div class="step-num">${practicedCount > 0 ? "✓" : "4"}</div>
              <div>
                <strong>Interview Readiness</strong>
                <span>${practicedCount} / ${QUESTION_BANK.length} practiced</span>
              </div>
            </button>
          </div>
        </div>

        <div class="grid-4">
          <div class="kpi-card teal">
            <div class="kpi-label">Weighted Job-Fit Score</div>
            <div class="kpi-value">${match ? match.weightedScore + "%" : "—"}</div>
            <div class="kpi-sub">For ${esc(job.title)}</div>
          </div>
          <div class="kpi-card blue">
            <div class="kpi-label">Identifiers Masked</div>
            <div class="kpi-value">${maskedCount}</div>
            <div class="kpi-sub">${parsed ? parsed.mask.proxyWarnings.length : 0} proxy caution(s) flagged</div>
          </div>
          <div class="kpi-card amber">
            <div class="kpi-label">Missing Required Skills</div>
            <div class="kpi-value">${match ? match.missingRequired.length : "—"}</div>
            <div class="kpi-sub">${match ? match.semanticMatches.length + " matched semantically" : "Upload resume first"}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Answers Practiced</div>
            <div class="kpi-value">${practicedCount}</div>
            <div class="kpi-sub">${state.candidateAppeals.filter((a) => a.status === "Open").length} open appeal(s)</div>
          </div>
        </div>

        ${parsed && match ? `
          <div class="grid-asym">
            <div class="card">
              <div class="card-head">
                <div>
                  <h3>Quick Fit Summary — ${esc(job.title)}</h3>
                  <p>Comparing exact keyword matching vs. semantic + weighted criteria scoring</p>
                </div>
                <button type="button" class="btn btn-sm btn-secondary" data-action="nav" data-tab="cand-match">Full Breakdown ${ICONS.arrowRight}</button>
              </div>
              <div class="card-body">
                ${Charts.renderModeCompareBars(match.keywordScore, match.semanticScore, match.weightedScore)}
                <div class="mt-3">
                  <div class="text-xs fw-600 text-muted mb-2">MATCHED &amp; MISSING REQUIRED SKILLS</div>
                  <div class="chip-list">
                    ${match.reqResults.map((r) => `
                      <span class="skill-chip ${r.status === "Exact" ? "matched" : r.status === "Semantic" ? "semantic" : "missing"}">
                        ${r.status === "Exact" ? "✓" : r.status === "Semantic" ? "≈" : "×"} ${esc(r.skill)}
                        ${r.status === "Semantic" ? `<small style="opacity:0.8;">(${esc(r.via)})</small>` : ""}
                      </span>
                    `).join("")}
                  </div>
                </div>
              </div>
            </div>

            <div class="card">
              <div class="card-head">
                <div>
                  <h3>Recommended Next Actions</h3>
                  <p>Actionable interview prep &amp; transparency checks</p>
                </div>
              </div>
              <div class="card-body flex-col gap-3">
                <div class="parsed-item">
                  <strong>1. Verify masked resume extraction</strong>
                  <span>Confirm skills, education, and projects extracted accurately. Submit an appeal if anything looks missed.</span>
                  <button type="button" class="btn btn-sm btn-secondary mt-2" data-action="nav" data-tab="cand-upload">Inspect Masking Diff</button>
                </div>
                <div class="parsed-item">
                  <strong>2. Practice ${match.missingRequired.length ? "skill-gap" : "project & behavioral"} questions</strong>
                  <span>${match.missingRequired.length ? "Focus first on: " + esc(match.missingRequired.join(", ")) : "All core skills present! Strengthen STAR project storytelling."}</span>
                  <button type="button" class="btn btn-sm btn-accent mt-2" data-action="nav" data-tab="cand-interview">Open Practice Studio</button>
                </div>
              </div>
            </div>
          </div>
        ` : `
          <div class="card card-pad" style="text-align:center;padding:42px 24px;">
            <h3>No resume currently stored</h3>
            <p class="text-sm text-muted mt-2 mb-3">Upload a resume or load one of the synthetic sample profiles to preview masking, parsing, and interview prep.</p>
            <button type="button" class="btn btn-primary" data-action="nav" data-tab="cand-upload">${ICONS.upload} Upload or Load Sample Resume</button>
          </div>
        `}
      </div>
    `;
  }

  function renderCandidateUpload() {
    const { parsed } = getCandidateParsedAndMatch();
    const mask = parsed ? parsed.mask : null;

    return `
      <div class="section-stack view-animate">
        <div class="card">
          <div class="card-head">
            <div>
              <h3>${ICONS.upload} Module 1 &amp; 2 — Secure Upload, Parsing &amp; Identifier Masking</h3>
              <p>Upload a resume (.txt parsed live; .pdf/.docx show backend PyMuPDF/python-docx preview), paste text, or pick a synthetic sample.</p>
            </div>
            <div class="tabs" role="tablist">
              <button type="button" class="tab-btn ${state.uploadMode === "sample" ? "active" : ""}" data-action="set-upload-mode" data-mode="sample">Sample Resumes</button>
              <button type="button" class="tab-btn ${state.uploadMode === "file" ? "active" : ""}" data-action="set-upload-mode" data-mode="file">Upload File</button>
              <button type="button" class="tab-btn ${state.uploadMode === "paste" ? "active" : ""}" data-action="set-upload-mode" data-mode="paste">Paste Text</button>
            </div>
          </div>
          <div class="card-body">
            ${!state.consentGiven ? `
              <div class="banner banner-rose mb-3">
                <div class="banner-lead"><span>${ICONS.alert}</span><span>Consent is currently withdrawn. Re-grant consent in Privacy &amp; Consent to upload or score a resume.</span></div>
                <button type="button" class="btn btn-sm btn-secondary" data-action="regrant-consent">Re-grant Consent</button>
              </div>
            ` : ""}

            ${state.uploadMode === "sample" ? `
              <div class="grid-3">
                ${SAMPLE_RESUMES.map((s) => `
                  <button type="button" class="parsed-item" style="text-align:left;cursor:pointer;${state.candidateFileName === s.fileName ? "border-color:var(--teal);background:var(--teal-soft);" : ""}" data-action="load-sample" data-sample-id="${esc(s.id)}">
                    <div class="flex justify-between items-center mb-2">
                      <span class="badge ${state.candidateFileName === s.fileName ? "badge-teal" : "badge-navy"}">${state.candidateFileName === s.fileName ? "Loaded" : "Synthetic Sample"}</span>
                      ${ICONS.fileText}
                    </div>
                    <strong>${esc(s.label)}</strong>
                    <span class="mono text-xs">${esc(s.fileName)}</span>
                  </button>
                `).join("")}
              </div>
            ` : state.uploadMode === "file" ? `
              <div class="dropzone" id="resume-dropzone">
                <div class="dropzone-icon">${ICONS.upload}</div>
                <h4>Drop your resume here or click to browse</h4>
                <p>Accepts <strong>.PDF</strong>, <strong>.DOCX</strong>, or <strong>.TXT</strong> (Max 5 MB · Retention policy: ${state.retentionDays} days)</p>
                <input type="file" id="resume-file-input" accept=".pdf,.docx,.txt,text/plain" class="hidden" />
                <button type="button" class="btn btn-primary btn-sm mt-3" id="browse-file-btn">Select File</button>
              </div>
              <div class="banner banner-info mt-3">
                <div class="banner-lead">
                  <span>${ICONS.info}</span>
                  <span><strong>Frontend Prototype Note:</strong> Plain-text <code>.txt</code> files are parsed live in your browser. Binary <code>.pdf</code> and <code>.docx</code> extraction connects to the planned Python <code>PyMuPDF</code> / <code>python-docx</code> API (when selected here, a clearly labeled synthetic demo text is loaded so you can test the full UI flow).</span>
                </div>
              </div>
            ` : `
              <div class="form-group">
                <label class="form-label" for="paste-resume-textarea">
                  <span>Paste raw resume text (include sections like EDUCATION, SKILLS, PROJECTS, EXPERIENCE)</span>
                </label>
                <textarea id="paste-resume-textarea" class="form-textarea" style="min-height:190px;font-family:var(--font-mono);font-size:12.5px;">${esc(state.candidateRawText)}</textarea>
              </div>
              <button type="button" class="btn btn-accent" data-action="parse-pasted-resume">${ICONS.sparkle} Parse &amp; Mask Pasted Resume</button>
            `}

            ${state.candidateFileTypeNote ? `
              <div class="banner banner-amber mt-3">
                <div class="banner-lead"><span>${ICONS.alert}</span><span>${esc(state.candidateFileTypeNote)}</span></div>
              </div>
            ` : ""}
          </div>
        </div>

        ${parsed ? `
          <div class="card">
            <div class="card-head">
              <div>
                <h3>${ICONS.eyeOff} Direct Identifier Masking Preview</h3>
                <p>File: <code class="mono">${esc(state.candidateFileName)}</code> · <strong>${mask.findings.length}</strong> direct identifier(s) stripped before scoring</p>
              </div>
              <div class="tabs">
                <button type="button" class="tab-btn ${state.maskViewMode === "diff" ? "active" : ""}" data-action="set-mask-view" data-view="diff">Side-by-Side Diff</button>
                <button type="button" class="tab-btn ${state.maskViewMode === "masked" ? "active" : ""}" data-action="set-mask-view" data-view="masked">Masked Input Only</button>
                <button type="button" class="tab-btn ${state.maskViewMode === "raw" ? "active" : ""}" data-action="set-mask-view" data-view="raw">Raw Highlighted</button>
              </div>
            </div>
            <div class="card-body">
              <div class="flex flex-wrap gap-2 mb-3">
                ${mask.findings.length ? [...new Set(mask.findings.map((f) => f.type))].map((t) => `<span class="badge badge-teal">Masked: ${esc(t)}</span>`).join("") : `<span class="badge badge-neutral">No direct identifiers detected</span>`}
                ${mask.proxyWarnings.length ? `<span class="badge badge-amber">${ICONS.alert} ${mask.proxyWarnings.length} potential proxy warning(s)</span>` : ""}
              </div>

              ${state.maskViewMode === "diff" ? `
                <div class="grid-2">
                  <div>
                    <div class="text-xs fw-700 text-muted mb-2">RAW UPLOAD (RED = WILL BE MASKED)</div>
                    <div class="diff-view">${mask.rawHighlighted}</div>
                  </div>
                  <div>
                    <div class="text-xs fw-700 text-muted mb-2">SCORING INPUT (TEAL = MASKED · AMBER = PROXY HINT)</div>
                    <div class="diff-view">${mask.maskedHighlighted}</div>
                  </div>
                </div>
              ` : state.maskViewMode === "masked" ? `
                <div class="diff-view">${mask.maskedHighlighted}</div>
              ` : `
                <div class="diff-view">${mask.rawHighlighted}</div>
              `}

              ${mask.proxyWarnings.length ? `
                <div class="banner banner-amber mt-3">
                  <div class="banner-lead">
                    <span>${ICONS.alert}</span>
                    <div>
                      <strong>Honest Limitation — Indirect Proxy Features Detected:</strong> Removing names does not eliminate all proxy bias.
                      <ul style="margin:6px 0 0 18px;padding:0;">
                        ${mask.proxyWarnings.map((pw) => `<li><code class="mono">${esc(pw.term)}</code> — ${esc(pw.note)}</li>`).join("")}
                      </ul>
                    </div>
                  </div>
                </div>
              ` : ""}
            </div>
          </div>

          <div class="grid-2">
            <div class="card">
              <div class="card-head">
                <div>
                  <h3>Extracted Skills (${parsed.allSkills.length})</h3>
                  <p>Confidence: ${parsed.sectionConfidence.skills}% · Semantic aliases highlighted in indigo</p>
                </div>
                <button type="button" class="btn btn-sm btn-secondary" data-action="open-appeal-modal" data-section="Skills">Appeal Extraction</button>
              </div>
              <div class="card-body">
                <div class="text-xs fw-600 text-muted mb-2">DIRECTLY DETECTED</div>
                <div class="chip-list mb-3">
                  ${parsed.exactSkills.length ? parsed.exactSkills.map((s) => `<span class="skill-chip matched">${esc(s)}</span>`).join("") : `<span class="text-sm text-muted">None detected.</span>`}
                </div>
                ${parsed.inferredSkills.length ? `
                  <div class="text-xs fw-600 text-muted mb-2">SEMANTICALLY INFERRED EQUIVALENTS</div>
                  <div class="chip-list">
                    ${parsed.inferredSkills.map((x) => `<span class="skill-chip semantic">${esc(x.skill)} <small style="opacity:0.8;">← "${esc(x.via)}"</small></span>`).join("")}
                  </div>
                ` : ""}
              </div>
            </div>

            <div class="card">
              <div class="card-head">
                <div>
                  <h3>Education</h3>
                  <p>Confidence: ${parsed.sectionConfidence.education}%</p>
                </div>
                <button type="button" class="btn btn-sm btn-secondary" data-action="open-appeal-modal" data-section="Education">Appeal Extraction</button>
              </div>
              <div class="card-body">
                ${parsed.education.map((line) => `<div class="parsed-item"><span>${esc(line)}</span></div>`).join("")}
              </div>
            </div>

            <div class="card">
              <div class="card-head">
                <div>
                  <h3>Projects (${parsed.projects.length})</h3>
                  <p>Confidence: ${parsed.sectionConfidence.projects}%</p>
                </div>
                <button type="button" class="btn btn-sm btn-secondary" data-action="open-appeal-modal" data-section="Projects">Appeal Extraction</button>
              </div>
              <div class="card-body">
                ${parsed.projects.length ? parsed.projects.map((p) => `
                  <div class="parsed-item">
                    <strong>${esc(p.title)}</strong>
                    ${p.bullets.map((b) => `<span>• ${esc(b)}</span>`).join("")}
                  </div>
                `).join("") : `<p class="text-sm text-muted">No project entries found. Add a <code>PROJECTS</code> heading to improve evidence matching.</p>`}
              </div>
            </div>

            <div class="card">
              <div class="card-head">
                <div>
                  <h3>Experience / Internships (${parsed.experience.length})</h3>
                  <p>Confidence: ${parsed.sectionConfidence.experience}%</p>
                </div>
                <button type="button" class="btn btn-sm btn-secondary" data-action="open-appeal-modal" data-section="Experience">Appeal Extraction</button>
              </div>
              <div class="card-body">
                ${parsed.experience.length ? parsed.experience.map((e) => `
                  <div class="parsed-item">
                    <strong>${esc(e.title)}</strong>
                    ${e.bullets.map((b) => `<span>• ${esc(b)}</span>`).join("")}
                  </div>
                `).join("") : `<p class="text-sm text-muted">No experience section detected — entry-level candidates are still weighted heavily on projects &amp; skills.</p>`}
              </div>
            </div>
          </div>

          <div class="flex justify-between items-center flex-wrap gap-3">
            <span class="text-xs text-muted">Next step: compare these masked qualifications against any job description with full score evidence.</span>
            <button type="button" class="btn btn-primary" data-action="nav" data-tab="cand-match">Continue to Job-Fit &amp; Explainability ${ICONS.arrowRight}</button>
          </div>
        ` : ""}
      </div>
    `;
  }

  function renderCandidateMatch() {
    const { parsed, match } = getCandidateParsedAndMatch();
    const job = getActiveJob();
    const jdAudit = NLP.analyzeJobDescription(job.description, job.title);

    if (!parsed || !match) {
      return `
        <div class="card card-pad" style="text-align:center;padding:48px 24px;">
          <h3>Upload a resume first to see explainable matching</h3>
          <p class="text-sm text-muted mt-2 mb-3">Once parsed and masked, you'll see feature contributions, semantic matches, and evidence snippets.</p>
          <button type="button" class="btn btn-primary" data-action="nav" data-tab="cand-upload">Go to Upload &amp; Parse</button>
        </div>
      `;
    }

    return `
      <div class="section-stack view-animate">
        <div class="card card-pad flex justify-between items-center flex-wrap gap-3">
          <div class="flex items-center gap-3 flex-wrap">
            <label class="text-sm fw-600" for="match-job-select">Compare against Job Role:</label>
            <select id="match-job-select" class="form-select" style="width:auto;min-width:240px;" data-action="change-job">
              ${state.jobs.map((j) => `<option value="${esc(j.id)}" ${j.id === job.id ? "selected" : ""}>${esc(j.title)} (${esc(j.location)})</option>`).join("")}
            </select>
            <span class="badge ${jdAudit.neutralityScore >= 90 ? "badge-teal" : "badge-amber"}">JD Neutrality: ${jdAudit.neutralityScore}% (${esc(jdAudit.status)})</span>
          </div>
          <div class="flex gap-2 no-print">
            <button type="button" class="btn btn-sm btn-secondary" data-action="print-report">${ICONS.printer} Print Report</button>
            <button type="button" class="btn btn-sm btn-primary" data-action="export-candidate-report">${ICONS.download} Export JSON</button>
          </div>
        </div>

        <div class="grid-asym-rev">
          <div class="card card-pad" style="text-align:center;">
            <span class="badge badge-navy mb-2">Explainable Job-Fit Summary</span>
            ${Charts.renderGauge(match.weightedScore, "WEIGHTED FIT", match.weightedScore >= state.threshold ? "Above Demo Cutoff" : "Review / Gap Area")}
            <p class="text-sm fw-600 mt-2" style="color:var(--navy-900);">${esc(match.suggestion)}</p>
            <p class="text-xs text-muted mt-2">Calculated strictly from masked job-related criteria (no name, gender, age, photo, or disability data used). Final decisions remain with human recruiters.</p>
          </div>

          <div class="card">
            <div class="card-head">
              <div>
                <h3>Feature Contribution Breakdown (Why this score?)</h3>
                <p>Current criteria weights: Skills ${state.weights.skills}% · Projects ${state.weights.projects}% · Exp ${state.weights.experience}% · Edu ${state.weights.education}%</p>
              </div>
              <span class="badge ${match.engine ? "badge-blue" : "badge-teal"}">${match.engine ? "Server: " + esc(match.engine) : "Zero Protected Traits"}</span>
            </div>
            <div class="card-body">
              ${Charts.renderContributionChart(match.contributions)}
              <div style="border-top:1px solid var(--border);margin-top:14px;padding-top:14px;">
                <div class="text-xs fw-700 text-muted mb-2">METHOD COMPARISON: WHY SEMANTIC MATCHING MATTERS</div>
                ${Charts.renderModeCompareBars(match.keywordScore, match.semanticScore, match.weightedScore)}
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <div>
              <h3>Requirement-by-Requirement Evidence Snippets</h3>
              <p>Every score element links directly to supporting text inside your masked resume.</p>
            </div>
            <div class="flex gap-2">
              <span class="badge badge-teal">${match.exactCount} Exact</span>
              <span class="badge badge-indigo">${match.semanticCount} Semantic</span>
              <span class="badge badge-rose">${match.missingRequired.length} Missing</span>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Requirement</th>
                  <th>Priority</th>
                  <th>Match Type</th>
                  <th>Supporting Resume Evidence</th>
                </tr>
              </thead>
              <tbody>
                ${[...match.reqResults, ...match.prefResults].map((r) => `
                  <tr>
                    <td class="fw-600" style="color:var(--navy-900);">${esc(r.skill)}</td>
                    <td><span class="badge ${r.type === "Required" ? "badge-navy" : "badge-neutral"}">${esc(r.type)}</span></td>
                    <td>
                      ${r.status === "Exact"
                        ? `<span class="badge badge-teal">Exact Match</span>`
                        : r.status === "Semantic"
                          ? `<span class="badge badge-indigo">Semantic ("${esc(r.via)}")</span>`
                          : `<span class="badge badge-rose">Not Found</span>`}
                    </td>
                    <td class="text-sm text-muted">
                      ${r.snippet
                        ? `<span style="color:var(--text);">“${esc(r.snippet)}”</span>`
                        : `<em>No direct evidence found — add a project or coursework bullet if you have this skill.</em>`}
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="banner banner-info">
          <div class="banner-lead">
            <span>${ICONS.mic}</span>
            <div>
              <strong>Turn Skill Gaps into Interview Strength:</strong>
              ${match.missingRequired.length
                ? `Missing required skills detected: <strong>${esc(match.missingRequired.join(", "))}</strong>. Practice targeted questions now.`
                : `You cover all required skills! Move on to project trade-offs and behavioral practice questions.`}
            </div>
          </div>
          <button type="button" class="btn btn-sm btn-accent" data-action="nav" data-tab="cand-interview">Start Interview Prep</button>
        </div>
      </div>
    `;
  }

  function renderCandidateInterview() {
    const { match } = getCandidateParsedAndMatch();
    const job = getActiveJob();
    const missingReq = match ? match.missingRequired : [];
    const missingPref = match ? match.missingPreferred : [];

    const filteredQuestions = QUESTION_BANK.filter((q) => {
      if (state.qFilterCategory === "All") return true;
      if (state.qFilterCategory === "Skill-Gap") {
        return q.category === "Skill-Gap" || q.skills.some((s) => missingReq.includes(s) || missingPref.includes(s));
      }
      return q.category === state.qFilterCategory;
    });

    const activeQ = filteredQuestions.find((q) => q.id === state.selectedQuestionId) || filteredQuestions[0] || QUESTION_BANK[0];
    const saved = state.practiceHistory[activeQ.id];
    const draftVal = state.practiceDraft !== "" ? state.practiceDraft : (saved ? saved.answer : "");
    const practicedCount = Object.keys(state.practiceHistory).length;
    const avgPractice = practicedCount
      ? Math.round(Object.values(state.practiceHistory).reduce((a, b) => a + b.result.overall, 0) / practicedCount)
      : 0;

    return `
      <div class="section-stack view-animate">
        <div class="banner banner-amber">
          <div class="banner-lead">
            <span>${ICONS.info}</span>
            <div>
              <strong>AI-Assisted Practice Notice:</strong> Automated interview questions and rule-based rubric scores are learning aids only — questions may be generic and should be supplemented with mentor/faculty review.
            </div>
          </div>
          <span class="badge badge-navy">${practicedCount} / ${QUESTION_BANK.length} Practiced${practicedCount ? " · Avg " + avgPractice + "%" : ""}</span>
        </div>

        <div class="card card-pad">
          <div class="flex justify-between items-center flex-wrap gap-3 mb-3">
            <div>
              <h3 style="font-size:15.5px;">Skill-Gap Action Plan — ${esc(job.title)}</h3>
              <p class="text-xs text-muted">Prioritized recommendations derived from your masked resume comparison</p>
            </div>
            <div style="min-width:190px;">
              <div class="flex justify-between text-xs fw-600 mb-2" style="margin-bottom:4px;">
                <span>Practice Progress</span><span>${Math.round((practicedCount / QUESTION_BANK.length) * 100)}%</span>
              </div>
              <div class="progress-track"><div class="progress-fill" style="width:${Math.round((practicedCount / QUESTION_BANK.length) * 100)}%"></div></div>
            </div>
          </div>

          <div class="grid-3">
            <div class="parsed-item" style="border-color:var(--rose-border);background:var(--rose-soft);">
              <strong style="color:var(--rose);">High Priority (Missing Required)</strong>
              <span class="mt-2">${missingReq.length ? missingReq.map((s) => `<span class="skill-chip missing" style="margin:2px 4px 2px 0;">${esc(s)}</span>`).join("") : "None — all required skills matched!"}</span>
            </div>
            <div class="parsed-item" style="border-color:var(--amber-border);background:var(--amber-soft);">
              <strong style="color:var(--amber);">Medium Priority (Preferred)</strong>
              <span class="mt-2">${missingPref.length ? missingPref.map((s) => `<span class="skill-chip preferred" style="margin:2px 4px 2px 0;">${esc(s)}</span>`).join("") : "All preferred skills covered!"}</span>
            </div>
            <div class="parsed-item" style="border-color:var(--teal-border);background:var(--teal-soft);">
              <strong style="color:var(--teal-hover);">Ready to Highlight</strong>
              <span class="mt-2">Use concrete STAR stories (Situation, Task, Action, Result) with measurable outcomes from your projects.</span>
            </div>
          </div>
        </div>

        <div class="grid-asym-rev">
          <div class="card">
            <div class="card-head">
              <div>
                <h3>Role-Specific Question Bank</h3>
                <p>Filter by skill gaps, technical depth, projects, or behavioral</p>
              </div>
            </div>
            <div class="card-body">
              <div class="tabs mb-3" style="width:100%;">
                ${["All", "Skill-Gap", "Technical", "Project", "Behavioral"].map((cat) => `
                  <button type="button" class="tab-btn ${state.qFilterCategory === cat ? "active" : ""}" data-action="filter-questions" data-cat="${esc(cat)}">${esc(cat)}</button>
                `).join("")}
              </div>

              <div style="max-height:520px;overflow-y:auto;padding-right:4px;">
                ${filteredQuestions.map((q) => {
                  const done = state.practiceHistory[q.id];
                  const isGap = q.skills.some((s) => missingReq.includes(s));
                  return `
                    <div class="question-card ${activeQ.id === q.id ? "active" : ""}" data-action="select-question" data-qid="${esc(q.id)}">
                      <div class="flex justify-between items-center gap-2 flex-wrap">
                        <div class="flex gap-2 flex-wrap">
                          <span class="badge ${q.category === "Skill-Gap" || isGap ? "badge-rose" : "badge-navy"}">${esc(q.category)}</span>
                          <span class="badge badge-neutral">${esc(q.difficulty)}</span>
                        </div>
                        ${done ? `<span class="badge badge-teal">Practiced: ${done.result.overall}%</span>` : ""}
                      </div>
                      <p>${esc(q.prompt)}</p>
                    </div>
                  `;
                }).join("")}
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-head">
              <div>
                <h3>Interactive Answer Practice Studio</h3>
                <p>Draft your response and receive structured STAR &amp; concept rubric feedback</p>
              </div>
              <span class="badge badge-indigo">Skills: ${esc(activeQ.skills.join(", "))}</span>
            </div>
            <div class="card-body flex-col gap-3">
              <div class="parsed-item" style="background:var(--navy-50);border-color:#c9d8eb;">
                <span class="text-xs fw-700" style="color:var(--primary);text-transform:uppercase;">Practice Prompt</span>
                <strong style="font-size:15px;margin-top:4px;">${esc(activeQ.prompt)}</strong>
                <span class="text-xs text-muted mt-2"><strong>Rubric Hint:</strong> ${esc(activeQ.rubricHint)}</span>
              </div>

              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label" for="answer-textarea">
                  <span>Your Practice Answer</span>
                  <span class="text-xs text-muted" style="font-weight:400;">Aim for 45–120 words</span>
                </label>
                <textarea id="answer-textarea" class="form-textarea" style="min-height:150px;" placeholder="Write your structured answer here (Situation, Task, Action, Result + key technical terms)...">${esc(draftVal)}</textarea>
              </div>

              <div class="flex justify-between items-center flex-wrap gap-2">
                <button type="button" class="btn btn-sm btn-secondary" data-action="insert-sample-answer">Insert Sample Outline</button>
                <button type="button" class="btn btn-accent" data-action="evaluate-answer">${ICONS.sparkle} Check Rubric Feedback</button>
              </div>

              ${saved ? `
                <div class="rubric-box mt-2">
                  <div class="flex justify-between items-center flex-wrap gap-2 mb-3">
                    <div>
                      <h4 style="font-size:14.5px;">Structured Practice Feedback</h4>
                      <span class="text-xs text-muted">Last checked ${formatDate(saved.savedAt)} · ${saved.result.wordCount} words</span>
                    </div>
                    <span class="badge ${saved.result.overall >= 75 ? "badge-teal" : saved.result.overall >= 50 ? "badge-amber" : "badge-rose"}" style="font-size:13px;padding:5px 12px;">Readiness: ${saved.result.overall}%</span>
                  </div>

                  <div class="grid-3 mb-3">
                    <div>
                      <div class="flex justify-between text-xs fw-600 mb-2" style="margin-bottom:4px;"><span>Concept Coverage</span><span>${saved.result.conceptPct}%</span></div>
                      <div class="progress-track"><div class="progress-fill blue" style="width:${saved.result.conceptPct}%"></div></div>
                    </div>
                    <div>
                      <div class="flex justify-between text-xs fw-600 mb-2" style="margin-bottom:4px;"><span>STAR Structure</span><span>${saved.result.starPct}%</span></div>
                      <div class="progress-track"><div class="progress-fill" style="width:${saved.result.starPct}%"></div></div>
                    </div>
                    <div>
                      <div class="flex justify-between text-xs fw-600 mb-2" style="margin-bottom:4px;"><span>Depth &amp; Clarity</span><span>${saved.result.lengthScore}%</span></div>
                      <div class="progress-track"><div class="progress-fill navy" style="width:${saved.result.lengthScore}%"></div></div>
                    </div>
                  </div>

                  <div class="flex flex-wrap gap-2 mb-3">
                    ${Object.entries(saved.result.starSignals).map(([k, ok]) => `
                      <span class="badge ${ok ? "badge-teal" : "badge-neutral"}">${ok ? "✓" : "○"} ${esc(k)}</span>
                    `).join("")}
                  </div>

                  <div class="text-xs fw-700 text-muted mb-2">CONSTRUCTIVE TIPS</div>
                  <ul style="margin:0;padding-left:18px;font-size:13px;color:var(--text-secondary);">
                    ${saved.result.tips.map((t) => `<li style="margin-bottom:4px;">${esc(t)}</li>`).join("")}
                  </ul>
                </div>
              ` : ""}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderCandidatePrivacy() {
    return `
      <div class="section-stack view-animate">
        <div class="grid-2">
          <div class="card">
            <div class="card-head">
              <div>
                <h3>${ICONS.lock} Consent &amp; Data Retention Controls</h3>
                <p>You control how your resume data is stored and processed</p>
              </div>
              <span class="badge ${state.consentGiven ? "badge-teal" : "badge-rose"}">${state.consentGiven ? "Consent Active" : "Consent Withdrawn"}</span>
            </div>
            <div class="card-body flex-col gap-3">
              <div class="flex justify-between items-center parsed-item" style="margin:0;">
                <div>
                  <strong>Processing Consent</strong>
                  <span>Used strictly for job-fit explainability and interview preparation.</span>
                </div>
                <label class="switch-toggle">
                  <input type="checkbox" id="consent-toggle" data-action="toggle-consent" ${state.consentGiven ? "checked" : ""} />
                </label>
              </div>

              <div class="form-group" style="margin:0;">
                <label class="form-label" for="retention-select">Controlled File Retention Period</label>
                <select id="retention-select" class="form-select" data-action="change-retention">
                  <option value="7" ${state.retentionDays === 7 ? "selected" : ""}>Delete automatically after 7 days</option>
                  <option value="30" ${state.retentionDays === 30 ? "selected" : ""}>Delete automatically after 30 days (Recommended)</option>
                  <option value="90" ${state.retentionDays === 90 ? "selected" : ""}>Delete automatically after 90 days (Placement cycle)</option>
                </select>
              </div>

              <div class="banner banner-amber">
                <div class="banner-lead"><span>${ICONS.alert}</span><span>In production, files are encrypted at rest and deleted when retention expires. Here, demo data stays in your browser's local storage.</span></div>
              </div>

              <div class="flex gap-2 flex-wrap">
                <button type="button" class="btn btn-danger btn-sm" data-action="delete-resume-data">Delete My Stored Resume Now</button>
                <button type="button" class="btn btn-secondary btn-sm" data-action="show-privacy-modal">View Full Data Notice</button>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-head">
              <div>
                <h3>What IS Used vs. NEVER Used</h3>
                <p>Data minimization safeguards enforced before scoring</p>
              </div>
            </div>
            <div class="card-body grid-2" style="gap:12px;">
              <div class="parsed-item" style="border-color:var(--teal-border);background:var(--teal-soft);margin:0;">
                <strong style="color:var(--teal-hover);">✓ Used for Matching</strong>
                <span>• Job-relevant skills &amp; tools</span>
                <span>• Academic &amp; personal projects</span>
                <span>• Internships &amp; work experience</span>
                <span>• Relevant degree &amp; coursework</span>
              </div>
              <div class="parsed-item" style="border-color:var(--rose-border);background:var(--rose-soft);margin:0;">
                <strong style="color:var(--rose);">× Excluded / Masked</strong>
                <span>• Name, email, phone &amp; photo</span>
                <span>• Gender, pronouns &amp; marital status</span>
                <span>• Age / DOB &amp; home address</span>
                <span>• Disability / protected notes</span>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <div>
              <h3>Correction Requests &amp; Appeals</h3>
              <p>Request human review if the parser missed or misclassified your resume information</p>
            </div>
            <button type="button" class="btn btn-sm btn-primary" data-action="open-appeal-modal" data-section="General">Submit New Appeal</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Appeal ID</th>
                  <th>Section</th>
                  <th>Description</th>
                  <th>Submitted</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${state.candidateAppeals.length ? state.candidateAppeals.map((a) => `
                  <tr>
                    <td class="mono fw-600">${esc(a.id)}</td>
                    <td><span class="badge badge-navy">${esc(a.section)}</span></td>
                    <td>${esc(a.message)}</td>
                    <td class="text-xs text-muted">${formatDate(a.submittedAt)}</td>
                    <td><span class="badge ${a.status === "Resolved" ? "badge-teal" : "badge-amber"}">${esc(a.status)}</span></td>
                  </tr>
                `).join("") : `<tr><td colspan="5" class="text-muted" style="text-align:center;padding:24px;">No correction appeals submitted yet.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  /* ==========================================================================
     Recruiter Dashboard Views
     ========================================================================== */
  function renderRecruiterOverview() {
    const job = getActiveJob();
    const scored = getScoredCandidates(job, state.scoringMode);
    const audit = NLP.computeFairnessAudit(scored, state.threshold, state.scoringMode);
    const pendingCount = state.candidates.filter((c) => c.humanDecision === "Pending Review").length;
    const shortlistedCount = state.candidates.filter((c) => c.humanDecision === "Shortlisted").length;
    const openAppeals = state.candidates.reduce((sum, c) => sum + c.appeals.filter((a) => a.status === "Open").length, 0);
    const scores = scored.map((s) => s.match.activeScore);
    const jdAudit = NLP.analyzeJobDescription(job.description, job.title);

    return `
      <div class="section-stack view-animate">
        <div class="banner banner-navy">
          <div class="banner-lead">
            <span>${ICONS.shield}</span>
            <div>
              <strong>Human-in-the-Loop Control Active:</strong> AI scores are decision-support estimates only. All shortlisting, holding, and rejection decisions require explicit human review and are logged in the audit trail.
            </div>
          </div>
          <span class="badge" style="background:rgba(255,255,255,0.14);color:#a7f3d0;border-color:rgba(255,255,255,0.2);">Model: ${esc(PROJECT_INFO.modelVersion)}</span>
        </div>

        <div class="grid-4">
          <div class="kpi-card blue">
            <div class="kpi-label">Candidates Screened</div>
            <div class="kpi-value">${scored.length}</div>
            <div class="kpi-sub">Synthetic cohort · ${state.blindMode ? "Blind mode ON" : "Identities visible"}</div>
          </div>
          <div class="kpi-card ${audit.alerts.length ? "rose" : "teal"}">
            <div class="kpi-label">Active Fairness Alerts</div>
            <div class="kpi-value">${audit.alerts.length}</div>
            <div class="kpi-sub">DPD: ${audit.dpd.toFixed(2)} · DIR: ${audit.dir.toFixed(2)}</div>
          </div>
          <div class="kpi-card amber">
            <div class="kpi-label">Pending Human Review</div>
            <div class="kpi-value">${pendingCount}</div>
            <div class="kpi-sub">${openAppeals} open candidate appeal(s)</div>
          </div>
          <div class="kpi-card teal">
            <div class="kpi-label">Human Shortlisted</div>
            <div class="kpi-value">${shortlistedCount}</div>
            <div class="kpi-sub">${state.auditLogs.length} audit log events</div>
          </div>
        </div>

        <div class="grid-asym">
          <div class="card">
            <div class="card-head">
              <div>
                <h3>Score Distribution &amp; Cutoff Sensitivity</h3>
                <p>Role: <strong>${esc(job.title)}</strong> · Mode: <strong>${state.scoringMode === "keyword" ? "Keyword-Only Baseline" : "Bias-Aware Masked + Semantic"}</strong></p>
              </div>
              <select class="form-select" style="width:auto;padding:6px 10px;font-size:12.5px;" data-action="change-job">
                ${state.jobs.map((j) => `<option value="${esc(j.id)}" ${j.id === job.id ? "selected" : ""}>${esc(j.title)}</option>`).join("")}
              </select>
            </div>
            <div class="card-body">
              ${Charts.renderDistributionChart(scores, state.threshold)}
              <div class="slider-row mt-3" style="margin-bottom:0;grid-template-columns:150px 1fr 56px;">
                <label for="ov-threshold-slider">Review Cutoff Score</label>
                <input id="ov-threshold-slider" type="range" min="35" max="90" value="${state.threshold}" data-action="change-threshold" />
                <span class="slider-val">${state.threshold}%</span>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-head">
              <div>
                <h3>Alerts &amp; Action Queue</h3>
                <p>Items requiring human attention before shortlisting</p>
              </div>
            </div>
            <div class="card-body flex-col gap-3">
              ${jdAudit.flags.length ? `
                <div class="parsed-item" style="border-color:var(--amber-border);background:var(--amber-soft);margin:0;">
                  <strong style="color:var(--amber);">${ICONS.alert} JD Wording Alert (${jdAudit.flags.length} phrase${jdAudit.flags.length > 1 ? "s" : ""})</strong>
                  <span>"${esc(jdAudit.flags[0].phrase)}" — ${esc(jdAudit.flags[0].label)}. Review neutral wording suggestions.</span>
                  <button type="button" class="btn btn-sm btn-amber mt-2" data-action="nav" data-tab="rec-jd">Open JD Analyzer</button>
                </div>
              ` : `
                <div class="parsed-item" style="border-color:var(--teal-border);background:var(--teal-soft);margin:0;">
                  <strong style="color:var(--teal-hover);">✓ JD Neutrality Passed (${jdAudit.neutralityScore}%)</strong>
                  <span>No coded or exclusionary phrases flagged in ${esc(job.title)}.</span>
                </div>
              `}

              ${audit.alerts.length ? `
                <div class="parsed-item" style="border-color:var(--rose-border);background:var(--rose-soft);margin:0;">
                  <strong style="color:var(--rose);">${ICONS.alert} ${esc(audit.alerts[0].title)}</strong>
                  <span>${esc(audit.alerts[0].detail)}</span>
                  <button type="button" class="btn btn-sm btn-danger mt-2" data-action="nav" data-tab="rec-fairness">Inspect Fairness Audit</button>
                </div>
              ` : `
                <div class="parsed-item" style="border-color:var(--teal-border);background:var(--teal-soft);margin:0;">
                  <strong style="color:var(--teal-hover);">✓ Aggregate Fairness Metrics Within Demo Threshold</strong>
                  <span>Remember: metrics cannot catch every form of bias — continue manual review.</span>
                </div>
              `}

              <button type="button" class="btn btn-primary btn-block" data-action="nav" data-tab="rec-queue">Review ${pendingCount} Pending Candidate(s) ${ICONS.arrowRight}</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderRecruiterJD() {
    const job = getActiveJob();
    const draft = state.jdEditDraft !== null ? state.jdEditDraft : job.description;
    const analysis = NLP.analyzeJobDescription(draft, job.title);
    const totalW = state.weights.skills + state.weights.projects + state.weights.experience + state.weights.education;

    return `
      <div class="section-stack view-animate">
        <div class="card card-pad flex justify-between items-center flex-wrap gap-3">
          <div class="flex items-center gap-3 flex-wrap">
            <label class="text-sm fw-600" for="jd-select">Active Job Description:</label>
            <select id="jd-select" class="form-select" style="width:auto;min-width:250px;" data-action="change-job">
              ${state.jobs.map((j) => `<option value="${esc(j.id)}" ${j.id === job.id ? "selected" : ""}>${esc(j.title)} — ${esc(j.department)}</option>`).join("")}
            </select>
          </div>
          <button type="button" class="btn btn-sm btn-primary" data-action="open-new-jd-modal">+ Create Custom JD</button>
        </div>

        <div class="grid-asym">
          <div class="card">
            <div class="card-head">
              <div>
                <h3>${ICONS.fileText} Module 3 — JD Analyzer &amp; Biased Language Checker</h3>
                <p>Detects gendered, age-coded, or exclusionary phrasing (inspired by Sivakaminathan &amp; Musi, 2025)</p>
              </div>
              <span class="badge ${analysis.neutralityScore >= 90 ? "badge-teal" : analysis.neutralityScore >= 70 ? "badge-amber" : "badge-rose"}">
                Neutrality: ${analysis.neutralityScore}% · ${esc(analysis.status)}
              </span>
            </div>
            <div class="card-body flex-col gap-3">
              <div class="form-group" style="margin:0;">
                <label class="form-label" for="jd-editor-textarea">
                  <span>Edit Job Description Text</span>
                  <span class="text-xs text-muted" style="font-weight:400;">Click Save to re-score all candidates</span>
                </label>
                <textarea id="jd-editor-textarea" class="form-textarea" style="min-height:150px;">${esc(draft)}</textarea>
              </div>

              <div class="flex justify-between items-center flex-wrap gap-2">
                <div class="flex gap-2 flex-wrap">
                  <button type="button" class="btn btn-sm btn-secondary" data-action="check-jd-draft">Re-run Bias Check</button>
                  ${analysis.flags.length ? `<button type="button" class="btn btn-sm btn-accent" data-action="apply-neutral-jd">${ICONS.sparkle} Apply Neutral Suggestions</button>` : ""}
                </div>
                <button type="button" class="btn btn-sm btn-primary" data-action="save-jd-draft">Save JD &amp; Rescore Queue</button>
              </div>

              <div>
                <div class="text-xs fw-700 text-muted mb-2">HIGHLIGHTED LANGUAGE PREVIEW</div>
                <div class="bias-preview-box">${analysis.highlighted}</div>
              </div>

              ${analysis.flags.length ? `
                <div>
                  <div class="text-xs fw-700 text-muted mb-2">FLAGGED PHRASES (${analysis.flags.length})</div>
                  ${analysis.flags.map((f) => `
                    <div class="parsed-item" style="border-color:${f.severity === "High" ? "var(--rose-border)" : "var(--amber-border)"};background:${f.severity === "High" ? "var(--rose-soft)" : "var(--amber-soft)"};">
                      <div class="flex justify-between items-center flex-wrap gap-2">
                        <strong>“${esc(f.phrase)}” → suggest “${esc(f.suggestion)}”</strong>
                        <span class="badge ${f.severity === "High" ? "badge-rose" : "badge-amber"}">${esc(f.severity)} · ${esc(f.label)}</span>
                      </div>
                      <span>${esc(f.reason)}</span>
                    </div>
                  `).join("")}
                </div>
              ` : `
                <div class="banner banner-teal">
                  <div class="banner-lead"><span>${ICONS.check}</span><span>No gendered, age-coded, or exclusionary terms detected in the current JD draft.</span></div>
                </div>
              `}
            </div>
          </div>

          <div class="flex-col gap-4">
            <div class="card">
              <div class="card-head">
                <div>
                  <h3>Extracted Role Criteria</h3>
                  <p>${esc(job.educationReq)} · ${esc(job.experienceLevel)}</p>
                </div>
              </div>
              <div class="card-body">
                <div class="text-xs fw-700 text-muted mb-2">REQUIRED SKILLS (${job.requiredSkills.length})</div>
                <div class="chip-list mb-3">
                  ${job.requiredSkills.map((s) => `<span class="skill-chip matched">${esc(s)}</span>`).join("")}
                </div>
                <div class="text-xs fw-700 text-muted mb-2">PREFERRED SKILLS (${job.preferredSkills.length})</div>
                <div class="chip-list">
                  ${job.preferredSkills.map((s) => `<span class="skill-chip preferred">${esc(s)}</span>`).join("")}
                </div>
              </div>
            </div>

            <div class="card">
              <div class="card-head">
                <div>
                  <h3>Explainable Scoring Weights</h3>
                  <p>Auto-normalized when scoring · Every update is logged</p>
                </div>
                <span class="badge badge-navy">Sum: ${totalW}</span>
              </div>
              <div class="card-body">
                ${["skills", "projects", "experience", "education"].map((key) => {
                  const labels = { skills: "Skills Match", projects: "Projects", experience: "Experience", education: "Education" };
                  return `
                    <div class="slider-row">
                      <label for="wt-${key}">${labels[key]}</label>
                      <input id="wt-${key}" type="range" min="0" max="80" step="5" value="${state.weights[key]}" data-action="change-weight" data-weight-key="${key}" />
                      <span class="slider-val">${Math.round((state.weights[key] / (totalW || 1)) * 100)}%</span>
                    </div>
                  `;
                }).join("")}
                <div class="flex justify-between items-center mt-3">
                  <button type="button" class="btn btn-sm btn-ghost" data-action="reset-weights">Reset Defaults</button>
                  <button type="button" class="btn btn-sm btn-primary" data-action="commit-weights-log">Log Weight Update</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderRecruiterQueue() {
    const job = getActiveJob();
    const allScored = getScoredCandidates(job, state.scoringMode);

    const filtered = allScored.filter((item) => {
      const { candidate, parsed } = item;
      if (state.recruiterFilterStatus !== "All") {
        if (state.recruiterFilterStatus === "Flagged") {
          if (!(parsed.mask.proxyWarnings.length > 0 || candidate.appeals.some((a) => a.status === "Open"))) return false;
        } else if (candidate.humanDecision !== state.recruiterFilterStatus) {
          return false;
        }
      }
      if (state.recruiterSearch.trim()) {
        const q = state.recruiterSearch.toLowerCase();
        const hay = `${candidate.id} ${candidate.maskedDisplayName} ${parsed.allSkills.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return `
      <div class="section-stack view-animate">
        <div class="card card-pad flex justify-between items-center flex-wrap gap-3">
          <div class="flex items-center gap-3 flex-wrap" style="flex:1;">
            <input type="search" id="rec-search-input" class="form-input" style="max-width:250px;padding:7px 12px;" placeholder="Search ID or skill (e.g. Python)..." value="${esc(state.recruiterSearch)}" />
            <select class="form-select" style="width:auto;padding:7px 10px;" data-action="filter-rec-status">
              ${["All", "Pending Review", "Flagged", "Shortlisted", "Hold", "Rejected"].map((st) => `
                <option value="${esc(st)}" ${state.recruiterFilterStatus === st ? "selected" : ""}>Status: ${esc(st)}</option>
              `).join("")}
            </select>
            <select class="form-select" style="width:auto;padding:7px 10px;" data-action="change-scoring-mode">
              <option value="bias_aware" ${state.scoringMode === "bias_aware" ? "selected" : ""}>Mode: Bias-Aware Semantic</option>
              <option value="keyword" ${state.scoringMode === "keyword" ? "selected" : ""}>Mode: Keyword-Only Baseline</option>
            </select>
          </div>
          <label class="switch-toggle">
            <input type="checkbox" ${state.blindMode ? "checked" : ""} data-action="toggle-blind-mode" />
            <span>Blind Mode</span>
          </label>
        </div>

        <div class="card">
          <div class="card-head">
            <div>
              <h3>${ICONS.users} Human-in-the-Loop Candidate Review Queue</h3>
              <p>Click any candidate row to inspect explainable evidence snippets, resolve appeals, reveal identity (logged), or override AI suggestion.</p>
            </div>
            <span class="badge badge-navy">${filtered.length} of ${allScored.length} shown · Cutoff: ${state.threshold}%</span>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>${state.scoringMode === "keyword" ? "Keyword Score" : "Weighted Fit"}</th>
                  <th>Baseline vs Semantic</th>
                  <th>Skills Status</th>
                  <th>Flags / Appeals</th>
                  <th>AI Note (Support Only)</th>
                  <th>Human Decision</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.length ? filtered.map(({ candidate, parsed, match }) => {
                  const openApl = candidate.appeals.filter((a) => a.status === "Open").length;
                  const showReal = !state.blindMode || candidate.identityRevealed;
                  const score = state.scoringMode === "keyword" ? match.keywordScore : match.weightedScore;
                  return `
                    <tr class="clickable ${state.inspectedCandidateId === candidate.id ? "selected-row" : ""}" data-action="inspect-candidate" data-cid="${esc(candidate.id)}">
                      <td>
                        <div class="fw-700" style="color:var(--navy-900);">${esc(showReal ? candidate.realName : candidate.maskedDisplayName)}</div>
                        <div class="mono text-xs text-muted">${esc(candidate.id)} ${showReal ? "· " + esc(candidate.realEmail) : "· Masked"}</div>
                      </td>
                      <td>
                        <span class="mono fw-700" style="font-size:16px;color:${score >= state.threshold ? "var(--teal-hover)" : score >= 55 ? "var(--amber)" : "var(--rose)"};">${score}%</span>
                        <div class="text-xs text-muted">${score >= state.threshold ? "≥ cutoff" : "< cutoff"}</div>
                      </td>
                      <td class="text-xs">
                        <div>Keyword: <strong class="mono">${match.keywordScore}%</strong></div>
                        <div>Semantic: <strong class="mono" style="color:var(--indigo);">${match.semanticScore}%</strong></div>
                      </td>
                      <td class="text-xs">
                        <span class="badge badge-teal">${match.exactCount + match.semanticCount} Matched</span>
                        ${match.missingRequired.length ? `<span class="badge badge-rose" style="margin-top:4px;">${match.missingRequired.length} Missing</span>` : ""}
                      </td>
                      <td class="text-xs">
                        ${openApl ? `<span class="badge badge-amber">${openApl} Appeal</span>` : ""}
                        ${parsed.mask.proxyWarnings.length ? `<span class="badge badge-neutral" style="margin-top:4px;">${parsed.mask.proxyWarnings.length} Proxy note(s)</span>` : `<span class="text-muted">None</span>`}
                      </td>
                      <td class="text-xs text-muted" style="max-width:155px;">${esc(match.suggestion)}</td>
                      <td>${decisionBadge(candidate.humanDecision)}</td>
                      <td><button type="button" class="btn btn-sm btn-secondary" data-action="inspect-candidate" data-cid="${esc(candidate.id)}">Review</button></td>
                    </tr>
                  `;
                }).join("") : `<tr><td colspan="8" class="text-muted" style="text-align:center;padding:28px;">No candidates match current filters.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function renderRecruiterFairness() {
    const job = getActiveJob();
    const scoredActive = getScoredCandidates(job, state.scoringMode);
    const audit = NLP.computeFairnessAudit(scoredActive, state.threshold, state.scoringMode);
    const auditKeyword = NLP.computeFairnessAudit(getScoredCandidates(job, "keyword"), state.threshold, "keyword");
    const auditAware = NLP.computeFairnessAudit(getScoredCandidates(job, "bias_aware"), state.threshold, "bias_aware");

    const dpdPos = Math.min(100, (audit.dpd / 0.5) * 100);
    const eodPos = Math.min(100, (audit.eod / 0.5) * 100);
    const dirPos = Math.min(100, audit.dir * 100);

    return `
      <div class="section-stack view-animate">
        <div class="banner banner-info">
          <div class="banner-lead">
            <span>${ICONS.scale}</span>
            <div>
              <strong>Governance &amp; Synthetic Data Notice:</strong> Aggregate fairness auditing is shown over <strong>synthetic consented cohorts (Group A, B, C)</strong> to demonstrate Demographic Parity Difference, Disparate Impact Ratio, and Equal Opportunity Difference. Real-world group auditing requires lawful basis, consent, and safeguards.
            </div>
          </div>
        </div>

        <div class="card card-pad flex justify-between items-center flex-wrap gap-3">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="text-sm fw-700" style="color:var(--navy-900);">Compare Scoring Pipeline:</span>
            <div class="tabs">
              <button type="button" class="tab-btn ${state.scoringMode === "keyword" ? "active" : ""}" data-action="set-scoring-mode" data-mode="keyword">Keyword-Only Baseline (DPD ${auditKeyword.dpd.toFixed(2)})</button>
              <button type="button" class="tab-btn ${state.scoringMode === "bias_aware" ? "active" : ""}" data-action="set-scoring-mode" data-mode="bias_aware">Bias-Aware Masked + Semantic (DPD ${auditAware.dpd.toFixed(2)})</button>
            </div>
          </div>
          <div class="flex items-center gap-2" style="min-width:210px;">
            <label class="text-xs fw-600 text-muted" for="fair-thresh">Threshold:</label>
            <input id="fair-thresh" type="range" min="35" max="90" value="${state.threshold}" data-action="change-threshold" style="flex:1;accent-color:var(--navy-900);" />
            <span class="mono fw-700 text-sm">${state.threshold}%</span>
          </div>
        </div>

        <div class="grid-3">
          <div class="metric-gauge-card">
            <div class="metric-header">
              <span class="text-sm fw-600">Demographic Parity Diff (DPD)</span>
              <span class="badge ${audit.dpd <= 0.15 ? "badge-teal" : audit.dpd <= 0.30 ? "badge-amber" : "badge-rose"}">${audit.dpd <= 0.15 ? "Within Target" : "Review Flag"}</span>
            </div>
            <div class="metric-big">${audit.dpd.toFixed(2)}</div>
            <div class="metric-bar"><span class="metric-marker" style="left:${dpdPos}%;"></span></div>
            <div class="flex justify-between text-xs text-muted"><span>0.00 (Ideal)</span><span>0.15 ref</span><span>0.50+</span></div>
          </div>

          <div class="metric-gauge-card">
            <div class="metric-header">
              <span class="text-sm fw-600">Disparate Impact Ratio (DIR)</span>
              <span class="badge ${audit.dir >= 0.80 ? "badge-teal" : audit.dir >= 0.65 ? "badge-amber" : "badge-rose"}">${audit.dir >= 0.80 ? "≥ 0.80 Rule" : "Below 0.80"}</span>
            </div>
            <div class="metric-big">${audit.dir.toFixed(2)}</div>
            <div class="metric-bar dir-bar"><span class="metric-marker" style="left:${dirPos}%;"></span></div>
            <div class="flex justify-between text-xs text-muted"><span>0.00</span><span>0.80 rule</span><span>1.00 (Parity)</span></div>
          </div>

          <div class="metric-gauge-card">
            <div class="metric-header">
              <span class="text-sm fw-600">Equal Opportunity Diff (EOD)</span>
              <span class="badge ${audit.eod <= 0.15 ? "badge-teal" : audit.eod <= 0.30 ? "badge-amber" : "badge-rose"}">${audit.eod <= 0.15 ? "Within Target" : "Review Flag"}</span>
            </div>
            <div class="metric-big">${audit.eod.toFixed(2)}</div>
            <div class="metric-bar"><span class="metric-marker" style="left:${eodPos}%;"></span></div>
            <div class="flex justify-between text-xs text-muted"><span>0.00 (Ideal)</span><span>0.15 ref</span><span>0.50+</span></div>
          </div>
        </div>

        <div class="grid-asym">
          <div class="card">
            <div class="card-head">
              <div>
                <h3>Cohort Selection Rate &amp; Equal Opportunity Comparison</h3>
                <p>Role: ${esc(job.title)} · Try toggling between Keyword Baseline and Bias-Aware Semantic above!</p>
              </div>
            </div>
            <div class="card-body">
              ${Charts.renderFairnessGroupChart(audit.groups)}
              <div class="table-wrap mt-3">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Synthetic Cohort</th>
                      <th>Count</th>
                      <th>Avg Score</th>
                      <th>Pass Rate (SR)</th>
                      <th>Qualified TPR</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${audit.groups.map((g) => `
                      <tr>
                        <td class="fw-700">${esc(g.group)}</td>
                        <td>${g.total}</td>
                        <td class="mono">${g.avgScore}%</td>
                        <td class="mono fw-600">${Math.round(g.selectionRate * 100)}% (${g.selected}/${g.total})</td>
                        <td class="mono fw-600" style="color:var(--teal-hover);">${Math.round(g.tpr * 100)}% (${g.qualifiedSelected}/${g.qualifiedTotal})</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-head">
              <div>
                <h3>Active Bias Alerts &amp; Remediation</h3>
                <p>${audit.alerts.length} active flag(s) at cutoff ${state.threshold}%</p>
              </div>
            </div>
            <div class="card-body flex-col gap-3">
              ${audit.alerts.length ? audit.alerts.map((al) => `
                <div class="parsed-item" style="margin:0;border-color:${al.level === "high" ? "var(--rose-border)" : "var(--amber-border)"};background:${al.level === "high" ? "var(--rose-soft)" : "var(--amber-soft)"};">
                  <strong style="color:${al.level === "high" ? "var(--rose)" : "var(--amber)"};">${ICONS.alert} ${esc(al.title)}</strong>
                  <span>${esc(al.detail)}</span>
                  <span class="text-xs fw-600 mt-2" style="color:var(--navy-900);">Recommended action: ${esc(al.remediation)}</span>
                </div>
              `).join("") : `
                <div class="banner banner-teal">
                  <div class="banner-lead"><span>${ICONS.check}</span><div><strong>No threshold-based disparity alerts triggered.</strong><br/>Continue documenting qualitative review notes — fairness metrics alone cannot detect every form of contextual disadvantage.</div></div>
                </div>
              `}
              <button type="button" class="btn btn-secondary btn-sm" data-action="record-fairness-signoff">${ICONS.clipboard} Log Fairness Audit Check</button>
            </div>
          </div>
        </div>

        ${backendReady ? `
          <div class="card">
            <div class="card-head">
              <div>
                <h3>Baseline ML Classifier Evaluation (Slide 6 &amp; 11)</h3>
                <p>${mlBenchmark ? esc(mlBenchmark.datasetNote) + " · Engine: " + esc(mlBenchmark.engine) : "Run Logistic Regression, SVM, and Random Forest comparison on job-relevant features only."}</p>
              </div>
              <button type="button" class="btn btn-sm btn-primary" data-action="run-ml-benchmark" ${mlBenchmarkLoading ? "disabled" : ""}>${ICONS.sparkle} ${mlBenchmarkLoading ? "Evaluating..." : mlBenchmark ? "Refresh Metrics" : "Run ML Benchmark"}</button>
            </div>
            ${mlBenchmark ? `
              <div class="card-body" style="padding-bottom:8px;">
                ${Charts.renderMlComparisonChart(mlBenchmark.models)}
              </div>
              <div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>Classifier</th><th>Accuracy</th><th>Precision</th><th>Recall</th><th>F1-Score</th><th>Status</th></tr></thead>
                  <tbody>
                    ${mlBenchmark.models.map((m) => `
                      <tr>
                        <td class="fw-600" style="color:var(--navy-900);">${esc(m.model)}</td>
                        <td class="mono fw-700">${m.accuracy}%</td>
                        <td class="mono">${m.precision}%</td>
                        <td class="mono">${m.recall}%</td>
                        <td class="mono fw-700" style="color:var(--teal-hover);">${m.f1}%</td>
                        <td>${m.model === mlBenchmark.topModel ? `<span class="badge badge-teal">Top F1</span>` : `<span class="badge badge-neutral">Baseline</span>`}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            ` : `<div class="card-body text-sm text-muted">Click <strong>Run ML Benchmark</strong> to train and compare Logistic Regression, SVM, and Random Forest live via Flask backend (zero protected traits used).</div>`}
          </div>
        ` : ""}
      </div>
    `;
  }

  function renderRecruiterAudit() {
    const q = state.auditSearch.trim().toLowerCase();
    const logs = state.auditLogs.filter((l) => {
      if (!q) return true;
      return `${l.id} ${l.actor} ${l.role} ${l.action} ${l.target} ${l.details}`.toLowerCase().includes(q);
    });

    return `
      <div class="section-stack view-animate">
        <div class="card card-pad flex justify-between items-center flex-wrap gap-3">
          <div class="flex items-center gap-3 flex-wrap" style="flex:1;">
            <input type="search" id="audit-search-input" class="form-input" style="max-width:290px;padding:7px 12px;" placeholder="Filter logs (override, appeal, weight)..." value="${esc(state.auditSearch)}" />
            <span class="badge badge-navy">${logs.length} record(s)</span>
            <span class="badge badge-neutral mono">${esc(PROJECT_INFO.modelVersion)}</span>
          </div>
          <div class="flex gap-2 flex-wrap">
            <button type="button" class="btn btn-sm btn-secondary" data-action="export-audit-csv">${ICONS.download} Export CSV</button>
            <button type="button" class="btn btn-sm btn-primary" data-action="export-audit-json">${ICONS.download} Export JSON</button>
            <button type="button" class="btn btn-sm btn-danger" data-action="reset-demo-data">${ICONS.refresh} Reset Demo</button>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <div>
              <h3>${ICONS.clipboard} Governance &amp; Accountability Audit Log</h3>
              <p>Immutable-style chronological trace of consent events, JD wording updates, scoring-weight edits, identity reveals, appeals &amp; human overrides.</p>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Log ID</th>
                  <th>Timestamp</th>
                  <th>Actor / Role</th>
                  <th>Event</th>
                  <th>Target</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                ${logs.map((l) => `
                  <tr>
                    <td class="mono fw-600 text-xs">${esc(l.id)}</td>
                    <td class="text-xs text-muted" style="white-space:nowrap;">${formatDate(l.timestamp)}</td>
                    <td>
                      <div class="fw-600 text-sm">${esc(l.actor)}</div>
                      <div class="text-xs text-muted">${esc(l.role)}</div>
                    </td>
                    <td><span class="badge ${l.action.includes("Override") || l.action.includes("Reveal") ? "badge-amber" : l.action.includes("Appeal") ? "badge-indigo" : "badge-navy"}">${esc(l.action)}</span></td>
                    <td class="mono text-xs">${esc(l.target)}</td>
                    <td class="text-xs" style="max-width:340px;">${esc(l.details)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  /* ==========================================================================
     Shared Project Overview, Methodology, Team & References (Viva View)
     ========================================================================== */
  function renderAboutProjectView(isPublic) {
    return `
      <div class="section-stack view-animate">
        <div class="college-banner">
          <div>
            <span class="badge" style="background:rgba(255,255,255,0.14);color:#a7f3d0;border-color:rgba(255,255,255,0.2);">Session ${esc(PROJECT_INFO.session)} · ${esc(PROJECT_INFO.department)}</span>
            <h2>${esc(PROJECT_INFO.title)}</h2>
            <p>${esc(PROJECT_INFO.institute)} · ${esc(PROJECT_INFO.location)}</p>
            <p class="mt-2"><strong>Guide:</strong> ${esc(PROJECT_INFO.guide)}</p>
          </div>
          ${isPublic ? `<button type="button" class="btn btn-accent" data-action="back-to-auth">← Back to Portal Login</button>` : ""}
        </div>

        <div class="card card-pad">
          <h3 class="mb-3">Project Team Members</h3>
          <div class="team-grid">
            ${PROJECT_INFO.team.map((m) => `
              <div class="team-card">
                <div class="team-avatar">${esc(m.initials)}</div>
                <strong class="text-sm" style="color:var(--navy-900);display:block;">${esc(m.name)}</strong>
                <span class="mono text-xs text-muted">${esc(m.roll)}</span>
              </div>
            `).join("")}
          </div>
        </div>

        <div class="grid-2">
          <div class="card card-pad">
            <h3 class="mb-3">High-Level System Architecture (6 Layers)</h3>
            ${PROJECT_INFO.architectureLayers.map((layer, idx) => `
              <div class="arch-layer">
                <span class="arch-layer-title">${esc(layer.layer)}</span>
                <div class="arch-layer-items">
                  ${layer.items.map((it) => `<span class="badge badge-navy">${esc(it)}</span>`).join("")}
                </div>
              </div>
              ${idx < PROJECT_INFO.architectureLayers.length - 1 ? `<div class="arch-connector">↓</div>` : ""}
            `).join("")}
          </div>

          <div class="card card-pad">
            <h3 class="mb-3">7-Step Methodology</h3>
            <div class="flex-col gap-2">
              ${PROJECT_INFO.methodology.map((m) => `
                <div class="parsed-item" style="margin:0;">
                  <strong><span class="badge badge-teal" style="margin-right:6px;">${esc(m.step)}</span>${esc(m.title)}</strong>
                  <span>${esc(m.desc)}</span>
                </div>
              `).join("")}
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <div>
              <h3>Modules &amp; 7-Week Development Timeline</h3>
              <p>Frontend prototype status aligned with the academic synopsis</p>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Module</th><th>Main Activities</th><th>Timeline</th><th>Prototype Status</th></tr></thead>
              <tbody>
                ${PROJECT_INFO.modules.map((mod) => `
                  <tr>
                    <td class="fw-600">${esc(mod.name)}</td>
                    <td>${esc(mod.activities)}</td>
                    <td class="mono">${esc(mod.week)}</td>
                    <td><span class="badge ${mod.status === "Ongoing" ? "badge-amber" : "badge-teal"}">${esc(mod.status)}</span></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><div><h3>Technology Stack (Frontend Live Demo + Planned Backend)</h3></div></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Layer</th><th>Technologies</th><th>Current State</th></tr></thead>
              <tbody>
                ${PROJECT_INFO.stack.map((st) => `
                  <tr>
                    <td class="fw-600">${esc(st.layer)}</td>
                    <td>${esc(st.tech)}</td>
                    <td><span class="badge ${st.note.includes("Implemented") || st.note.includes("active") || st.note.includes("RBAC") ? "badge-teal" : "badge-neutral"}">${esc(st.note)}</span></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="grid-3">
          <div class="card card-pad">
            <h3 class="mb-2" style="color:var(--teal-hover);">Advantages</h3>
            <ul style="margin:0;padding-left:18px;font-size:13px;color:var(--text-secondary);">
              ${PROJECT_INFO.advantages.map((x) => `<li style="margin-bottom:5px;">${esc(x)}</li>`).join("")}
            </ul>
          </div>
          <div class="card card-pad">
            <h3 class="mb-2" style="color:var(--amber);">Honest Limitations</h3>
            <ul style="margin:0;padding-left:18px;font-size:13px;color:var(--text-secondary);">
              ${PROJECT_INFO.limitations.map((x) => `<li style="margin-bottom:5px;">${esc(x)}</li>`).join("")}
            </ul>
          </div>
          <div class="card card-pad">
            <h3 class="mb-2" style="color:var(--navy-900);">Ethics, Privacy &amp; Security</h3>
            <ul style="margin:0;padding-left:18px;font-size:13px;color:var(--text-secondary);">
              ${PROJECT_INFO.ethics.map((x) => `<li style="margin-bottom:5px;">${esc(x)}</li>`).join("")}
            </ul>
          </div>
        </div>

        <div class="card card-pad">
          <h3 class="mb-3">Literature Review &amp; References</h3>
          <div class="grid-2" style="gap:12px;">
            ${PROJECT_INFO.references.map((ref) => `
              <div class="parsed-item" style="margin:0;">
                <div class="flex justify-between items-center gap-2 mb-2">
                  <span class="badge badge-navy">${esc(ref.year)}</span>
                  ${ref.doi ? `<span class="mono text-xs text-muted">DOI: ${esc(ref.doi)}</span>` : ""}
                </div>
                <strong>${esc(ref.title)}</strong>
                <span class="text-xs text-muted">${esc(ref.authors)} — <em>${esc(ref.venue)}</em></span>
                <span class="mt-2">${esc(ref.finding)}</span>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;
  }

  /* ==========================================================================
     Recruiter Candidate Detail Inspector Drawer
     ========================================================================== */
  function renderInspector() {
    const root = document.getElementById("inspector-root");
    if (!root) return;
    if (!state.inspectedCandidateId || state.sessionRole !== "recruiter") {
      root.innerHTML = "";
      return;
    }
    const cand = state.candidates.find((c) => c.id === state.inspectedCandidateId);
    if (!cand) {
      root.innerHTML = "";
      return;
    }

    const job = getActiveJob();
    const parsed = NLP.parseResume(cand.rawText);
    const match = NLP.evaluateMatch(parsed, job, state.weights, state.scoringMode);
    const showReal = !state.blindMode || cand.identityRevealed;

    root.innerHTML = `
      <div class="inspector-overlay" id="inspector-overlay">
        <aside class="inspector-drawer" role="dialog" aria-modal="true" aria-label="Candidate review details">
          <div class="inspector-head">
            <div>
              <div class="flex gap-2 items-center flex-wrap mb-2">
                <span class="badge" style="background:rgba(255,255,255,0.16);color:#fff;">${esc(cand.id)}</span>
                <span class="badge" style="background:rgba(45,212,191,0.22);color:#99f6e4;">${esc(cand.auditGroup)} (Synthetic)</span>
              </div>
              <h3>${esc(showReal ? cand.realName : cand.maskedDisplayName)}</h3>
              <p>${showReal ? esc(cand.realEmail) : "Direct identifiers masked under Blind Mode"} · Role: ${esc(job.title)}</p>
            </div>
            <button type="button" class="inspector-close" data-action="close-inspector" aria-label="Close inspector">${ICONS.x}</button>
          </div>

          <div class="inspector-body">
            <div class="flex justify-between items-center flex-wrap gap-2">
              <div class="flex items-center gap-3">
                <span class="mono fw-700" style="font-size:28px;color:var(--navy-900);">${match.activeScore}%</span>
                <div>
                  <div class="text-xs fw-700 text-muted">${state.scoringMode === "keyword" ? "KEYWORD BASELINE" : "WEIGHTED FIT"}</div>
                  <div class="text-xs">${esc(match.suggestion)}</div>
                </div>
              </div>
              ${!showReal ? `<button type="button" class="btn btn-sm btn-secondary" data-action="request-reveal-identity" data-cid="${esc(cand.id)}">${ICONS.eye} Reveal Identity (Logged)</button>` : `<span class="badge badge-amber">Identity Visible</span>`}
            </div>

            ${Charts.renderContributionChart(match.contributions)}

            ${cand.appeals.length ? `
              <div>
                <h4 style="font-size:13.5px;margin-bottom:8px;">Candidate Appeals / Correction Requests</h4>
                ${cand.appeals.map((a) => `
                  <div class="parsed-item" style="border-color:var(--amber-border);background:var(--amber-soft);">
                    <div class="flex justify-between items-center gap-2">
                      <strong>${esc(a.id)} · ${esc(a.section)}</strong>
                      <span class="badge ${a.status === "Resolved" ? "badge-teal" : "badge-amber"}">${esc(a.status)}</span>
                    </div>
                    <span>${esc(a.message)}</span>
                    ${a.status === "Open" ? `<button type="button" class="btn btn-sm btn-accent mt-2" data-action="resolve-appeal" data-cid="${esc(cand.id)}" data-aid="${esc(a.id)}">Mark Reviewed &amp; Resolved</button>` : ""}
                  </div>
                `).join("")}
              </div>
            ` : ""}

            ${parsed.mask.proxyWarnings.length ? `
              <div class="banner banner-amber">
                <div class="banner-lead">
                  <span>${ICONS.alert}</span>
                  <div>
                    <strong>Proxy &amp; Context Reminders:</strong>
                    ${parsed.mask.proxyWarnings.map((pw) => `<div>• <code class="mono">${esc(pw.term)}</code> — ${esc(pw.note)}</div>`).join("")}
                  </div>
                </div>
              </div>
            ` : ""}

            <div>
              <h4 style="font-size:13.5px;margin-bottom:8px;">Supporting Resume Evidence</h4>
              ${match.reqResults.map((r) => `
                <div class="parsed-item">
                  <div class="flex justify-between items-center gap-2">
                    <strong>${esc(r.skill)}</strong>
                    <span class="badge ${r.status === "Exact" ? "badge-teal" : r.status === "Semantic" ? "badge-indigo" : "badge-rose"}">${esc(r.status)}${r.status === "Semantic" ? " (" + esc(r.via) + ")" : ""}</span>
                  </div>
                  <span class="text-xs">${r.snippet ? "“" + esc(r.snippet) + "”" : "No direct evidence located in masked text."}</span>
                </div>
              `).join("")}
            </div>

            <div>
              <h4 style="font-size:13.5px;margin-bottom:8px;">Human Recruiter Decision &amp; Override Note</h4>
              <p class="text-xs text-muted mb-2">Current status: ${decisionBadge(cand.humanDecision)} ${cand.reviewedAt ? "· " + formatDate(cand.reviewedAt) : ""}</p>
              <div class="form-group" style="margin-bottom:10px;">
                <label class="form-label" for="override-note-input">Justification / Review Note <span class="text-muted" style="font-weight:400;">(recorded in Audit Log)</span></label>
                <textarea id="override-note-input" class="form-textarea" style="min-height:78px;" placeholder="Explain rationale (mandatory when overriding AI suggestion)...">${esc(cand.overrideNote)}</textarea>
              </div>
              <div class="flex flex-wrap gap-2">
                <button type="button" class="btn btn-sm btn-accent" data-action="save-human-decision" data-cid="${esc(cand.id)}" data-decision="Shortlisted">${ICONS.check} Shortlist</button>
                <button type="button" class="btn btn-sm btn-amber" data-action="save-human-decision" data-cid="${esc(cand.id)}" data-decision="Hold">Hold / Clarify</button>
                <button type="button" class="btn btn-sm btn-danger" data-action="save-human-decision" data-cid="${esc(cand.id)}" data-decision="Rejected">Not Selected</button>
                <button type="button" class="btn btn-sm btn-ghost" data-action="save-human-decision" data-cid="${esc(cand.id)}" data-decision="Pending Review">Reset</button>
              </div>
            </div>
          </div>

          <div class="inspector-foot flex justify-between items-center">
            <span class="text-xs text-muted">Final decision belongs solely to human reviewer.</span>
            <button type="button" class="btn btn-sm btn-secondary" data-action="close-inspector">Close</button>
          </div>
        </aside>
      </div>
    `;

    const ov = document.getElementById("inspector-overlay");
    if (ov) {
      ov.addEventListener("click", (e) => {
        if (e.target === ov) {
          state.inspectedCandidateId = null;
          renderInspector();
        }
      });
    }
  }

  /* ==========================================================================
     Authenticated Shell Layout
     ========================================================================== */
  function getNavItems() {
    if (state.sessionRole === "candidate") {
      return [
        { section: "Candidate Workspace" },
        { id: "cand-overview", label: "Overview & Flow", icon: ICONS.home },
        { id: "cand-upload", label: "Upload & Masking", icon: ICONS.upload },
        { id: "cand-match", label: "Job-Fit & Evidence", icon: ICONS.target },
        { id: "cand-interview", label: "Interview Readiness", icon: ICONS.mic, badge: Object.keys(state.practiceHistory).length || null },
        { id: "cand-privacy", label: "Privacy & Appeals", icon: ICONS.lock },
        { section: "Project Details" },
        { id: "about-project", label: "Architecture & Info", icon: ICONS.book }
      ];
    }
    const alerts = NLP.computeFairnessAudit(getScoredCandidates(), state.threshold, state.scoringMode).alerts.length;
    const pending = state.candidates.filter((c) => c.humanDecision === "Pending Review").length;
    return [
      { section: "Recruiter Dashboard" },
      { id: "rec-overview", label: "Screening Overview", icon: ICONS.home },
      { id: "rec-jd", label: "JD Analyzer & Weights", icon: ICONS.fileText },
      { id: "rec-queue", label: "Review Queue", icon: ICONS.users, badge: pending || null },
      { id: "rec-fairness", label: "Fairness Audit", icon: ICONS.scale, badge: alerts || null, alert: alerts > 0 },
      { id: "rec-audit", label: "Audit Logs & Export", icon: ICONS.clipboard },
      { section: "Project Details" },
      { id: "about-project", label: "Architecture & Info", icon: ICONS.book }
    ];
  }

  function getTabMeta(tab) {
    const map = {
      "cand-overview": ["Candidate Portal", "Transparent resume screening & interview readiness workflow"],
      "cand-upload": ["Upload, Parse & Mask", "Inspect structured extraction and identifier redaction before scoring"],
      "cand-match": ["Explainable Job-Fit Report", "Feature contributions, semantic matching & resume evidence snippets"],
      "cand-interview": ["Interview Readiness Studio", "Skill-gap action plan, targeted questions & rubric feedback"],
      "cand-privacy": ["Privacy, Consent & Appeals", "Data minimization, retention period & extraction correction requests"],
      "rec-overview": ["Recruiter Dashboard", "Human-supervised screening overview & cutoff sensitivity"],
      "rec-jd": ["Job Description Analyzer", "Biased wording checks, skill extraction & explainable weights"],
      "rec-queue": ["Candidate Review Queue", "Blind review, evidence inspection & logged override decisions"],
      "rec-fairness": ["Fairness Audit & Alerts", "Aggregate DPD, DIR & EOD checks over synthetic cohorts"],
      "rec-audit": ["Audit Logs & Governance", "Traceability across criteria updates, reveals, appeals & decisions"],
      "about-project": ["Project Info & Viva Guide", "Architecture, methodology, team, ethics & literature references"]
    };
    return map[tab] || ["FairScreen", "Bias-Aware AI Resume Screening"];
  }

  function renderMainContent() {
    switch (state.activeTab) {
      case "cand-overview": return renderCandidateOverview();
      case "cand-upload": return renderCandidateUpload();
      case "cand-match": return renderCandidateMatch();
      case "cand-interview": return renderCandidateInterview();
      case "cand-privacy": return renderCandidatePrivacy();
      case "rec-overview": return renderRecruiterOverview();
      case "rec-jd": return renderRecruiterJD();
      case "rec-queue": return renderRecruiterQueue();
      case "rec-fairness": return renderRecruiterFairness();
      case "rec-audit": return renderRecruiterAudit();
      case "about-project": return renderAboutProjectView(false);
      default: return renderCandidateOverview();
    }
  }

  function renderAppShell() {
    const navItems = getNavItems();
    const [title, subtitle] = getTabMeta(state.activeTab);
    return `
      <div class="app-shell">
        <div class="sidebar-backdrop ${state.sidebarOpen ? "open" : ""}" data-action="close-sidebar"></div>

        <aside class="sidebar ${state.sidebarOpen ? "open" : ""}" aria-label="Main Navigation">
          <div class="sidebar-brand">
            <div class="brand-mark sm">${ICONS.shield}</div>
            <div>
              <div class="brand-title" style="font-size:16px;">${esc(PROJECT_INFO.shortTitle)}</div>
              <div class="brand-sub" style="font-size:11px;">Bias-Aware Prototype</div>
            </div>
          </div>

          <div class="sidebar-role-pill">
            <div>
              <small>${state.sessionRole === "candidate" ? "Candidate Role" : "Recruiter Role"}</small>
              <strong>${esc(state.userName)}</strong>
            </div>
            <span class="status-dot teal" title="Session Active"></span>
          </div>

          <nav class="sidebar-nav">
            ${navItems.map((it) => {
              if (it.section) return `<div class="nav-section-label">${esc(it.section)}</div>`;
              return `
                <button type="button" class="nav-item ${state.activeTab === it.id ? "active" : ""}" data-action="nav" data-tab="${esc(it.id)}">
                  ${it.icon}
                  <span>${esc(it.label)}</span>
                  ${it.badge ? `<span class="nav-badge ${it.alert ? "alert" : ""}">${it.badge}</span>` : ""}
                </button>
              `;
            }).join("")}
          </nav>

          <div class="sidebar-footer">
            <p class="sidebar-notice">Decision-support prototype only. Final hiring decisions remain with human recruiters.</p>
            <div class="sidebar-actions">
              <button type="button" class="btn" data-action="quick-switch-role" title="Switch Portal Role">
                ${ICONS.refresh} Switch
              </button>
              <button type="button" class="btn" data-action="logout" title="Back to Login">
                ${ICONS.logout} Exit
              </button>
            </div>
          </div>
        </aside>

        <div class="main-area">
          <header class="topbar">
            <div class="topbar-left">
              <button type="button" class="mobile-menu-btn" data-action="toggle-sidebar" aria-label="Toggle navigation">${ICONS.menu}</button>
              <div class="topbar-title-wrap">
                <h2>${esc(title)}</h2>
                <p>${esc(subtitle)}</p>
              </div>
            </div>

            <div class="topbar-right">
              <button type="button" class="badge ${backendReady ? "badge-teal" : "badge-neutral"} hide-mobile" style="cursor:pointer;" data-action="open-backend-modal" title="${backendReady ? "Click to inspect Flask backend connection" : "Click to connect Flask backend URL"}">${backendReady ? "● Live Backend" : "○ Offline Demo"}</button>
              <span class="status-dot-pill hide-mobile" title="Final decisions remain with human recruiters">
                <span class="status-dot"></span> Decision Support Only
              </span>
              <button type="button" class="btn btn-sm btn-secondary" data-action="show-privacy-modal">
                ${ICONS.lock} Ethics &amp; Data
              </button>
            </div>
          </header>

          <main class="page-content">
            ${renderMainContent()}
          </main>
        </div>
      </div>
    `;
  }

  /* ==========================================================================
     Core Render & Dynamic Input Binding
     ========================================================================== */
  function render() {
    const app = document.getElementById("app");
    if (!app) return;

    if (state.screen === "auth") {
      app.innerHTML = renderAuthScreen();
    } else if (state.screen === "public_about") {
      app.innerHTML = `<div style="max-width:1280px;margin:0 auto;padding:24px 20px 56px;">${renderAboutProjectView(true)}</div>`;
    } else {
      app.innerHTML = renderAppShell();
    }

    renderInspector();
    renderModal();
    bindDynamicControls();
  }

  function bindDynamicControls() {
    /* Auth screen live bindings */
    const authName = document.getElementById("auth-name-input");
    if (authName) {
      authName.addEventListener("input", (e) => { state.authName = e.target.value; });
    }
    const authEmail = document.getElementById("auth-email-input");
    if (authEmail) {
      authEmail.addEventListener("input", (e) => { state.authEmail = e.target.value; });
    }
    const authPass = document.getElementById("auth-password-input");
    if (authPass) {
      authPass.addEventListener("input", (e) => { state.authPassword = e.target.value; });
    }
    const authCb = document.getElementById("auth-consent-cb");
    if (authCb) {
      authCb.addEventListener("change", (e) => {
        state.authConsent = e.target.checked;
        const enterBtn = document.querySelector('[data-action="enter-workspace"], [data-action="submit-backend-auth"]');
        if (enterBtn) enterBtn.disabled = !state.authConsent;
      });
    }

    /* Resume drag & drop + file input */
    const dropzone = document.getElementById("resume-dropzone");
    const fileInput = document.getElementById("resume-file-input");
    const browseBtn = document.getElementById("browse-file-btn");
    if (browseBtn && fileInput) {
      browseBtn.addEventListener("click", (e) => { e.stopPropagation(); fileInput.click(); });
    }
    if (dropzone && fileInput) {
      dropzone.addEventListener("click", () => fileInput.click());
      dropzone.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("dragover"); });
      dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
      dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("dragover");
        if (e.dataTransfer.files && e.dataTransfer.files[0]) handleResumeFile(e.dataTransfer.files[0]);
      });
      fileInput.addEventListener("change", (e) => {
        if (e.target.files && e.target.files[0]) handleResumeFile(e.target.files[0]);
      });
    }

    /* Answer draft keep-alive */
    const ansArea = document.getElementById("answer-textarea");
    if (ansArea) {
      ansArea.addEventListener("input", (e) => { state.practiceDraft = e.target.value; });
    }

    /* JD draft keep-alive */
    const jdArea = document.getElementById("jd-editor-textarea");
    if (jdArea) {
      jdArea.addEventListener("input", (e) => { state.jdEditDraft = e.target.value; });
    }

    /* Live search fields */
    const recSearch = document.getElementById("rec-search-input");
    if (recSearch) {
      recSearch.addEventListener("input", (e) => {
        state.recruiterSearch = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const next = document.getElementById("rec-search-input");
        if (next) { next.focus(); try { next.setSelectionRange(pos, pos); } catch (_) {} }
      });
    }
    const auditSearch = document.getElementById("audit-search-input");
    if (auditSearch) {
      auditSearch.addEventListener("input", (e) => {
        state.auditSearch = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const next = document.getElementById("audit-search-input");
        if (next) { next.focus(); try { next.setSelectionRange(pos, pos); } catch (_) {} }
      });
    }

    /* Range sliders & selects using change/input events */
    document.querySelectorAll('[data-action="change-job"]').forEach((el) => {
      el.addEventListener("change", async (e) => {
        state.activeJobId = e.target.value;
        state.jdEditDraft = null;
        if (backendReady) {
          if (state.sessionRole === "candidate") {
            try {
              const res = await API.getCandidateMatch(state.activeJobId);
              if (res.parsed && res.match) { serverData.parsed = res.parsed; serverData.match = res.match; }
            } catch (_) {}
          } else {
            try {
              await API.updateSettings({ activeJobId: state.activeJobId, logChange: false });
              await refreshServerQueue();
            } catch (_) {}
          }
        }
        saveState();
        render();
      });
    });

    document.querySelectorAll('[data-action="change-threshold"]').forEach((el) => {
      el.addEventListener("input", (e) => {
        state.threshold = Number(e.target.value);
        const valSpan = e.target.parentElement ? e.target.parentElement.querySelector(".slider-val, .mono") : null;
        if (valSpan) valSpan.textContent = state.threshold + "%";
      });
      el.addEventListener("change", (e) => {
        state.threshold = Number(e.target.value);
        if (backendReady && state.sessionRole === "recruiter") API.updateSettings({ threshold: state.threshold }).catch(() => {});
        saveState();
        render();
      });
    });

    document.querySelectorAll('[data-action="change-weight"]').forEach((el) => {
      el.addEventListener("input", (e) => {
        const key = e.target.getAttribute("data-weight-key");
        state.weights[key] = Number(e.target.value);
        const totalW = (state.weights.skills + state.weights.projects + state.weights.experience + state.weights.education) || 1;
        document.querySelectorAll('[data-action="change-weight"]').forEach((s) => {
          const k = s.getAttribute("data-weight-key");
          const out = s.parentElement ? s.parentElement.querySelector(".slider-val") : null;
          if (out) out.textContent = Math.round((state.weights[k] / totalW) * 100) + "%";
        });
      });
      el.addEventListener("change", async (e) => {
        const key = e.target.getAttribute("data-weight-key");
        state.weights[key] = Number(e.target.value);
        if (backendReady && state.sessionRole === "recruiter") {
          try { await API.updateSettings({ weights: state.weights, logChange: false }); await refreshServerQueue(); } catch (_) {}
        }
        saveState();
        render();
      });
    });

    document.querySelectorAll('[data-action="filter-rec-status"]').forEach((el) => {
      el.addEventListener("change", (e) => { state.recruiterFilterStatus = e.target.value; render(); });
    });

    document.querySelectorAll('[data-action="change-scoring-mode"]').forEach((el) => {
      el.addEventListener("change", async (e) => {
        state.scoringMode = e.target.value;
        if (backendReady && state.sessionRole === "recruiter") {
          try { await API.updateSettings({ scoringMode: state.scoringMode }); await hydrateFromBackend(); } catch (_) {}
        } else {
          addAuditLog(state.userName, "Recruiter", "Scoring Mode Changed", state.activeJobId, `Switched scoring comparison mode to ${state.scoringMode}.`);
        }
        render();
      });
    });

    document.querySelectorAll('[data-action="toggle-blind-mode"]').forEach((el) => {
      el.addEventListener("change", async (e) => {
        state.blindMode = e.target.checked;
        if (backendReady && state.sessionRole === "recruiter") {
          try { await API.updateSettings({ blindMode: state.blindMode }); await hydrateFromBackend(); } catch (err) { showToast(err.message, "rose"); }
        } else {
          addAuditLog(state.userName, "Recruiter", "Blind Mode Toggled", "Review Queue", `Blind identifier masking set to ${state.blindMode ? "ON" : "OFF"}.`);
        }
        showToast(`Blind Mode turned ${state.blindMode ? "ON (identities masked)" : "OFF (identities visible)"}`);
        render();
      });
    });

    document.querySelectorAll('[data-action="toggle-consent"]').forEach((el) => {
      el.addEventListener("change", (e) => {
        state.consentGiven = e.target.checked;
        if (backendReady && state.sessionRole === "candidate") API.updateConsent(state.consentGiven, state.retentionDays).catch(() => {});
        addAuditLog(state.userName, "Candidate", state.consentGiven ? "Consent Granted" : "Consent Withdrawn", "Candidate Profile", `Processing consent updated to ${state.consentGiven}.`);
        showToast(state.consentGiven ? "Consent granted." : "Consent withdrawn — uploads paused.", state.consentGiven ? "" : "amber");
        render();
      });
    });

    document.querySelectorAll('[data-action="change-retention"]').forEach((el) => {
      el.addEventListener("change", (e) => {
        state.retentionDays = Number(e.target.value);
        if (backendReady && state.sessionRole === "candidate") API.updateConsent(state.consentGiven, state.retentionDays).catch(() => {});
        saveState();
        showToast(`File retention policy set to ${state.retentionDays} days.`);
      });
    });
  }

  function makeQueueKey(jobId, mode) {
    return `${jobId}|${mode}|${state.weights.skills}-${state.weights.projects}-${state.weights.experience}-${state.weights.education}`;
  }

  async function refreshServerQueue() {
    if (!backendReady || state.sessionRole !== "recruiter") return;
    const res = await API.getRecruiterQueue(state.activeJobId, state.scoringMode);
    serverData.queue = res.queue || [];
    serverData.queueKey = makeQueueKey(state.activeJobId, state.scoringMode);
    state.candidates = serverData.queue.map((x) => x.candidate);
  }

  async function hydrateFromBackend() {
    if (!backendReady) return false;
    try {
      const data = await API.bootstrap();
      state.sessionRole = data.user.role;
      state.userName = data.user.display_name;
      state.consentGiven = Boolean(data.user.consent_given);
      state.retentionDays = Number(data.user.retention_days || 30);
      state.jobs = data.jobs;
      state.activeJobId = data.activeJobId;
      state.weights = data.weights;
      state.threshold = data.threshold;
      state.scoringMode = data.scoringMode;
      state.blindMode = Boolean(data.blindMode);

      if (data.candidate) {
        state.candidateFileName = data.candidate.fileName || "No file uploaded";
        state.candidateRawText = data.candidate.rawText || "";
        state.candidateAppeals = data.candidate.appeals || [];
        state.practiceHistory = data.candidate.practiceHistory || {};
        serverData.parsed = data.candidate.parsed || null;
        serverData.match = data.candidate.match || null;
      }
      if (data.recruiter) {
        serverData.queue = data.recruiter.queue || [];
        serverData.queueKey = makeQueueKey(state.activeJobId, state.scoringMode);
        state.candidates = data.recruiter.candidates || [];
        state.auditLogs = data.recruiter.auditLogs || [];
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  async function handleResumeFile(file) {
    if (!state.consentGiven) {
      showToast("Please grant informed consent before uploading a resume.", "rose");
      return;
    }
    if (backendReady) {
      try {
        showToast(`Extracting ${file.name} on backend...`);
        const res = await API.uploadResume(file);
        state.candidateFileName = res.fileName;
        state.candidateRawText = res.rawText;
        serverData.parsed = res.parsed || null;
        serverData.match = res.match || null;
        state.candidateFileTypeNote = `Extracted live on Flask server via ${res.extractor}. Stored with UUID filename & retention policy (${state.retentionDays} days).`;
        showToast(`Parsed & masked via ${res.extractor}!`);
        render();
      } catch (err) {
        showToast(err.message || "Upload failed.", "rose");
      }
      return;
    }
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    state.candidateFileName = file.name;

    if (ext === "txt") {
      const reader = new FileReader();
      reader.onload = () => {
        state.candidateRawText = String(reader.result || "");
        state.candidateFileTypeNote = "";
        addAuditLog(state.userName, "Candidate", "Resume Parsed & Masked", file.name, "Plain-text resume parsed locally; direct identifiers masked.");
        showToast(`Parsed & masked ${file.name}`);
        render();
      };
      reader.readAsText(file);
    } else {
      state.candidateRawText = SAMPLE_RESUMES[1].text;
      state.candidateFileTypeNote = `Selected "${file.name}" (${ext.toUpperCase()}). Real PDF/DOCX binary extraction runs via Python PyMuPDF / python-docx when started with run.bat / python app.py. Showing a clearly labeled synthetic parsed preview here.`;
      addAuditLog(state.userName, "Candidate", "Resume Uploaded (Proto)", file.name, `Binary ${ext.toUpperCase()} queued for PyMuPDF/python-docx backend; loaded synthetic preview.`);
      showToast(`Loaded preview for ${file.name} (offline mode)`, "amber");
      render();
    }
  }

  /* ==========================================================================
     Global Event Delegation
     ========================================================================== */
  document.addEventListener("click", (e) => {
    const target = e.target.closest("[data-action]");
    if (!target) return;

    const action = target.getAttribute("data-action");
    if (target.tagName === "A") e.preventDefault();

    switch (action) {
      case "select-auth-role":
        state.authRole = target.getAttribute("data-role");
        render();
        break;

      case "set-auth-mode":
        state.authMode = target.getAttribute("data-mode");
        render();
        break;

      case "fill-demo-creds": {
        const r = target.getAttribute("data-role");
        state.authRole = r;
        state.authEmail = r === "recruiter" ? "recruiter@fairscreen.demo" : "candidate@fairscreen.demo";
        state.authPassword = r === "recruiter" ? "FairAdmin@2026" : "FairDemo@2026";
        render();
        showToast(`Filled ${r} demo credentials — click Sign In!`);
        break;
      }

      case "submit-backend-auth":
        (async () => {
          if (!state.authConsent) { showToast("Consent confirmation is required.", "amber"); return; }
          try {
            if (state.authMode === "register") {
              await API.register(state.authName || "Candidate User", state.authEmail, state.authPassword, true);
              showToast("Account created in SQLite with hashed password!");
            } else {
              await API.login(state.authEmail, state.authPassword, true);
              showToast("Signed in via Flask backend!");
            }
            const ok = await hydrateFromBackend();
            if (ok) {
              state.activeTab = state.sessionRole === "candidate" ? "cand-overview" : "rec-overview";
              state.screen = "app";
              render();
            }
          } catch (err) {
            showToast(err.message || "Authentication failed.", "rose");
          }
        })();
        break;

      case "enter-workspace":
        if (!state.authConsent) {
          showToast("Consent confirmation is required to continue.", "amber");
          return;
        }
        state.sessionRole = state.authRole;
        state.consentGiven = true;
        state.userName = (state.authName || "").trim() || (state.authRole === "candidate" ? "Demo Student" : "HR Reviewer");
        state.activeTab = state.authRole === "candidate" ? "cand-overview" : "rec-overview";
        state.screen = "app";
        addAuditLog(state.userName, state.authRole === "candidate" ? "Candidate" : "Recruiter", "Consent & Role Login", state.activeTab, "Entered role-based workspace after confirming informed consent notice.");
        saveState();
        render();
        break;

      case "open-public-about":
        state.screen = "public_about";
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
        break;

      case "back-to-auth":
        state.screen = "auth";
        render();
        break;

      case "nav":
        state.activeTab = target.getAttribute("data-tab");
        state.sidebarOpen = false;
        state.jdEditDraft = null;
        saveState();
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
        break;

      case "toggle-sidebar":
        state.sidebarOpen = !state.sidebarOpen;
        render();
        break;

      case "close-sidebar":
        state.sidebarOpen = false;
        render();
        break;

      case "quick-switch-role":
        if (backendReady) {
          API.logout().then(() => {
            const nextRole = state.sessionRole === "candidate" ? "recruiter" : "candidate";
            state.authRole = nextRole;
            state.authEmail = nextRole === "recruiter" ? "recruiter@fairscreen.demo" : "candidate@fairscreen.demo";
            state.authPassword = nextRole === "recruiter" ? "FairAdmin@2026" : "FairDemo@2026";
            state.screen = "auth";
            state.inspectedCandidateId = null;
            showToast(`Pre-filled ${nextRole} demo login — click Sign In.`);
            render();
          });
          break;
        }
        state.sessionRole = state.sessionRole === "candidate" ? "recruiter" : "candidate";
        state.userName = state.sessionRole === "candidate" ? "Demo Student" : "HR Reviewer";
        state.activeTab = state.sessionRole === "candidate" ? "cand-overview" : "rec-overview";
        state.inspectedCandidateId = null;
        saveState();
        showToast(`Switched to ${state.sessionRole === "candidate" ? "Candidate Portal" : "Recruiter Dashboard"}`);
        render();
        break;

      case "logout":
        if (backendReady) API.logout();
        state.screen = "auth";
        state.inspectedCandidateId = null;
        saveState();
        render();
        break;

      case "set-upload-mode":
        state.uploadMode = target.getAttribute("data-mode");
        render();
        break;

      case "set-mask-view":
        state.maskViewMode = target.getAttribute("data-view");
        render();
        break;

      case "load-sample": {
        if (!state.consentGiven) {
          showToast("Re-grant consent first to process a resume.", "rose");
          return;
        }
        const s = SAMPLE_RESUMES.find((x) => x.id === target.getAttribute("data-sample-id"));
        if (!s) return;
        state.candidateFileName = s.fileName;
        state.candidateRawText = s.text;
        state.candidateFileTypeNote = "";
        if (backendReady) {
          API.saveResumeText(s.fileName, s.text).then((res) => {
            serverData.parsed = res.parsed || null;
            serverData.match = res.match || null;
            showToast(`Parsed & saved ${s.fileName} on Flask backend!`);
            render();
          }).catch((err) => showToast(err.message, "rose"));
          break;
        }
        addAuditLog(state.userName, "Candidate", "Sample Resume Parsed", s.fileName, "Parsed synthetic sample and masked direct personal identifiers.");
        showToast(`Loaded & masked ${s.fileName}`);
        render();
        break;
      }

      case "parse-pasted-resume": {
        const box = document.getElementById("paste-resume-textarea");
        if (!state.consentGiven) { showToast("Please grant consent first.", "rose"); return; }
        if (!box || box.value.trim().length < 25) { showToast("Paste at least a short resume (25+ chars).", "amber"); return; }
        state.candidateRawText = box.value;
        state.candidateFileName = "pasted_resume_text.txt";
        state.candidateFileTypeNote = "";
        if (backendReady) {
          API.saveResumeText(state.candidateFileName, state.candidateRawText).then((res) => {
            serverData.parsed = res.parsed || null;
            serverData.match = res.match || null;
            showToast("Resume parsed & saved on Flask backend!");
            render();
          }).catch((err) => showToast(err.message, "rose"));
          break;
        }
        addAuditLog(state.userName, "Candidate", "Resume Parsed & Masked", state.candidateFileName, "Pasted resume parsed; identifiers masked.");
        showToast("Resume parsed & identifiers masked!");
        render();
        break;
      }

      case "regrant-consent":
        state.consentGiven = true;
        if (backendReady) API.updateConsent(true, state.retentionDays).catch(() => {});
        addAuditLog(state.userName, "Candidate", "Consent Granted", "Candidate Profile", "Re-granted informed processing consent.");
        showToast("Consent restored.");
        render();
        break;

      case "delete-resume-data":
        state.candidateRawText = "";
        state.candidateFileName = "None";
        state.candidateFileTypeNote = "";
        serverData.parsed = null;
        serverData.match = null;
        if (backendReady) API.deleteResume().catch(() => {});
        addAuditLog(state.userName, "Candidate", "Resume Data Deleted", "Candidate Storage", "Candidate manually exercised retention/deletion right.");
        showToast("Stored resume deleted.", "amber");
        render();
        break;

      case "open-appeal-modal": {
        const sec = target.getAttribute("data-section") || "Skills";
        openModal({
          title: "Submit Extraction Correction / Appeal",
          bodyHtml: `
            <p class="text-sm text-muted mb-3">If automated parsing missed a skill, project, or transferable competency, request human review below. This appeal is recorded in the audit log and surfaced to recruiters.</p>
            <div class="form-group">
              <label class="form-label" for="apl-section">Resume Section</label>
              <select id="apl-section" class="form-select">
                ${["Skills", "Education", "Projects", "Experience", "General"].map((s) => `<option value="${s}" ${s === sec ? "selected" : ""}>${s}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="apl-msg">What should a human reviewer verify?</label>
              <textarea id="apl-msg" class="form-textarea" placeholder="e.g., My resume says 'RESTful web services' which demonstrates REST API experience..."></textarea>
            </div>
          `,
          footHtml: `
            <button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button>
            <button type="button" class="btn btn-primary" data-action="submit-appeal">Submit Appeal</button>
          `
        });
        break;
      }

      case "submit-appeal": {
        const sec = (document.getElementById("apl-section") || {}).value || "Skills";
        const msg = ((document.getElementById("apl-msg") || {}).value || "").trim();
        if (msg.length < 8) { showToast("Please describe the correction clearly.", "amber"); return; }
        if (backendReady) {
          API.submitAppeal(sec, msg).then((created) => {
            state.candidateAppeals.unshift(created);
            closeModal();
            showToast(`Appeal ${created.id} saved to SQLite for human review.`);
            render();
          }).catch((err) => showToast(err.message, "rose"));
          break;
        }
        const apl = { id: "APL-" + (400 + state.candidateAppeals.length + 1), section: sec, message: msg, status: "Open", submittedAt: new Date().toISOString() };
        state.candidateAppeals.unshift(apl);
        const demoCand = state.candidates.find((c) => c.id === "CAND-1042");
        if (demoCand) demoCand.appeals.unshift(Object.assign({}, apl));
        addAuditLog(state.userName, "Candidate", "Appeal Submitted", apl.id + " · " + sec, msg);
        closeModal();
        showToast(`Appeal ${apl.id} submitted for human review.`);
        render();
        break;
      }

      case "filter-questions":
        state.qFilterCategory = target.getAttribute("data-cat");
        state.practiceDraft = "";
        render();
        break;

      case "select-question":
        state.selectedQuestionId = target.getAttribute("data-qid");
        state.practiceDraft = "";
        render();
        break;

      case "insert-sample-answer": {
        const q = QUESTION_BANK.find((x) => x.id === state.selectedQuestionId) || QUESTION_BANK[0];
        state.practiceDraft = `In my academic project (Situation), I needed to solve a core challenge related to ${q.skills[0]} (Task). I designed and implemented a clean solution using ${q.keyPoints.slice(0, 4).join(", ")} and verified edge cases with testing (Action). As a result, reliability improved measurably and my team passed peer code review with fewer bugs (Result).`;
        render();
        break;
      }

      case "evaluate-answer": {
        const q = QUESTION_BANK.find((x) => x.id === state.selectedQuestionId) || QUESTION_BANK[0];
        const area = document.getElementById("answer-textarea");
        const ans = area ? area.value : state.practiceDraft;
        if (!ans || ans.trim().length < 10) {
          showToast("Type a short answer first to receive rubric feedback.", "amber");
          return;
        }
        if (backendReady) {
          API.evaluateAnswer(q.id, ans).then((resp) => {
            state.practiceHistory[q.id] = { answer: ans, result: resp.result, savedAt: resp.savedAt };
            state.practiceDraft = ans;
            showToast(`Rubric checked & saved: ${resp.result.overall}% readiness score`);
            render();
          }).catch((err) => showToast(err.message, "rose"));
          break;
        }
        const res = NLP.evaluatePracticeAnswer(q, ans);
        state.practiceHistory[q.id] = { answer: ans, result: res, savedAt: new Date().toISOString() };
        state.practiceDraft = ans;
        saveState();
        showToast(`Rubric checked: ${res.overall}% readiness score`);
        render();
        break;
      }

      case "export-candidate-report": {
        const { parsed, match } = getCandidateParsedAndMatch();
        if (!parsed || !match) return;
        const report = {
          generatedAt: new Date().toISOString(),
          modelVersion: PROJECT_INFO.modelVersion,
          role: getActiveJob().title,
          weightedScore: match.weightedScore,
          keywordScore: match.keywordScore,
          semanticScore: match.semanticScore,
          identifiersMasked: parsed.mask.findings.length,
          missingRequiredSkills: match.missingRequired,
          disclaimer: "Decision-support prototype output. No protected traits used. Final decisions remain with human recruiters."
        };
        triggerDownload("fairscreen_candidate_report.json", JSON.stringify(report, null, 2), "application/json");
        showToast("Candidate report JSON exported.");
        break;
      }

      case "print-report":
        window.print();
        break;

      case "check-jd-draft":
        render();
        showToast("Biased language check updated.");
        break;

      case "apply-neutral-jd": {
        const job = getActiveJob();
        const cur = state.jdEditDraft !== null ? state.jdEditDraft : job.description;
        state.jdEditDraft = NLP.applyNeutralSuggestions(cur);
        showToast("Neutral wording suggestions applied to draft — click Save to commit.");
        render();
        break;
      }

      case "save-jd-draft": {
        const job = getActiveJob();
        const area = document.getElementById("jd-editor-textarea");
        const nextText = area ? area.value : (state.jdEditDraft !== null ? state.jdEditDraft : job.description);
        if (backendReady) {
          API.updateJob(job.id, nextText).then(async (resp) => {
            state.jdEditDraft = null;
            await hydrateFromBackend();
            showToast(`Saved ${job.title} JD to SQLite (Neutrality: ${resp.analysis.neutralityScore}%)`);
            render();
          }).catch((err) => showToast(err.message, "rose"));
          break;
        }
        job.description = nextText;
        state.jdEditDraft = null;
        const res = NLP.analyzeJobDescription(nextText, job.title);
        addAuditLog(state.userName, "Recruiter", "JD Updated", job.id, `Updated JD wording; neutrality score now ${res.neutralityScore}%. Candidates rescored.`);
        saveState();
        showToast(`Saved ${job.title} JD (Neutrality: ${res.neutralityScore}%)`);
        render();
        break;
      }

      case "open-new-jd-modal":
        openModal({
          title: "Create Custom Job Description",
          wide: true,
          bodyHtml: `
            <div class="grid-2">
              <div class="form-group">
                <label class="form-label" for="new-jd-title">Job Title</label>
                <input id="new-jd-title" class="form-input" placeholder="e.g., QA Automation Intern" />
              </div>
              <div class="form-group">
                <label class="form-label" for="new-jd-loc">Location / Track</label>
                <input id="new-jd-loc" class="form-input" placeholder="e.g., Nagpur / Hybrid" value="Nagpur / Hybrid" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="new-jd-req">Required Skills (comma-separated)</label>
              <input id="new-jd-req" class="form-input" placeholder="Python, SQL, Unit Testing, Git" />
            </div>
            <div class="form-group">
              <label class="form-label" for="new-jd-pref">Preferred Skills (comma-separated)</label>
              <input id="new-jd-pref" class="form-input" placeholder="Docker, Agile, REST API" />
            </div>
            <div class="form-group">
              <label class="form-label" for="new-jd-desc">Job Description Text</label>
              <textarea id="new-jd-desc" class="form-textarea" placeholder="Paste job description to analyze biased wording and score candidates..."></textarea>
            </div>
          `,
          footHtml: `
            <button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button>
            <button type="button" class="btn btn-primary" data-action="create-new-jd">Add JD &amp; Analyze</button>
          `
        });
        break;

      case "create-new-jd": {
        const title = ((document.getElementById("new-jd-title") || {}).value || "").trim();
        const loc = ((document.getElementById("new-jd-loc") || {}).value || "").trim() || "Campus";
        const reqStr = ((document.getElementById("new-jd-req") || {}).value || "").trim();
        const prefStr = ((document.getElementById("new-jd-pref") || {}).value || "").trim();
        const desc = ((document.getElementById("new-jd-desc") || {}).value || "").trim();
        if (!title || !reqStr || !desc) {
          showToast("Title, required skills, and description are needed.", "amber");
          return;
        }
        if (backendReady) {
          API.createJob({ title, location: loc, requiredSkills: reqStr, preferredSkills: prefStr, description: desc })
            .then(async () => {
              state.jdEditDraft = null;
              await hydrateFromBackend();
              closeModal();
              showToast(`Saved custom JD "${title}" to SQLite.`);
              render();
            }).catch((err) => showToast(err.message, "rose"));
          break;
        }
        const newJob = {
          id: "jd-" + Date.now(),
          title,
          department: "Custom Role",
          location: loc,
          experienceLevel: "Entry-level / Custom",
          educationReq: "Relevant degree / equivalent skills",
          requiredSkills: reqStr.split(",").map((s) => s.trim()).filter(Boolean),
          preferredSkills: prefStr ? prefStr.split(",").map((s) => s.trim()).filter(Boolean) : [],
          description: desc
        };
        state.jobs.push(newJob);
        state.activeJobId = newJob.id;
        state.jdEditDraft = null;
        addAuditLog(state.userName, "Recruiter", "JD Created", newJob.id, `Added custom role "${title}" with ${newJob.requiredSkills.length} required skills.`);
        closeModal();
        showToast(`Created role: ${title}`);
        render();
        break;
      }

      case "reset-weights":
        state.weights = { skills: 45, projects: 25, experience: 15, education: 15 };
        if (backendReady) API.updateSettings({ weights: state.weights }).catch(() => {});
        saveState();
        showToast("Scoring weights reset to defaults.");
        render();
        break;

      case "commit-weights-log": {
        const total = state.weights.skills + state.weights.projects + state.weights.experience + state.weights.education || 1;
        const summary = `Skills ${Math.round(state.weights.skills / total * 100)}%, Projects ${Math.round(state.weights.projects / total * 100)}%, Experience ${Math.round(state.weights.experience / total * 100)}%, Education ${Math.round(state.weights.education / total * 100)}%`;
        if (backendReady) {
          API.updateSettings({ weights: state.weights, logChange: true }).then(() => hydrateFromBackend()).then(() => {
            showToast("Scoring criteria weights logged to SQLite.");
            render();
          }).catch((err) => showToast(err.message, "rose"));
          break;
        }
        addAuditLog(state.userName, "Recruiter", "Criteria Weights Logged", state.activeJobId, summary);
        showToast("Scoring criteria weights logged to Audit Trail.");
        break;
      }

      case "set-scoring-mode":
        state.scoringMode = target.getAttribute("data-mode");
        if (backendReady) {
          API.updateSettings({ scoringMode: state.scoringMode }).then(() => hydrateFromBackend()).then(() => render()).catch(() => render());
          break;
        }
        addAuditLog(state.userName, "Recruiter", "Scoring Mode Changed", state.activeJobId, `Fairness view switched to ${state.scoringMode}.`);
        render();
        break;

      case "open-backend-modal": {
        const info = API.getBackendInfo();
        const curBase = API.getBaseUrl() || (backendReady ? window.location.origin : "http://127.0.0.1:5000");
        openModal({
          title: backendReady ? "Live Backend Connection Active" : "Connect Frontend to Flask Backend",
          bodyHtml: `
            ${backendReady ? `
              <div class="banner banner-teal mb-3">
                <div class="banner-lead"><span>${ICONS.check}</span><div><strong>Connected to Flask API!</strong><br/>Endpoint: <code class="mono">${esc(curBase)}</code> · Version: <code class="mono">${esc(info.modelVersion)}</code></div></div>
              </div>
              <div class="parsed-item"><strong>Active Stack</strong><span>${esc((info.stack || []).join(" · "))}</span></div>
              <div class="parsed-item"><strong>Document Extractors</strong><span>PDF: ${esc(info.extractors?.pdf || "PyMuPDF")} · DOCX: ${esc(info.extractors?.docx || "python-docx")} · TXT: UTF-8</span></div>
            ` : `
              <div class="banner banner-amber mb-3">
                <div class="banner-lead"><span>${ICONS.info}</span><div>Currently running in <strong>Offline Demo Mode</strong> (no Flask server detected). Start <code>run.bat</code> (or <code>python app.py</code>) and open <code>http://127.0.0.1:5000</code>, or enter your running backend URL below.</div></div>
              </div>
            `}
            <div class="form-group mt-3" style="margin-bottom:0;">
              <label class="form-label" for="backend-url-input">Flask Backend URL</label>
              <input id="backend-url-input" class="form-input mono" type="url" placeholder="http://127.0.0.1:5000" value="${esc(API.getBaseUrl() || "http://127.0.0.1:5000")}" />
            </div>
          `,
          footHtml: `
            ${API.getBaseUrl() ? `<button type="button" class="btn btn-ghost" data-action="disconnect-backend">Clear URL</button>` : ""}
            <button type="button" class="btn btn-secondary" data-action="close-modal">Close</button>
            <button type="button" class="btn btn-accent" data-action="connect-backend-url">Test &amp; Connect</button>
          `
        });
        break;
      }

      case "connect-backend-url": {
        const urlInput = ((document.getElementById("backend-url-input") || {}).value || "").trim().replace(/\/+$/, "");
        if (!urlInput) { showToast("Enter a backend URL like http://127.0.0.1:5000", "amber"); return; }
        API.probeBase(urlInput, 3000).then(async (info) => {
          if (!info) {
            showToast("Could not reach /api/health at " + urlInput + ". Make sure python app.py is running!", "rose");
            return;
          }
          API.setBaseUrl(urlInput);
          const fresh = await API.detectBackend();
          backendReady = Boolean(fresh);
          serverData = { parsed: null, match: null, queue: null, queueKey: "" };
          closeModal();
          showToast("Connected to Flask backend at " + urlInput + "!");
          state.screen = "auth";
          render();
        });
        break;
      }

      case "disconnect-backend":
        API.setBaseUrl("");
        backendReady = false;
        serverData = { parsed: null, match: null, queue: null, queueKey: "" };
        closeModal();
        showToast("Switched back to Offline Demo mode.", "amber");
        render();
        break;

      case "run-ml-benchmark":
        if (!backendReady) return;
        mlBenchmarkLoading = true;
        render();
        API.getMlBenchmark().then((res) => {
          mlBenchmark = res;
          mlBenchmarkLoading = false;
          showToast(`ML benchmark finished (${res.topModel})`);
          render();
        }).catch((err) => {
          mlBenchmarkLoading = false;
          showToast(err.message, "rose");
          render();
        });
        break;

      case "inspect-candidate":
        state.inspectedCandidateId = target.getAttribute("data-cid");
        renderInspector();
        break;

      case "close-inspector":
        state.inspectedCandidateId = null;
        renderInspector();
        break;

      case "request-reveal-identity": {
        const cid = target.getAttribute("data-cid");
        openModal({
          title: "Confirm Identity Reveal (Logged Access)",
          bodyHtml: `
            <p class="text-sm">You are requesting to reveal personal identifiers for <strong class="mono">${esc(cid)}</strong>.</p>
            <div class="banner banner-amber mt-3">
              <div class="banner-lead"><span>${ICONS.lock}</span><span>Under blind-review governance, identity should only be revealed at an appropriate interview stage. This access will be recorded with timestamp in the Audit Log.</span></div>
            </div>
          `,
          footHtml: `
            <button type="button" class="btn btn-secondary" data-action="close-modal">Keep Masked</button>
            <button type="button" class="btn btn-amber" data-action="confirm-reveal-identity" data-cid="${esc(cid)}">Reveal &amp; Log Access</button>
          `
        });
        break;
      }

      case "confirm-reveal-identity": {
        const cid = target.getAttribute("data-cid");
        if (backendReady) {
          API.revealIdentity(cid).then(async () => {
            await hydrateFromBackend();
            closeModal();
            showToast(`Identity unmasked for ${cid} (logged in SQLite).`, "amber");
            render();
          }).catch((err) => showToast(err.message, "rose"));
          break;
        }
        const cand = state.candidates.find((c) => c.id === cid);
        if (cand) {
          cand.identityRevealed = true;
          addAuditLog(state.userName, "Recruiter", "Identity Revealed", cid, "Reviewer explicitly unmasked candidate identity during review stage.");
        }
        closeModal();
        showToast(`Identity unmasked for ${cid} (logged).`, "amber");
        render();
        break;
      }

      case "resolve-appeal": {
        const cid = target.getAttribute("data-cid");
        const aid = target.getAttribute("data-aid");
        if (backendReady) {
          API.resolveAppeal(aid, "Human reviewer verified semantic equivalence appeal.").then(async () => {
            await hydrateFromBackend();
            showToast(`Appeal ${aid} marked Resolved.`);
            render();
          }).catch((err) => showToast(err.message, "rose"));
          break;
        }
        const cand = state.candidates.find((c) => c.id === cid);
        if (cand) {
          const apl = cand.appeals.find((a) => a.id === aid);
          if (apl) apl.status = "Resolved";
          const mir = state.candidateAppeals.find((a) => a.id === aid);
          if (mir) mir.status = "Resolved";
          addAuditLog(state.userName, "Recruiter", "Appeal Resolved", `${cid} · ${aid}`, "Human reviewer verified semantic equivalence appeal.");
          showToast(`Appeal ${aid} marked Resolved.`);
          render();
        }
        break;
      }

      case "save-human-decision": {
        const cid = target.getAttribute("data-cid");
        const dec = target.getAttribute("data-decision");
        const note = ((document.getElementById("override-note-input") || {}).value || "").trim();
        if (backendReady) {
          API.saveDecision(cid, dec, note).then(async (resp) => {
            await hydrateFromBackend();
            showToast(`${cid} updated to ${dec}${resp.isOverride ? " (Override Logged)" : ""}`);
            render();
          }).catch((err) => showToast(err.message, "amber"));
          break;
        }
        const cand = state.candidates.find((c) => c.id === cid);
        if (!cand) return;

        const match = NLP.evaluateMatch(NLP.parseResume(cand.rawText), getActiveJob(), state.weights, state.scoringMode);
        const isOverride =
          (match.activeScore >= state.threshold && dec === "Rejected") ||
          (match.activeScore < state.threshold && dec === "Shortlisted");

        if (isOverride && note.length < 5) {
          showToast("Please add a short justification note when overriding the AI cutoff suggestion.", "amber");
          return;
        }

        cand.humanDecision = dec;
        cand.overrideNote = note;
        cand.reviewedAt = new Date().toISOString();
        addAuditLog(
          state.userName,
          "Recruiter",
          isOverride ? "Human Override Recorded" : "Human Decision Recorded",
          cid,
          `Set status to ${dec} (Score: ${match.activeScore}%, Cutoff: ${state.threshold}%). ${note ? "Note: " + note : ""}`
        );
        showToast(`${cid} updated to ${dec}${isOverride ? " (Override Logged)" : ""}`);
        render();
        break;
      }

      case "record-fairness-signoff": {
        if (backendReady) {
          API.fairnessSignoff().then(() => hydrateFromBackend()).then(() => {
            showToast("Fairness audit snapshot saved to SQLite.");
            render();
          }).catch((err) => showToast(err.message, "rose"));
          break;
        }
        const audit = NLP.computeFairnessAudit(getScoredCandidates(), state.threshold, state.scoringMode);
        addAuditLog(
          state.userName,
          "Recruiter",
          "Fairness Audit Logged",
          state.activeJobId,
          `Mode=${state.scoringMode}, Cutoff=${state.threshold}%, DPD=${audit.dpd.toFixed(2)}, DIR=${audit.dir.toFixed(2)}, EOD=${audit.eod.toFixed(2)}, Alerts=${audit.alerts.length}.`
        );
        showToast("Fairness audit snapshot saved to Audit Log.");
        break;
      }

      case "export-audit-csv": {
        if (backendReady) {
          API.exportAuditCsvText().then((csvText) => {
            triggerDownload("fairscreen_audit_log.csv", csvText, "text/csv");
            showToast("Audit log CSV downloaded from SQLite.");
          }).catch((err) => showToast(err.message, "rose"));
          break;
        }
        const header = "LogID,Timestamp,Actor,Role,Action,Target,Details\n";
        const rows = state.auditLogs
          .map((l) => [l.id, l.timestamp, l.actor, l.role, l.action, l.target, l.details]
            .map((cell) => `"${String(cell || "").replace(/"/g, '""')}"`).join(","))
          .join("\n");
        triggerDownload("fairscreen_audit_log.csv", header + rows, "text/csv");
        showToast("Audit log CSV downloaded.");
        break;
      }

      case "export-audit-json": {
        if (backendReady) {
          API.exportAuditJsonObj().then((payload) => {
            triggerDownload("fairscreen_governance_report.json", JSON.stringify(payload, null, 2), "application/json");
            showToast("Governance report JSON exported from SQLite.");
          }).catch((err) => showToast(err.message, "rose"));
          break;
        }
        const payload = {
          project: PROJECT_INFO.title,
          modelVersion: PROJECT_INFO.modelVersion,
          exportedAt: new Date().toISOString(),
          activeJob: getActiveJob().title,
          scoringMode: state.scoringMode,
          cutoffThreshold: state.threshold,
          weights: state.weights,
          fairnessSnapshot: NLP.computeFairnessAudit(getScoredCandidates(), state.threshold, state.scoringMode),
          auditLogs: state.auditLogs
        };
        triggerDownload("fairscreen_governance_report.json", JSON.stringify(payload, null, 2), "application/json");
        showToast("Governance report JSON exported.");
        break;
      }

      case "reset-demo-data":
        openModal({
          title: "Reset Demo Dataset?",
          bodyHtml: `<p class="text-sm">This clears saved appeals, practice answers, custom JDs, overrides, and audit logs in your browser and restores the original synthetic demo state.</p>`,
          footHtml: `
            <button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button>
            <button type="button" class="btn btn-danger" data-action="confirm-reset-demo">Reset Everything</button>
          `
        });
        break;

      case "confirm-reset-demo":
        if (backendReady) {
          API.resetDemo().then(async () => {
            mlBenchmark = null;
            await API.login("recruiter@fairscreen.demo", "FairAdmin@2026", true);
            await hydrateFromBackend();
            state.screen = "app";
            state.activeTab = "rec-audit";
            closeModal();
            showToast("SQLite database reset to initial synthetic seed.");
            render();
          }).catch((err) => showToast(err.message, "rose"));
          break;
        }
        try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
        state = defaultState();
        state.screen = "app";
        state.sessionRole = "recruiter";
        state.activeTab = "rec-audit";
        closeModal();
        showToast("Demo data restored to initial state.");
        render();
        break;

      case "show-privacy-modal":
        openModal({
          title: "Ethical, Privacy & Informed Consent Notice",
          wide: true,
          bodyHtml: `
            <div class="banner banner-teal mb-3">
              <div class="banner-lead"><span>${ICONS.shield}</span><span><strong>Prototype Decision-Support Disclaimer:</strong> FairScreen does NOT automate hiring or guarantee unbiased outcomes. Final decisions remain with human recruiters.</span></div>
            </div>
            <ul style="margin:0;padding-left:18px;font-size:13.5px;color:var(--text-secondary);">
              ${PROJECT_INFO.ethics.map((x) => `<li style="margin-bottom:7px;">${esc(x)}</li>`).join("")}
            </ul>
            <p class="text-xs text-muted mt-3">In this standalone frontend demo, all processing executes locally inside your browser using synthetic/user-entered text. No files are transmitted to an external server.</p>
          `,
          footHtml: `<button type="button" class="btn btn-primary" data-action="close-modal">Understood</button>`
        });
        break;

      case "close-modal":
        closeModal();
        break;
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (activeModal) closeModal();
      else if (state.inspectedCandidateId) {
        state.inspectedCandidateId = null;
        renderInspector();
      }
    }
  });

  /* Initial boot — auto-detect Flask backend, else stay cleanly in Offline Demo Mode */
  render();
  (async () => {
    const info = await API.detectBackend();
    backendReady = Boolean(info);
    if (backendReady) {
      const ok = await hydrateFromBackend();
      if (ok) {
        state.activeTab = state.sessionRole === "candidate" ? "cand-overview" : "rec-overview";
        state.screen = "app";
      } else {
        state.screen = "auth";
      }
      render();
    }
  })();
})();
