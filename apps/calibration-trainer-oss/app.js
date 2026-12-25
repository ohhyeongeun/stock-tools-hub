(() => {
  "use strict";
  const STORAGE_KEY = "calibration-trainer-oss-v1";
  const DEMO_DATA = [
    { id: "d1", title: "한국은행 기준금리 분기 내 동결", category: "거시·금리", prob: 0.85, outcome: 1, note: "물가 둔화·가계부채 동시 고려" },
    { id: "d2", title: "미국 10년물 국채금리 4.5% 상회", category: "거시·금리", prob: 0.70, outcome: 1, note: "재정적자 공급 부담" },
    { id: "d3", title: "대형 반도체 실적 컨센서스 상회", category: "주식·실적", prob: 0.80, outcome: 1, note: "HBM 출하 가속" },
    { id: "d4", title: "소형 성장주 단기 20% 반등", category: "주식·실적", prob: 0.75, outcome: 0, note: "과신 사례: 금리 민감도 과소평가" },
    { id: "d5", title: "원/달러 환율 월말 1,400원 돌파", category: "환율·원자재", prob: 0.60, outcome: 1, note: "강달러 및 외인 순매도" },
    { id: "d6", title: "국제유가(WTI) 90달러 돌파", category: "환율·원자재", prob: 0.65, outcome: 0, note: "수요 둔화 우려 상존" },
    { id: "d7", title: "AI 서버 CapEx 가이던스 상향", category: "주식·실적", prob: 0.90, outcome: 1, note: "하이퍼스케일러 실적 코멘트" },
    { id: "d8", title: "S&P500 분기 중 -5% 이상 조정", category: "주식·실적", prob: 0.45, outcome: 0, note: "저변동성 추세 지속" },
    { id: "d9", title: "미 연준 연내 2회 이상 인하", category: "거시·금리", prob: 0.55, outcome: 1, note: "고용 지표 냉각" },
    { id: "d10", title: "금 가격 분기 사상 최고가 경신", category: "환율·원자재", prob: 0.78, outcome: 1, note: "중앙은행 매입 지속" },
    { id: "d11", title: "배당주 대비 성장주 +10%p 초과성과", category: "주식·실적", prob: 0.82, outcome: 0, note: "밸류에이션 부담으로 순환매" },
    { id: "d12", title: "국내 수출 전년비 증가세 유지", category: "거시·금리", prob: 0.88, outcome: 1, note: "IT·자동차 기저 효과" },
    { id: "d13", title: "지정학 리스크로 해운운임 급등", category: "정책·지정학", prob: 0.30, outcome: 0, note: "단기 완화 국면" },
    { id: "d14", title: "일본은행 추가 금리 정상화 언급", category: "정책·지정학", prob: 0.35, outcome: 1, note: "임금 상승 반영" }
  ];

  const esc = (s) => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
  const clampProb = (p) => Math.min(1 - 1e-6, Math.max(1e-6, p));
  const logit = (p) => Math.log(clampProb(p) / (1 - clampProb(p)));
  const sigmoid = (x) => 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, x))));

  let items = loadItems();
  if (!items.length) items = DEMO_DATA.map((d) => ({ ...d }));

  function loadItems() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (_) {
      return [];
    }
  }
  function saveItems() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch (_) {}
  }

  function computeMetrics(resolved, nBins) {
    if (!resolved.length) return null;
    const N = resolved.length;
    const yBar = resolved.reduce((a, r) => a + r.outcome, 0) / N;
    const pBar = resolved.reduce((a, r) => a + r.prob, 0) / N;
    const brier = resolved.reduce((a, r) => a + Math.pow(r.prob - r.outcome, 2), 0) / N;
    const logLoss = -resolved.reduce((a, r) => {
      const p = clampProb(r.prob);
      return a + (r.outcome * Math.log(p) + (1 - r.outcome) * Math.log(1 - p));
    }, 0) / N;

    const bins = Array.from({ length: nBins }, (_, i) => ({
      i, lo: i / nBins, hi: (i + 1) / nBins, items: []
    }));
    resolved.forEach((r) => {
      const idx = Math.min(nBins - 1, Math.floor(r.prob * nBins));
      bins[idx].items.push(r);
    });

    let rel = 0, res = 0, ece = 0, mce = 0;
    const binStats = bins.map((b) => {
      const n = b.items.length;
      if (!n) return { ...b, n: 0, pAvg: (b.lo + b.hi) / 2, yAvg: null, gap: 0 };
      const pAvg = b.items.reduce((a, r) => a + r.prob, 0) / n;
      const yAvg = b.items.reduce((a, r) => a + r.outcome, 0) / n;
      const gap = Math.abs(pAvg - yAvg);
      rel += (n / N) * Math.pow(pAvg - yAvg, 2);
      res += (n / N) * Math.pow(yAvg - yBar, 2);
      ece += (n / N) * gap;
      if (gap > mce) mce = gap;
      return { ...b, n, pAvg, yAvg, gap };
    });
    const unc = yBar * (1 - yBar);
    return { N, yBar, pBar, bias: pBar - yBar, brier, logLoss, rel, res, unc, ece, mce, binStats };
  }

  function optimizeTemp(resolved) {
    if (resolved.length < 2) return 1.0;
    const lossFn = (T) => -resolved.reduce((a, r) => {
      const p = clampProb(sigmoid(logit(r.prob) / T));
      return a + (r.outcome * Math.log(p) + (1 - r.outcome) * Math.log(1 - p));
    }, 0) / resolved.length;
    const phi = (Math.sqrt(5) - 1) / 2;
    let a = 0.25, b = 4.0;
    let c = b - phi * (b - a), d = a + phi * (b - a);
    for (let k = 0; k < 40; k++) {
      if (lossFn(c) < lossFn(d)) b = d; else a = c;
      c = b - phi * (b - a);
      d = a + phi * (b - a);
    }
    return (a + b) / 2;
  }

  function renderChart(m, mCal) {
    const el = document.getElementById("reliability-chart");
    if (!m) { el.innerHTML = `<p class="muted">실현 결과가 있는 예측을 1건 이상 추가하세요.</p>`; return; }
    const W = 460, H = 260, pad = { l: 42, r: 16, t: 16, b: 36 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    const sx = (v) => pad.l + v * pw;
    const sy = (v) => pad.t + (1 - v) * ph;

    let grid = "";
    for (let t = 0; t <= 4; t++) {
      const v = t * 0.25;
      grid += `<line x1="${pad.l}" y1="${sy(v)}" x2="${W - pad.r}" y2="${sy(v)}" stroke="var(--border)" stroke-dasharray="3,3" />`;
      grid += `<text x="${pad.l - 6}" y="${sy(v) + 4}" font-size="10" text-anchor="end" fill="var(--text-soft)">${Math.round(v * 100)}%</text>`;
      grid += `<text x="${sx(v)}" y="${H - pad.b + 14}" font-size="10" text-anchor="middle" fill="var(--text-soft)">${Math.round(v * 100)}%</text>`;
    }

    const ptsRaw = m.binStats.filter((b) => b.n > 0);
    const polyRaw = ptsRaw.map((b) => `${sx(b.pAvg).toFixed(1)},${sy(b.yAvg).toFixed(1)}`).join(" ");
    const ptsCal = mCal.binStats.filter((b) => b.n > 0);
    const polyCal = ptsCal.map((b) => `${sx(b.pAvg).toFixed(1)},${sy(b.yAvg).toFixed(1)}`).join(" ");

    const dotsRaw = ptsRaw.map((b) => `<circle cx="${sx(b.pAvg).toFixed(1)}" cy="${sy(b.yAvg).toFixed(1)}" r="${Math.min(9, 4 + b.n)}" fill="var(--accent)" opacity="0.9"><title>원본 n=${b.n}: 예측 ${(b.pAvg * 100).toFixed(1)}% vs 실현 ${(b.yAvg * 100).toFixed(1)}%</title></circle>`).join("");
    const dotsCal = ptsCal.map((b) => `<circle cx="${sx(b.pAvg).toFixed(1)}" cy="${sy(b.yAvg).toFixed(1)}" r="4" fill="#16a34a"><title>재보정 n=${b.n}: 예측 ${(b.pAvg * 100).toFixed(1)}% vs 실현 ${(b.yAvg * 100).toFixed(1)}%</title></circle>`).join("");

    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="신뢰도 곡선">
      ${grid}
      <line x1="${sx(0)}" y1="${sy(0)}" x2="${sx(1)}" y2="${sy(1)}" stroke="var(--text-soft)" stroke-width="1.4" stroke-dasharray="5,4" />
      ${ptsRaw.length > 1 ? `<polyline points="${polyRaw}" fill="none" stroke="var(--accent)" stroke-width="2.2" />` : ""}
      ${ptsCal.length > 1 ? `<polyline points="${polyCal}" fill="none" stroke="#16a34a" stroke-width="1.8" stroke-dasharray="4,3" />` : ""}
      ${dotsRaw}${dotsCal}
      <text x="${pad.l + pw / 2}" y="${H - 4}" font-size="11" text-anchor="middle" fill="var(--text-muted)">예측 확신도 (Forecast Probability)</text>
      <text x="12" y="${pad.t + ph / 2}" font-size="11" text-anchor="middle" fill="var(--text-muted)" transform="rotate(-90 12 ${pad.t + ph / 2})">실현 빈도</text>
      <rect x="${pad.l + 8}" y="${pad.t + 4}" width="10" height="4" fill="var(--accent)" />
      <text x="${pad.l + 22}" y="${pad.t + 9}" font-size="10" fill="var(--text-muted)">원본</text>
      <rect x="${pad.l + 54}" y="${pad.t + 4}" width="10" height="4" fill="#16a34a" />
      <text x="${pad.l + 68}" y="${pad.t + 9}" font-size="10" fill="var(--text-muted)">온도 스케일링</text>
    </svg>`;
  }

  function render() {
    const nBins = Number(document.getElementById("bin-count").value) || 5;
    const resolved = items.filter((r) => r.outcome === 0 || r.outcome === 1);
    const m = computeMetrics(resolved, nBins);
    const T = optimizeTemp(resolved);
    const calItems = resolved.map((r) => ({ ...r, prob: sigmoid(logit(r.prob) / T) }));
    const mCal = computeMetrics(calItems, nBins);

    const kpi = document.getElementById("kpi-grid");
    if (!m) {
      kpi.innerHTML = `<div class="kpi"><span class="kpi-label">기록 / 확정</span><span class="kpi-val">${items.length} / 0</span></div>`;
    } else {
      const biasSign = m.bias > 0 ? "+" : "";
      kpi.innerHTML = `
        <div class="kpi"><span class="kpi-label">Brier Score</span><span class="kpi-val">${m.brier.toFixed(4)}</span><span class="kpi-sub">낮을수록 우수 (0=완벽)</span></div>
        <div class="kpi"><span class="kpi-label">ECE / MCE</span><span class="kpi-val">${(m.ece * 100).toFixed(1)}%</span><span class="kpi-sub">MCE ${(m.mce * 100).toFixed(1)}%</span></div>
        <div class="kpi"><span class="kpi-label">Log Loss</span><span class="kpi-val">${m.logLoss.toFixed(4)}</span><span class="kpi-sub">재보정 ${mCal.logLoss.toFixed(4)}</span></div>
        <div class="kpi"><span class="kpi-label">과신 편향 (p̄ − ȳ)</span><span class="kpi-val">${biasSign}${(m.bias * 100).toFixed(1)}%p</span><span class="kpi-sub">${m.bias > 0.03 ? "과신 경향" : m.bias < -0.03 ? "과소확신" : "양호한 균형"}</span></div>
        <div class="kpi"><span class="kpi-label">최적 온도 T*</span><span class="kpi-val">${T.toFixed(3)}</span><span class="kpi-sub">${T > 1.05 ? "확률 완화 권장" : T < 0.95 ? "확신도 강화 여지" : "보정 양호"}</span></div>
        <div class="kpi"><span class="kpi-label">확정 / 전체</span><span class="kpi-val">${m.N} / ${items.length}</span><span class="kpi-sub">실현율 ${(m.yBar * 100).toFixed(1)}%</span></div>
      `;
    }

    renderChart(m, mCal);
    document.getElementById("temp-summary").textContent = m
      ? `온도 스케일링(T*=${T.toFixed(3)}) 적용 시 Brier ${m.brier.toFixed(4)} → ${mCal.brier.toFixed(4)}, Log Loss ${m.logLoss.toFixed(4)} → ${mCal.logLoss.toFixed(4)}`
      : "";

    const decomp = document.getElementById("decomposition-table");
    if (m) {
      decomp.innerHTML = `<div class="table-wrap"><table><thead><tr><th>지표</th><th class="num">원본</th><th class="num">재보정 (T*)</th></tr></thead><tbody>
        <tr><td>Reliability (보정 오차 ↓)</td><td class="num">${m.rel.toFixed(4)}</td><td class="num">${mCal.rel.toFixed(4)}</td></tr>
        <tr><td>Resolution (변별력 ↑)</td><td class="num">${m.res.toFixed(4)}</td><td class="num">${mCal.res.toFixed(4)}</td></tr>
        <tr><td>Uncertainty (불확실성)</td><td class="num">${m.unc.toFixed(4)}</td><td class="num">${mCal.unc.toFixed(4)}</td></tr>
        <tr><td><strong>Rel − Res + Unc (= Brier)</strong></td><td class="num"><strong>${(m.rel - m.res + m.unc).toFixed(4)}</strong></td><td class="num"><strong>${(mCal.rel - mCal.res + mCal.unc).toFixed(4)}</strong></td></tr>
        <tr><td>ECE (기대 보정 오차)</td><td class="num">${(m.ece * 100).toFixed(2)}%</td><td class="num">${(mCal.ece * 100).toFixed(2)}%</td></tr>
      </tbody></table></div>`;
      const binsEl = document.getElementById("bins-table");
      binsEl.innerHTML = `<div class="table-wrap"><table><thead><tr><th>구간</th><th class="num">건수</th><th class="num">평균 예측</th><th class="num">실현율</th><th class="num">오차</th></tr></thead><tbody>
        ${m.binStats.map((b) => `<tr><td>${Math.round(b.lo * 100)}–${Math.round(b.hi * 100)}%</td><td class="num">${b.n}</td><td class="num">${b.n ? (b.pAvg * 100).toFixed(1) + "%" : "-"}</td><td class="num">${b.n ? (b.yAvg * 100).toFixed(1) + "%" : "-"}</td><td class="num">${b.n ? (b.gap * 100).toFixed(1) + "%p" : "-"}</td></tr>`).join("")}
      </tbody></table></div>`;
    } else {
      decomp.innerHTML = "";
      document.getElementById("bins-table").innerHTML = "";
    }

    document.getElementById("log-count").textContent = String(items.length);
    const tbody = document.getElementById("pred-tbody");
    tbody.innerHTML = items.map((r) => {
      const hasOut = r.outcome === 0 || r.outcome === 1;
      const brier = hasOut ? Math.pow(r.prob - r.outcome, 2).toFixed(4) : "-";
      const badge = r.outcome === 1 ? `<span class="badge good">실현</span>` : r.outcome === 0 ? `<span class="badge bad">미실현</span>` : `<span class="badge warn">미정</span>`;
      return `<tr>
        <td class="wrap">${esc(r.title)}</td>
        <td>${esc(r.category)}</td>
        <td class="num">${(r.prob * 100).toFixed(0)}%</td>
        <td>${badge}</td>
        <td class="num">${brier}</td>
        <td class="wrap muted">${esc(r.note || "")}</td>
        <td><button type="button" class="sm" data-toggle="${esc(r.id)}">결과 전환</button> <button type="button" class="sm danger" data-del="${esc(r.id)}">삭제</button></td>
      </tr>`;
    }).join("");
  }

  document.getElementById("p-prob").addEventListener("input", (e) => {
    document.getElementById("p-prob-label").textContent = `${e.target.value}%`;
  });
  document.getElementById("bin-count").addEventListener("change", render);

  document.getElementById("pred-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const outRaw = document.getElementById("p-outcome").value;
    items.unshift({
      id: "u" + Date.now(),
      title: document.getElementById("p-title").value.trim(),
      category: document.getElementById("p-cat").value,
      prob: Number(document.getElementById("p-prob").value) / 100,
      outcome: outRaw === "" ? null : Number(outRaw),
      note: document.getElementById("p-note").value.trim()
    });
    e.target.reset();
    document.getElementById("p-prob").value = "70";
    document.getElementById("p-prob-label").textContent = "70%";
    saveItems();
    render();
  });

  document.getElementById("pred-tbody").addEventListener("click", (e) => {
    const del = e.target.closest("[data-del]");
    if (del) {
      items = items.filter((r) => r.id !== del.dataset.del);
      saveItems(); render(); return;
    }
    const tog = e.target.closest("[data-toggle]");
    if (tog) {
      const it = items.find((r) => r.id === tog.dataset.toggle);
      if (it) {
        it.outcome = it.outcome === 1 ? 0 : (it.outcome === 0 ? null : 1);
        saveItems(); render();
      }
    }
  });

  document.getElementById("btn-load-demo").addEventListener("click", () => {
    items = DEMO_DATA.map((d) => ({ ...d }));
    saveItems(); render();
  });
  document.getElementById("btn-clear-all").addEventListener("click", () => {
    items = []; saveItems(); render();
  });

  function downloadFile(name, content, type) {
    const blob = new Blob([content], { type });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  document.getElementById("btn-export-json").addEventListener("click", () => {
    downloadFile("predictions.json", JSON.stringify(items.map((r) => ({
      title: r.title, category: r.category, probability: r.prob, outcome: r.outcome, note: r.note
    })), null, 2), "application/json");
  });
  document.getElementById("btn-export-csv").addEventListener("click", () => {
    const escCsv = (v) => `"${String(v ?? "").replaceAll('"', '""')}"`;
    const rows = [["title", "category", "probability", "outcome", "note"].join(",")];
    items.forEach((r) => rows.push([escCsv(r.title), escCsv(r.category), r.prob, r.outcome ?? "", escCsv(r.note)].join(",")));
    downloadFile("predictions.csv", rows.join("\n"), "text/csv;charset=utf-8");
  });
  document.getElementById("import-file").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || "");
        if (file.name.endsWith(".json")) {
          const parsed = JSON.parse(text);
          if (Array.isArray(parsed)) {
            items = parsed.map((r, i) => ({
              id: "i" + i + Date.now(),
              title: String(r.title || r.proposition || `예측 #${i + 1}`),
              category: String(r.category || "기타"),
              prob: Number(r.probability ?? r.prob ?? 0.5),
              outcome: r.outcome === 0 || r.outcome === 1 ? Number(r.outcome) : null,
              note: String(r.note || "")
            }));
          }
        } else {
          const lines = text.trim().split(/\r?\n/).slice(1);
          items = lines.filter(Boolean).map((ln, i) => {
            const cols = ln.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
            return {
              id: "c" + i + Date.now(),
              title: cols[0] || `예측 #${i + 1}`,
              category: cols[1] || "기타",
              prob: Math.max(0.01, Math.min(0.99, Number(cols[2]) || 0.5)),
              outcome: cols[3] === "0" || cols[3] === "1" ? Number(cols[3]) : null,
              note: cols[4] || ""
            };
          });
        }
        saveItems(); render();
      } catch (_) {}
    };
    reader.readAsText(file, "utf-8");
  });

  document.getElementById("theme-btn").addEventListener("click", (e) => {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    document.documentElement.setAttribute("data-theme", dark ? "light" : "dark");
    e.target.textContent = dark ? "다크" : "라이트";
  });

  render();
})();
