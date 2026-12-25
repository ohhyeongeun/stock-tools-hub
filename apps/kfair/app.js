(() => {
  "use strict";
  const esc = (s) => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

  const PRINCIPLES = [
    { id: "legality", name: "적법성 (Legality)", max: 20 },
    { id: "reliability", name: "신뢰성 (Reliability)", max: 30 },
    { id: "goodfaith", name: "신의성실 (Good Faith)", max: 20 },
    { id: "security", name: "보안성 (Security)", max: 30 }
  ];
  const PRESETS = {
    bank_credit: {
      ovHi: true, ovL5: false, ovExp: false,
      vals: {
        legality: { inh: 85, m1: 65, m2: 45 },
        reliability: { inh: 90, m1: 60, m2: 40 },
        goodfaith: { inh: 80, m1: 70, m2: 50 },
        security: { inh: 80, m1: 65, m2: 55 }
      }
    },
    securities_robo: {
      ovHi: false, ovL5: true, ovExp: false,
      vals: {
        legality: { inh: 70, m1: 75, m2: 60 },
        reliability: { inh: 85, m1: 65, m2: 50 },
        goodfaith: { inh: 75, m1: 70, m2: 60 },
        security: { inh: 75, m1: 68, m2: 55 }
      }
    },
    genai_copilot: {
      ovHi: false, ovL5: false, ovExp: false,
      vals: {
        legality: { inh: 55, m1: 80, m2: 70 },
        reliability: { inh: 65, m1: 65, m2: 50 },
        goodfaith: { inh: 50, m1: 80, m2: 75 },
        security: { inh: 75, m1: 60, m2: 45 }
      }
    }
  };
  let curVals = JSON.parse(JSON.stringify(PRESETS.bank_credit.vals));

  const LAYERS = ["L1 가치·적법성", "L2 거버넌스", "L3 리스크평가", "L4 통제·보안", "L5 안정성·공급망"];
  const STAGES = ["S1 기획", "S2 데이터", "S3 모델개발", "S4 검증", "S5 배포", "S6 운영모니터링"];
  const STATES = ["pass", "partial", "gap"];
  const STATE_LABEL = { pass: "통과", partial: "부분", gap: "갭" };
  const matrix = LAYERS.map((_, r) => STAGES.map((__, c) => (r === 4 && c >= 4 ? "gap" : (r + c) % 3 === 0 ? "partial" : "pass")));

  const CROSSWALK = [
    ["L1 가치·적법성", "공정성·책임성·합법성", "제33·34조 고영향 AI 확인", "GOVERN 1 / MAP 1", "EU AI Act Art. 6–15", "FSB Governance"],
    ["L2 거버넌스·인벤토리", "내부통제·조직·책임", "사업자 의무·위험관리책임자", "GOVERN 2–5", "ISO/IEC 42001 §5–7", "Fed SR 26-2 Board"],
    ["L3 리스크 평가·티어링", "위험 식별·평가", "영향평가·안전성 확보", "MAP 2–5 / MEASURE 1", "ISO/IEC 23894 / 42005", "IMF Systemic Tier"],
    ["L4 실행통제·XAI·보안", "투명성·설명가능성·보안성", "설명요구권·이용자 보호", "MEASURE 2–4 / MANAGE 2", "EU AI Act Art. 13–15", "BIS Cyber & XAI"],
    ["L5 금융안정·공급망", "외부위탁·안정성", "공급망·사후 모니터링", "MANAGE 3–4", "ISO 42001 §8.3", "FSB 3rd-Party & SPOF"]
  ];

  function calcScores() {
    let total1 = 0, total2 = 0, maxScore = 0;
    const rows = PRINCIPLES.map((p) => {
      const v = curVals[p.id];
      const inhPts = (v.inh / 100) * p.max;
      const r1 = inhPts * (1 - v.m1 / 100);
      const r2 = inhPts * (1 - v.m2 / 100);
      total1 += r1; total2 += r2; maxScore += p.max;
      return { ...p, ...v, r1, r2, gap: r2 - r1 };
    });
    const ovHi = document.getElementById("ov-high-impact").checked;
    const ovL5 = document.getElementById("ov-l5-veto").checked;
    const ovExp = document.getElementById("ov-expiry").checked;

    const rawTier = total2 >= 75 ? "CRITICAL" : total2 >= 50 ? "HIGH" : total2 >= 25 ? "MEDIUM" : "LOW";
    let effTier = rawTier;
    const reasons = [];
    if (ovHi && (rawTier === "LOW" || rawTier === "MEDIUM")) { effTier = "HIGH"; reasons.push("고영향 AI 상향"); }
    if (ovL5) { effTier = "CRITICAL"; reasons.push("L5 정성 거부권"); }
    if (ovExp) reasons.push("정기 재평가 도래");
    return { rows, total1, total2, gap: total2 - total1, rawTier, effTier, reasons };
  }

  function renderScores() {
    const res = calcScores();
    const tierBadge = res.effTier === "CRITICAL" ? "bad" : res.effTier === "HIGH" ? "warn" : "good";
    document.getElementById("score-kpis").innerHTML = `
      <div class="kpi"><span class="kpi-label">잔여위험 점수 (2선 기준)</span><span class="kpi-val">${res.total2.toFixed(1)} / 100</span><span class="kpi-sub">1선 기준 ${res.total1.toFixed(1)}점</span></div>
      <div class="kpi"><span class="kpi-label">1선−2선 캘리브레이션 격차</span><span class="kpi-val">${res.gap >= 0 ? "+" : ""}${res.gap.toFixed(1)}점</span><span class="kpi-sub">완화율 인정 격차 반영</span></div>
      <div class="kpi"><span class="kpi-label">산출 등급 (Raw Tier)</span><span class="kpi-val">${res.rawTier}</span><span class="kpi-sub">컷오프 25/50/75</span></div>
      <div class="kpi"><span class="kpi-label">최종 실효 등급</span><span class="kpi-val"><span class="badge ${tierBadge}">${res.effTier}</span></span><span class="kpi-sub">${res.reasons.length ? esc(res.reasons.join(" · ")) : "오버라이드 없음"}</span></div>
    `;
    document.getElementById("score-tbody").innerHTML = res.rows.map((r) => `<tr>
      <td><strong>${esc(r.name)}</strong> (${r.max}점)</td>
      <td class="num"><input type="number" min="0" max="100" value="${r.inh}" data-p="${r.id}" data-k="inh" style="width:70px;" /></td>
      <td class="num"><input type="number" min="0" max="100" value="${r.m1}" data-p="${r.id}" data-k="m1" style="width:70px;" /></td>
      <td class="num"><input type="number" min="0" max="100" value="${r.m2}" data-p="${r.id}" data-k="m2" style="width:70px;" /></td>
      <td class="num"><strong>${r.r2.toFixed(1)}</strong></td>
      <td class="num">${r.gap >= 0 ? "+" : ""}${r.gap.toFixed(1)}</td>
    </tr>`).join("");
  }

  function renderMatrix() {
    let pass = 0, partial = 0, gap = 0;
    const layerScores = LAYERS.map((_, r) => {
      let lp = 0;
      matrix[r].forEach((s) => {
        if (s === "pass") { pass++; lp += 5; }
        else if (s === "partial") { partial++; lp += 3; }
        else { gap++; lp += 1; }
      });
      return lp / 6;
    });
    const effMaturity = Math.min(...layerScores);
    document.getElementById("matrix-kpis").innerHTML = `
      <div class="kpi"><span class="kpi-label">통과 (Pass)</span><span class="kpi-val">${pass} / 30</span></div>
      <div class="kpi"><span class="kpi-label">부분 (Partial)</span><span class="kpi-val">${partial}</span></div>
      <div class="kpi"><span class="kpi-label">갭 (Blocker)</span><span class="kpi-val">${gap}</span></div>
      <div class="kpi"><span class="kpi-label">최약고리 성숙도</span><span class="kpi-val">${effMaturity.toFixed(2)} / 5.0</span><span class="kpi-sub">min(L1..L5)</span></div>
    `;
    let html = `<div class="matrix-head"></div>` + STAGES.map((s) => `<div class="matrix-head">${esc(s)}</div>`).join("");
    LAYERS.forEach((l, r) => {
      html += `<div class="matrix-head" style="justify-content:flex-start;">${esc(l)}</div>`;
      STAGES.forEach((_, c) => {
        const st = matrix[r][c];
        html += `<button type="button" class="matrix-cell ${st}" data-r="${r}" data-c="${c}">${STATE_LABEL[st]}</button>`;
      });
    });
    document.getElementById("matrix-grid").innerHTML = html;
  }

  function renderCrosswalk() {
    const q = document.getElementById("cw-search").value.trim().toLowerCase();
    const rows = CROSSWALK.filter((r) => !q || r.join(" ").toLowerCase().includes(q));
    document.getElementById("cw-tbody").innerHTML = rows.map((r) => `<tr>${r.map((c) => `<td class="wrap">${esc(c)}</td>`).join("")}</tr>`).join("");
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".panel").forEach((p) => { p.hidden = p.id !== `tab-${btn.dataset.tab}`; });
    });
  });
  document.getElementById("score-tbody").addEventListener("input", (e) => {
    const inp = e.target;
    if (!inp.dataset.p) return;
    curVals[inp.dataset.p][inp.dataset.k] = Math.max(0, Math.min(100, Number(inp.value) || 0));
    renderScores();
  });
  ["ov-high-impact", "ov-l5-veto", "ov-expiry"].forEach((id) => document.getElementById(id).addEventListener("change", renderScores));
  document.getElementById("preset-select").addEventListener("change", (e) => {
    const p = PRESETS[e.target.value];
    curVals = JSON.parse(JSON.stringify(p.vals));
    document.getElementById("ov-high-impact").checked = p.ovHi;
    document.getElementById("ov-l5-veto").checked = p.ovL5;
    document.getElementById("ov-expiry").checked = p.ovExp;
    renderScores();
  });
  document.getElementById("matrix-grid").addEventListener("click", (e) => {
    const cell = e.target.closest(".matrix-cell");
    if (!cell) return;
    const r = Number(cell.dataset.r), c = Number(cell.dataset.c);
    const next = STATES[(STATES.indexOf(matrix[r][c]) + 1) % STATES.length];
    matrix[r][c] = next;
    renderMatrix();
  });
  document.getElementById("cw-search").addEventListener("input", renderCrosswalk);
  document.getElementById("btn-export-kfair").addEventListener("click", () => {
    const res = calcScores();
    const md = `# K-FAIR Assessment Summary\n- 2nd-line Residual Score: ${res.total2.toFixed(1)} / 100\n- 1st-line Residual Score: ${res.total1.toFixed(1)} / 100\n- Raw Tier: ${res.rawTier}\n- Effective Tier: ${res.effTier}\n- Overrides: ${res.reasons.join(", ") || "None"}\n`;
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "kfair_summary.md"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  document.getElementById("theme-btn").addEventListener("click", (e) => {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    document.documentElement.setAttribute("data-theme", dark ? "light" : "dark");
    e.target.textContent = dark ? "다크" : "라이트";
  });

  renderScores();
  renderMatrix();
  renderCrosswalk();
})();
