/* ==========================================================================
   FairScreen — REST API Client (Same-Origin + Localhost Live Server + Custom URL)
   - On http://127.0.0.1:5000 (served by Flask): uses same-origin "" automatically
   - On VS Code Live Server (e.g. :5500) or localhost: probes http://127.0.0.1:5000
   - Custom deployed URL (e.g. Render/Railway) can be configured via Connect modal
   - On file:// or GitHub Pages without a custom URL: cleanly stays Offline Demo
   ========================================================================== */
(function (global) {
  "use strict";

  const TOKEN_KEY = "fairscreen_api_token_v1";
  const BASE_KEY = "fairscreen_api_base_v1";
  let backendInfo = null;
  let apiBase = "";

  function getToken() {
    try { return sessionStorage.getItem(TOKEN_KEY) || ""; } catch (_) { return ""; }
  }

  function setToken(tok) {
    try {
      if (tok) sessionStorage.setItem(TOKEN_KEY, tok);
      else sessionStorage.removeItem(TOKEN_KEY);
    } catch (_) {}
  }

  function getSavedBase() {
    try { return (localStorage.getItem(BASE_KEY) || "").trim().replace(/\/+$/, ""); } catch (_) { return ""; }
  }

  function setBaseUrl(url) {
    const clean = String(url || "").trim().replace(/\/+$/, "");
    apiBase = clean;
    try {
      if (clean) localStorage.setItem(BASE_KEY, clean);
      else localStorage.removeItem(BASE_KEY);
    } catch (_) {}
  }

  function getBaseUrl() {
    return apiBase;
  }

  function buildUrl(path) {
    return (apiBase || "") + path;
  }

  async function request(path, options) {
    const opts = Object.assign({ credentials: apiBase ? "omit" : "same-origin" }, options || {});
    opts.headers = Object.assign({}, opts.headers || {});
    const tok = getToken();
    if (tok) opts.headers["Authorization"] = "Bearer " + tok;
    if (opts.body && !(opts.body instanceof FormData) && typeof opts.body !== "string") {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(opts.body);
    }
    const resp = await fetch(buildUrl(path), opts);
    const contentType = resp.headers.get("content-type") || "";
    const data = contentType.includes("application/json") ? await resp.json() : await resp.text();
    if (!resp.ok) {
      const msg = (data && data.error) ? data.error : `Request failed (${resp.status})`;
      const err = new Error(msg);
      err.status = resp.status;
      throw err;
    }
    return data;
  }

  async function probeBase(baseUrl, timeoutMs) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs || 1500);
      const resp = await fetch((baseUrl || "") + "/api/health", { signal: controller.signal });
      clearTimeout(timer);
      if (resp.ok) {
        const json = await resp.json();
        if (json && json.mode === "flask-backend") {
          return json;
        }
      }
    } catch (_) {}
    return null;
  }

  async function detectBackend() {
    const saved = getSavedBase();
    const candidates = [];

    if (saved) candidates.push(saved);

    if (global.location.protocol !== "file:" && !global.location.hostname.endsWith("github.io")) {
      candidates.push(""); // same-origin first (Flask serving frontend)
    }

    const isLocalHost = global.location.hostname === "127.0.0.1" || global.location.hostname === "localhost";
    if (isLocalHost && global.location.port !== "5000") {
      candidates.push("http://127.0.0.1:5000"); // VS Code Live Server / alt local port
    }

    for (const cand of candidates) {
      const info = await probeBase(cand, 1600);
      if (info) {
        apiBase = cand;
        backendInfo = info;
        return info;
      }
    }
    backendInfo = null;
    return null;
  }

  function isConnected() {
    return Boolean(backendInfo);
  }

  function getBackendInfo() {
    return backendInfo;
  }

  async function login(email, password, consent) {
    const res = await request("/api/auth/login", { method: "POST", body: { email, password, consent } });
    if (res.token) setToken(res.token);
    return res;
  }

  async function register(displayName, email, password, consent) {
    const res = await request("/api/auth/register", { method: "POST", body: { displayName, email, password, consent } });
    if (res.token) setToken(res.token);
    return res;
  }

  async function logout() {
    try { await request("/api/auth/logout", { method: "POST" }); } catch (_) {}
    setToken("");
  }

  function bootstrap() { return request("/api/bootstrap"); }
  function updateConsent(consentGiven, retentionDays) { return request("/api/candidate/consent", { method: "PUT", body: { consentGiven, retentionDays } }); }
  function uploadResume(file) {
    const fd = new FormData();
    fd.append("file", file);
    return request("/api/candidate/resume/upload", { method: "POST", body: fd });
  }
  function saveResumeText(fileName, rawText) { return request("/api/candidate/resume/text", { method: "POST", body: { fileName, rawText } }); }
  function deleteResume() { return request("/api/candidate/resume", { method: "DELETE" }); }
  function getCandidateMatch(jobId) { return request("/api/candidate/match?jobId=" + encodeURIComponent(jobId || "")); }
  function submitAppeal(section, message) { return request("/api/candidate/appeals", { method: "POST", body: { section, message } }); }
  function evaluateAnswer(questionId, answer) { return request("/api/interview/evaluate", { method: "POST", body: { questionId, answer } }); }
  function analyzeJD(description, title, neutralize) { return request("/api/jobs/analyze", { method: "POST", body: { description, title, neutralize: Boolean(neutralize) } }); }
  function createJob(payload) { return request("/api/jobs", { method: "POST", body: payload }); }
  function updateJob(jobId, description) { return request("/api/jobs/" + encodeURIComponent(jobId), { method: "PUT", body: { description } }); }
  function updateSettings(payload) { return request("/api/recruiter/settings", { method: "PUT", body: payload }); }
  function getRecruiterQueue(jobId, mode) {
    return request("/api/recruiter/queue?jobId=" + encodeURIComponent(jobId || "") + "&mode=" + encodeURIComponent(mode || ""));
  }
  function revealIdentity(cid) { return request("/api/recruiter/candidates/" + encodeURIComponent(cid) + "/reveal", { method: "POST" }); }
  function saveDecision(cid, decision, note) { return request("/api/recruiter/candidates/" + encodeURIComponent(cid) + "/decision", { method: "POST", body: { decision, note } }); }
  function resolveAppeal(aid, resolutionNote) { return request("/api/recruiter/appeals/" + encodeURIComponent(aid) + "/resolve", { method: "POST", body: { resolutionNote } }); }
  function getFairnessAudit(jobId, threshold, mode) {
    return request(`/api/fairness/audit?jobId=${encodeURIComponent(jobId || "")}&threshold=${encodeURIComponent(threshold || 68)}&mode=${encodeURIComponent(mode || "")}`);
  }
  function fairnessSignoff() { return request("/api/fairness/signoff", { method: "POST" }); }
  function getMlBenchmark() { return request("/api/ml/benchmark"); }
  function resetDemo() { return request("/api/admin/reset-demo", { method: "POST" }); }
  function exportAuditCsvText() { return request("/api/audit/export.csv"); }
  function exportAuditJsonObj() { return request("/api/audit/export.json"); }

  global.FairScreenAPI = {
    detectBackend,
    probeBase,
    setBaseUrl,
    getBaseUrl,
    isConnected,
    getBackendInfo,
    getToken,
    setToken,
    login,
    register,
    logout,
    bootstrap,
    updateConsent,
    uploadResume,
    saveResumeText,
    deleteResume,
    getCandidateMatch,
    submitAppeal,
    evaluateAnswer,
    analyzeJD,
    createJob,
    updateJob,
    updateSettings,
    getRecruiterQueue,
    revealIdentity,
    saveDecision,
    resolveAppeal,
    getFairnessAudit,
    fairnessSignoff,
    getMlBenchmark,
    resetDemo,
    exportAuditCsvText,
    exportAuditJsonObj
  };
})(window);
