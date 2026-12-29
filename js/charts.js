/* ==========================================================================
   FairScreen — Crisp Responsive SVG Chart Helpers (Zero External Dependencies)
   ========================================================================== */
(function (global) {
  "use strict";

  const esc = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  /* Radial Match Gauge */
  function renderGauge(score, label, subtitle) {
    const val = Math.max(0, Math.min(100, Number(score) || 0));
    const r = 64;
    const cx = 86;
    const cy = 86;
    const circ = 2 * Math.PI * r;
    const dash = (val / 100) * circ;
    const color = val >= 72 ? "#0d9488" : val >= 55 ? "#d97706" : "#be123c";

    return `
      <div class="chart-wrap" style="max-width:190px;margin:0 auto;">
        <svg viewBox="0 0 172 172" role="img" aria-label="${esc(label)}: ${val} out of 100">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="14"></circle>
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="14"
            stroke-linecap="round"
            stroke-dasharray="${dash.toFixed(1)} ${circ.toFixed(1)}"
            transform="rotate(-90 ${cx} ${cy})"></circle>
          <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="34" font-weight="700" fill="#0f2744">${val}</text>
          <text x="${cx}" y="${cy + 18}" text-anchor="middle" font-size="11.5" font-weight="600" fill="#64748b">${esc(label || "SCORE / 100")}</text>
          ${subtitle ? `<text x="${cx}" y="${cy + 34}" text-anchor="middle" font-size="10.5" fill="${color}" font-weight="600">${esc(subtitle)}</text>` : ""}
        </svg>
      </div>
    `;
  }

  /* Horizontal Feature Contribution Breakdown */
  function renderContributionChart(contributions) {
    const rows = contributions.map((c, idx) => {
      const y = 14 + idx * 46;
      return `
        <g>
          <text x="0" y="${y + 11}" font-size="12" font-weight="600" fill="#0f2744">${esc(c.label)} <tspan fill="#64748b" font-weight="500">(${c.weightPct}% wt)</tspan></text>
          <text x="418" y="${y + 11}" text-anchor="end" font-size="12" font-weight="700" fill="${c.color}">+${c.points} pts (${c.score}%)</text>
          <rect x="0" y="${y + 19}" width="418" height="11" rx="5.5" fill="#e9eff6"></rect>
          <rect x="0" y="${y + 19}" width="${((c.score / 100) * 418).toFixed(1)}" height="11" rx="5.5" fill="${c.color}">
            <title>${esc(c.label)}: ${c.score}% raw, contributes +${c.points} weighted points</title>
          </rect>
        </g>
      `;
    }).join("");

    return `
      <div class="chart-wrap">
        <svg viewBox="0 0 420 ${contributions.length * 46 + 12}" role="img" aria-label="Explainable score feature contribution chart">
          ${rows}
        </svg>
      </div>
    `;
  }

  /* Score Distribution Histogram with adjustable threshold line */
  function renderDistributionChart(scores, threshold) {
    const bins = [
      { label: "0–39", min: 0, max: 39, count: 0 },
      { label: "40–54", min: 40, max: 54, count: 0 },
      { label: "55–69", min: 55, max: 69, count: 0 },
      { label: "70–84", min: 70, max: 84, count: 0 },
      { label: "85–100", min: 85, max: 100, count: 0 }
    ];
    scores.forEach((s) => {
      const b = bins.find((x) => s >= x.min && s <= x.max);
      if (b) b.count++;
    });

    const maxC = Math.max(2, ...bins.map((b) => b.count));
    const chartH = 135;
    const baseY = 160;
    const leftX = 36;
    const usableW = 390;
    const slotW = usableW / bins.length;

    const bars = bins.map((b, i) => {
      const h = (b.count / maxC) * chartH;
      const x = leftX + i * slotW + 12;
      const w = slotW - 24;
      const meets = b.max >= threshold;
      const fill = meets ? "#0d9488" : "#94a3b8";
      return `
        <g>
          <rect x="${x}" y="${baseY - h}" width="${w}" height="${h}" rx="6" fill="${fill}">
            <title>${b.label}: ${b.count} candidate(s)</title>
          </rect>
          <text x="${x + w / 2}" y="${baseY - h - 7}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f2744">${b.count}</text>
          <text x="${x + w / 2}" y="${baseY + 18}" text-anchor="middle" font-size="11.5" font-weight="600" fill="#475569">${b.label}</text>
        </g>
      `;
    }).join("");

    const thresholdX = leftX + Math.max(0, Math.min(1, threshold / 100)) * usableW;

    return `
      <div class="chart-wrap">
        <svg viewBox="0 0 448 192" role="img" aria-label="Candidate score distribution with threshold ${threshold}">
          <line x1="${leftX}" y1="${baseY}" x2="${leftX + usableW}" y2="${baseY}" stroke="#cbd5e1" stroke-width="1.5"></line>
          <line x1="${leftX}" y1="${baseY - chartH / 2}" x2="${leftX + usableW}" y2="${baseY - chartH / 2}" stroke="#e2e8f0" stroke-dasharray="4 4"></line>
          ${bars}
          <line x1="${thresholdX}" y1="14" x2="${thresholdX}" y2="${baseY + 4}" stroke="#be123c" stroke-width="2" stroke-dasharray="5 3"></line>
          <rect x="${Math.min(358, Math.max(36, thresholdX - 40))}" y="2" width="80" height="19" rx="5" fill="#be123c"></rect>
          <text x="${Math.min(398, Math.max(76, thresholdX))}" y="15" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff">Cutoff: ${threshold}</text>
        </svg>
        <div class="chart-legend">
          <span class="legend-item"><span class="legend-swatch" style="background:#0d9488"></span>At or above cutoff band</span>
          <span class="legend-item"><span class="legend-swatch" style="background:#94a3b8"></span>Below cutoff band</span>
          <span class="legend-item"><span class="legend-swatch" style="background:#be123c"></span>Current review threshold</span>
        </div>
      </div>
    `;
  }

  /* Grouped Bar Chart for Fairness Audit (Selection Rate & Equal Opportunity TPR) */
  function renderFairnessGroupChart(groups) {
    const leftX = 46;
    const baseY = 175;
    const chartH = 140;
    const usableW = 390;
    const slotW = usableW / Math.max(1, groups.length);

    const gridLines = [0, 0.25, 0.5, 0.75, 1].map((v) => {
      const y = baseY - v * chartH;
      return `
        <line x1="${leftX}" y1="${y}" x2="${leftX + usableW}" y2="${y}" stroke="${v === 0 ? "#cbd5e1" : "#e2e8f0"}" stroke-width="${v === 0 ? 1.5 : 1}" ${v === 0 ? "" : 'stroke-dasharray="4 4"'}></line>
        <text x="${leftX - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="#64748b">${Math.round(v * 100)}%</text>
      `;
    }).join("");

    const bars = groups.map((g, i) => {
      const cx = leftX + i * slotW + slotW / 2;
      const bw = Math.min(34, slotW * 0.28);
      const srH = Math.max(2, g.selectionRate * chartH);
      const tprH = Math.max(2, g.tpr * chartH);
      return `
        <g>
          <rect x="${cx - bw - 3}" y="${baseY - srH}" width="${bw}" height="${srH}" rx="5" fill="#1d4ed8">
            <title>${esc(g.group)} Selection Rate: ${Math.round(g.selectionRate * 100)}% (${g.selected}/${g.total})</title>
          </rect>
          <text x="${cx - bw / 2 - 3}" y="${baseY - srH - 6}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1e40af">${Math.round(g.selectionRate * 100)}%</text>

          <rect x="${cx + 3}" y="${baseY - tprH}" width="${bw}" height="${tprH}" rx="5" fill="#0d9488">
            <title>${esc(g.group)} Qualified Pass Rate (TPR): ${Math.round(g.tpr * 100)}% (${g.qualifiedSelected}/${g.qualifiedTotal})</title>
          </rect>
          <text x="${cx + bw / 2 + 3}" y="${baseY - tprH - 6}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0f766e">${Math.round(g.tpr * 100)}%</text>

          <text x="${cx}" y="${baseY + 18}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f2744">${esc(g.group)}</text>
          <text x="${cx}" y="${baseY + 32}" text-anchor="middle" font-size="10.5" fill="#64748b">n=${g.total} · avg ${g.avgScore}</text>
        </g>
      `;
    }).join("");

    return `
      <div class="chart-wrap">
        <svg viewBox="0 0 460 218" role="img" aria-label="Group selection rate and true positive rate fairness chart">
          ${gridLines}
          ${bars}
        </svg>
        <div class="chart-legend">
          <span class="legend-item"><span class="legend-swatch" style="background:#1d4ed8"></span>Selection Rate (All in Cohort)</span>
          <span class="legend-item"><span class="legend-swatch" style="background:#0d9488"></span>Equal Opportunity (Qualified Benchmark TPR)</span>
        </div>
      </div>
    `;
  }

  /* Keyword vs Semantic vs Weighted Comparison Bars */
  function renderModeCompareBars(keywordScore, semanticScore, weightedScore) {
    const items = [
      { label: "Keyword-Only Baseline", val: keywordScore, color: "#64748b", note: "Exact term match + raw cosine" },
      { label: "Semantic Similarity", val: semanticScore, color: "#4338ca", note: "Recognises equivalent skills" },
      { label: "Weighted Explainable Fit", val: weightedScore, color: "#0d9488", note: "Criteria-weighted job fit" }
    ];
    return items.map((it) => `
      <div style="margin-bottom:13px;">
        <div class="flex justify-between items-center mb-2" style="margin-bottom:5px;">
          <span class="text-sm fw-600" style="color:var(--navy-900);">${esc(it.label)} <span class="text-xs text-muted" style="font-weight:400;">— ${esc(it.note)}</span></span>
          <span class="mono fw-700 text-sm" style="color:${it.color};">${it.val}%</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${it.val}%;background:${it.color};"></div>
        </div>
      </div>
    `).join("");
  }

  /* ML Baseline Classifiers Grouped Chart (Accuracy vs F1-Score) */
  function renderMlComparisonChart(models) {
    const leftX = 48;
    const baseY = 152;
    const chartH = 122;
    const usableW = 400;
    const slotW = usableW / Math.max(1, models.length);

    const grid = [0, 25, 50, 75, 100].map((v) => {
      const y = baseY - (v / 100) * chartH;
      return `
        <line x1="${leftX}" y1="${y}" x2="${leftX + usableW}" y2="${y}" stroke="${v === 0 ? "#cbd5e1" : "#e2e8f0"}" stroke-width="${v === 0 ? 1.5 : 1}" ${v === 0 ? "" : 'stroke-dasharray="4 4"'}></line>
        <text x="${leftX - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="#64748b">${v}%</text>
      `;
    }).join("");

    const bars = models.map((m, i) => {
      const cx = leftX + i * slotW + slotW / 2;
      const bw = Math.min(34, slotW * 0.28);
      const aH = Math.max(2, (m.accuracy / 100) * chartH);
      const fH = Math.max(2, (m.f1 / 100) * chartH);
      const shortName = m.model.replace(" (RBF)", "").replace(" (Depth-2 Ensemble)", "").replace(" (Stump Ensemble)", "").replace("Support Vector Machine", "SVM");
      return `
        <g>
          <rect x="${cx - bw - 3}" y="${baseY - aH}" width="${bw}" height="${aH}" rx="5" fill="#0f2744">
            <title>${esc(m.model)} Accuracy: ${m.accuracy}%</title>
          </rect>
          <text x="${cx - bw / 2 - 3}" y="${baseY - aH - 6}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0f2744">${m.accuracy}%</text>
          <rect x="${cx + 3}" y="${baseY - fH}" width="${bw}" height="${fH}" rx="5" fill="#0d9488">
            <title>${esc(m.model)} F1-Score: ${m.f1}%</title>
          </rect>
          <text x="${cx + bw / 2 + 3}" y="${baseY - fH - 6}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0f766e">${m.f1}%</text>
          <text x="${cx}" y="${baseY + 18}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0f2744">${esc(shortName)}</text>
        </g>
      `;
    }).join("");

    return `
      <div class="chart-wrap">
        <svg viewBox="0 0 468 188" role="img" aria-label="ML baseline classifier Accuracy and F1-Score chart">
          ${grid}
          ${bars}
        </svg>
        <div class="chart-legend">
          <span class="legend-item"><span class="legend-swatch" style="background:#0f2744"></span>Accuracy</span>
          <span class="legend-item"><span class="legend-swatch" style="background:#0d9488"></span>F1-Score</span>
        </div>
      </div>
    `;
  }

  global.FairScreenCharts = {
    renderGauge,
    renderContributionChart,
    renderDistributionChart,
    renderFairnessGroupChart,
    renderModeCompareBars,
    renderMlComparisonChart
  };
})(window);
