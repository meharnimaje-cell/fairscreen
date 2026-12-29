/* ==========================================================================
   FairScreen — REST API Client (Auto-detects Flask backend vs Offline Mode)
   When served over http:// by Flask (app.py), connects live to SQLite + ML.
   When opened over file:// or GitHub Pages, returns offline cleanly.
   ========================================================================== */
(function (global) {
  "use strict";

  const TOKEN_KEY = "fairscreen_api_token_v1";
  let backendInfo = null; // null = offline/demo, object = connected Flask metadata

  function getToken() {
    try { return sessionStorage.getItem(TOKEN_KEY) || ""; } catch (_) { return ""; }
  }

  function setToken(tok) {
    try {
      if (tok) sessionStorage.setItem(TOKEN_KEY, tok);
      else sessionStorage.removeItem(TOKEN_KEY);
    } catch (_) {}
  }

  async function request(path, options) {
    const opts = Object.assign({ credentials: "same-origin" }, options || {});
    opts.headers = Object.assign({}, opts.headers || {});
    const tok = getToken();
    if (tok) opts.headers["Authorization"] = "Bearer " + tok;
    if (opts.body && !(opts.body instanceof FormData) && typeof opts.body !== "string") {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(opts.body);
    }
    const resp = await fetch(path, opts);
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

  async function detectBackend() {
    if (global.location.protocol === "file:") {
      backendInfo = null;
      return null;
    }
    if (global.location.hostname.endsWith("github.io")) {
      backendInfo = null;
      return null;
    }
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1600);
      const resp = await fetch("/api/health", { signal: controller.signal });
      clearTimeout(timer);
      if (resp.ok) {
        const json = await resp.json();
        if (json && json.mode === "flask-backend") {
          backendInfo = json;
          return json;
        }
      }
    } catch (_) {
      backendInfo = null;
    }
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
  function revealIdentity(cid) { return request("/api/recruiter/candidates/" + encodeURIComponent(cid) + "/reveal", { method: "POST" }); }
  function saveDecision(cid, decision, note) { return request("/api/recruiter/candidates/" + encodeURIComponent(cid) + "/decision", { method: "POST", body: { decision, note } }); }
  function resolveAppeal(aid, resolutionNote) { return request("/api/recruiter/appeals/" + encodeURIComponent(aid) + "/resolve", { method: "POST", body: { resolutionNote } }); }
  function fairnessSignoff() { return request("/api/fairness/signoff", { method: "POST" }); }
  function getMlBenchmark() { return request("/api/ml/benchmark"); }
  function resetDemo() { return request("/api/admin/reset-demo", { method: "POST" }); }
  function exportAuditCsvText() { return request("/api/audit/export.csv"); }
  function exportAuditJsonObj() { return request("/api/audit/export.json"); }

  global.FairScreenAPI = {
    detectBackend,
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
    revealIdentity,
    saveDecision,
    resolveAppeal,
    fairnessSignoff,
    getMlBenchmark,
    resetDemo,
    exportAuditCsvText,
    exportAuditJsonObj
  };
})(window);
