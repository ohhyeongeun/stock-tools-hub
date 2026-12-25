(() => {
  "use strict";
  const esc = (s) => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

  const FACTORS = [
    { key: "value", name: "Value (가치)", signals: "P/E, P/B, P/S, P/CF, EV/EBITDA", enh: "저퀄리티 페널티로 가치함정 회피" },
    { key: "growth", name: "Growth (성장)", signals: "Sales, OpInc, NetInc, EPS, ROE Growth", enh: "GARP (합리적 가격의 성장)" },
    { key: "quality", name: "Quality (퀄리티)", signals: "ROE, ROA, Debt/Equity, CFO/NI, Earnings Var", enh: "동적 퀄리티 개선 추세 (ΔQ)" },
    { key: "momentum", name: "Momentum (모멘텀)", signals: "12-1M Price, Sales, Earnings, Revision, RSI", enh: "변동성 관리 모멘텀" },
    { key: "dividend", name: "Dividend (배당)", signals: "Yield, Growth, Coverage, FCF/Div, Stability", enh: "고배당성향 컷 리스크 페널티" },
    { key: "lowvol", name: "Low Volatility (저변동)", signals: "Hist Vol, IVOL, Downside Vol, Beta, MDD", enh: "저변동성 이상현상 방어 틸트" },
    { key: "efficiency", name: "Efficiency (효율성)", signals: "Asset/Inv/Rec Turnover, WC, Op Leverage", enh: "DuPont ROE 분해" },
    { key: "analyst", name: "Analyst (애널리스트)", signals: "SUE, Revisions, Rec Changes, Dispersion, TP", enh: "PEAD (실적발표 후 드리프트)" },
    { key: "activity", name: "Activity (수급·활동)", signals: "Insider Buy, Short Int(inv), Inst Flow, Turn, Vol", enh: "스마트머니 수급 시그널" },
    { key: "size", name: "Size (규모)", signals: "Mkt Cap, Free Float, EV, Sales, Assets", enh: "ADV 유동성 제약 소형주 포착" }
  ];

  const UNIVERSE = [
    { ticker: "DEMO-01", sector: "반도체", s: { value: 0.2, growth: 1.6, quality: 1.4, momentum: 1.5, dividend: -0.4, lowvol: -0.5, efficiency: 1.1, analyst: 1.4, activity: 1.0, size: -0.6 } },
    { ticker: "DEMO-02", sector: "IT·플랫폼", s: { value: -0.3, growth: 1.4, quality: 1.5, momentum: 1.1, dividend: -0.7, lowvol: -0.2, efficiency: 1.3, analyst: 1.0, activity: 0.6, size: -0.8 } },
    { ticker: "DEMO-03", sector: "금융·은행", s: { value: 1.7, growth: 0.1, quality: 0.6, momentum: 0.4, dividend: 1.6, lowvol: 0.7, efficiency: 0.3, analyst: 0.2, activity: 0.5, size: 0.1 } },
    { ticker: "DEMO-04", sector: "헬스케어", s: { value: 0.1, growth: 0.8, quality: 1.2, momentum: 0.5, dividend: 0.5, lowvol: 1.3, efficiency: 0.8, analyst: 0.6, activity: 0.2, size: -0.2 } },
    { ticker: "DEMO-05", sector: "산업재", s: { value: 0.9, growth: 0.6, quality: 0.4, momentum: 0.9, dividend: 0.3, lowvol: 0.1, efficiency: 0.5, analyst: 0.7, activity: 0.8, size: 0.5 } },
    { ticker: "DEMO-06", sector: "필수소비재", s: { value: 0.4, growth: -0.2, quality: 1.0, momentum: -0.1, dividend: 1.3, lowvol: 1.6, efficiency: 0.6, analyst: 0.0, activity: 0.1, size: 0.2 } },
    { ticker: "DEMO-07", sector: "에너지", s: { value: 1.5, growth: -0.1, quality: 0.2, momentum: 0.3, dividend: 1.4, lowvol: -0.1, efficiency: 0.4, analyst: 0.1, activity: 0.3, size: 0.3 } },
    { ticker: "DEMO-08", sector: "소형성장", s: { value: -0.4, growth: 1.3, quality: -0.3, momentum: 1.2, dividend: -1.0, lowvol: -1.4, efficiency: 0.1, analyst: 0.8, activity: 1.2, size: 1.7 } },
    { ticker: "DEMO-09", sector: "통신·유틸", s: { value: 1.2, growth: -0.5, quality: 0.5, momentum: -0.3, dividend: 1.7, lowvol: 1.5, efficiency: 0.0, analyst: -0.2, activity: 0.0, size: 0.4 } },
    { ticker: "DEMO-10", sector: "자동차", s: { value: 1.6, growth: 0.5, quality: 0.7, momentum: 0.6, dividend: 1.0, lowvol: 0.3, efficiency: 0.9, analyst: 0.5, activity: 0.7, size: 0.0 } },
    { ticker: "DEMO-11", sector: "소프트웨어", s: { value: -0.9, growth: 1.7, quality: 1.1, momentum: 1.0, dividend: -1.1, lowvol: -0.7, efficiency: 1.0, analyst: 0.9, activity: 0.4, size: 0.2 } },
    { ticker: "DEMO-12", sector: "소재·화학", s: { value: 1.1, growth: -0.3, quality: -0.4, momentum: -0.6, dividend: 0.4, lowvol: -0.4, efficiency: -0.2, analyst: -0.5, activity: -0.4, size: 0.9 } }
  ];

  const REGIMES = {
    balanced: { value: 15, growth: 15, quality: 20, momentum: 15, dividend: 10, lowvol: 10, efficiency: 5, analyst: 5, activity: 3, size: 2 },
    recovery: { value: 25, growth: 10, quality: 10, momentum: 10, dividend: 5, lowvol: 5, efficiency: 5, analyst: 5, activity: 5, size: 20 },
    expansion: { value: 5, growth: 25, quality: 15, momentum: 25, dividend: 0, lowvol: 0, efficiency: 10, analyst: 10, activity: 10, size: 0 },
    contraction: { value: 10, growth: 0, quality: 30, momentum: 0, dividend: 20, lowvol: 25, efficiency: 10, analyst: 5, activity: 0, size: 0 }
  };

  let weights = { ...REGIMES.balanced };
  let lastRanked = [];

  function buildSliders() {
    document.getElementById("weight-sliders").innerHTML = FACTORS.map((f) => `
      <label class="field">${esc(f.name)}: <span id="wv-${f.key}">${weights[f.key]}</span>
        <input type="range" min="0" max="40" step="1" value="${weights[f.key]}" data-fkey="${f.key}" />
      </label>
    `).join("");
  }

  function render() {
    const sumW = Object.values(weights).reduce((a, b) => a + b, 0) || 1;
    const norm = {};
    FACTORS.forEach((f) => {
      norm[f.key] = weights[f.key] / sumW;
      const el = document.getElementById(`wv-${f.key}`);
      if (el) el.textContent = `${(norm[f.key] * 100).toFixed(0)}%`;
    });

    lastRanked = UNIVERSE.map((u) => {
      const score = FACTORS.reduce((acc, f) => acc + norm[f.key] * u.s[f.key], 0);
      return { ...u, score };
    }).sort((a, b) => b.score - a.score);

    const activeFactors = FACTORS.filter((f) => weights[f.key] > 0).length;
    document.getElementById("qf-kpis").innerHTML = `
      <div class="kpi"><span class="kpi-label">활성 팩터 스타일</span><span class="kpi-val">${activeFactors} / 10</span></div>
      <div class="kpi"><span class="kpi-label">Top 1 종목</span><span class="kpi-val">${esc(lastRanked[0].ticker)}</span><span class="kpi-sub">점수 ${lastRanked[0].score.toFixed(3)}</span></div>
      <div class="kpi"><span class="kpi-label">Top 3 평균 점수</span><span class="kpi-val">${((lastRanked[0].score + lastRanked[1].score + lastRanked[2].score) / 3).toFixed(3)}</span></div>
      <div class="kpi"><span class="kpi-label">Bottom 3 평균</span><span class="kpi-val">${((lastRanked[9].score + lastRanked[10].score + lastRanked[11].score) / 3).toFixed(3)}</span></div>
    `;

    document.getElementById("rank-table").innerHTML = `<table><thead><tr><th>순위</th><th>종목(데모)</th><th>섹터</th><th class="num">합성 Z점수</th><th class="num">Value</th><th class="num">Growth</th><th class="num">Quality</th><th class="num">Mom</th><th class="num">LowVol</th></tr></thead><tbody>
      ${lastRanked.map((r, i) => `<tr>
        <td>${i + 1}</td>
        <td><strong>${esc(r.ticker)}</strong></td>
        <td>${esc(r.sector)}</td>
        <td class="num" style="font-weight:700;color:${r.score >= 0.4 ? "var(--good)" : r.score <= -0.2 ? "var(--bad)" : "var(--text)"};">${r.score >= 0 ? "+" : ""}${r.score.toFixed(3)}</td>
        <td class="num">${r.s.value.toFixed(1)}</td>
        <td class="num">${r.s.growth.toFixed(1)}</td>
        <td class="num">${r.s.quality.toFixed(1)}</td>
        <td class="num">${r.s.momentum.toFixed(1)}</td>
        <td class="num">${r.s.lowvol.toFixed(1)}</td>
      </tr>`).join("")}
    </tbody></table>`;
  }

  document.getElementById("catalog-tbody").innerHTML = FACTORS.map((f, i) => `<tr>
    <td>${i + 1}</td><td><strong>${esc(f.name)}</strong></td><td class="wrap">${esc(f.signals)}</td><td class="wrap">${esc(f.enh)}</td>
  </tr>`).join("");

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".panel").forEach((p) => { p.hidden = p.id !== `tab-${btn.dataset.tab}`; });
    });
  });
  document.getElementById("weight-sliders").addEventListener("input", (e) => {
    const k = e.target.dataset.fkey;
    if (!k) return;
    weights[k] = Number(e.target.value);
    render();
  });
  document.querySelectorAll("[data-regime]").forEach((btn) => {
    btn.addEventListener("click", () => {
      weights = { ...REGIMES[btn.dataset.regime] };
      FACTORS.forEach((f) => {
        const sl = document.querySelector(`[data-fkey="${f.key}"]`);
        if (sl) sl.value = String(weights[f.key]);
      });
      render();
    });
  });
  document.getElementById("btn-export-csv").addEventListener("click", () => {
    const rows = [["rank", "ticker", "sector", "composite_score"].join(",")];
    lastRanked.forEach((r, i) => rows.push([i + 1, r.ticker, r.sector, r.score.toFixed(4)].join(",")));
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "quantfactor_ranking.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  document.getElementById("theme-btn").addEventListener("click", (e) => {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    document.documentElement.setAttribute("data-theme", dark ? "light" : "dark");
    e.target.textContent = dark ? "다크" : "라이트";
  });

  buildSliders();
  render();
})();
