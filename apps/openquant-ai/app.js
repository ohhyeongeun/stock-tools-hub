(() => {
  "use strict";
  const esc = (s) => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function randn(rng) { return Math.sqrt(-2 * Math.log(Math.max(1e-12, rng()))) * Math.cos(2 * Math.PI * rng()); }
  const mean = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
  const std = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) * (v - m), 0) / Math.max(1, a.length - 1)); };

  function makeDemoMarket() {
    const rng = mulberry32(2026);
    const cols = ["SPY", "QQQ", "TLT", "GLD", "EEM", "VNQ"];
    const baseMu = [0.00042, 0.00056, 0.00016, 0.00028, 0.00030, 0.00032];
    const baseVol = [0.010, 0.014, 0.008, 0.009, 0.013, 0.012];
    const prices = cols.map(() => [100]);
    for (let t = 1; t < 504; t++) {
      const crisis = t > 220 && t < 290;
      const mkt = randn(rng);
      const bond = randn(rng);
      cols.forEach((_, j) => {
        const isSafe = j === 2 || j === 3;
        const drift = crisis ? (isSafe ? baseMu[j] * 2.0 : -0.0018) : baseMu[j];
        const v = crisis ? baseVol[j] * (isSafe ? 1.2 : 1.7) : baseVol[j];
        const shock = isSafe ? (-0.25 * mkt + 0.75 * bond + 0.6 * randn(rng)) : (0.72 * mkt + 0.69 * randn(rng));
        prices[j].push(prices[j][t - 1] * (1 + drift + v * shock));
      });
    }
    return { cols, prices };
  }

  let market = makeDemoMarket();

  function computeWeights(name, rets, t) {
    const n = rets.length;
    const win = Math.min(60, t);
    const slice = rets.map((r) => r.slice(Math.max(0, t - win), t));
    const vols = slice.map((r) => Math.max(1e-4, std(r)));
    const moms = slice.map((r) => r.reduce((s, v) => s + v, 0));

    if (name === "equal_weight") return Array(n).fill(1 / n);
    if (name === "inverse_vol" || name === "risk_parity") {
      const inv = vols.map((v) => 1 / (name === "risk_parity" ? v * 1.15 : v));
      const s = inv.reduce((a, b) => a + b, 0);
      return inv.map((x) => x / s);
    }
    if (name === "momentum") {
      const pos = moms.map((m) => Math.max(0.01, m + 0.05));
      const s = pos.reduce((a, b) => a + b, 0);
      return pos.map((x) => x / s);
    }
    if (name === "mean_reversion") {
      const pos = moms.map((m) => Math.max(0.01, -m + 0.05));
      const s = pos.reduce((a, b) => a + b, 0);
      return pos.map((x) => x / s);
    }
    const avgVol = mean(vols);
    if (avgVol > 0.014) {
      const def = vols.map((v, i) => ((i === 2 || i === 3) ? 2.5 : 0.7) / v);
      const s = def.reduce((a, b) => a + b, 0);
      return def.map((x) => x / s);
    }
    const grow = moms.map((m, i) => Math.max(0.02, m + 0.04) / vols[i]);
    const s = grow.reduce((a, b) => a + b, 0);
    return grow.map((x) => x / s);
  }

  function runBacktest(name, rebalEvery, bps) {
    const rets = market.prices.map((arr) => arr.slice(1).map((v, t) => v / arr[t] - 1));
    const n = rets.length, T = rets[0].length, warm = Math.min(60, Math.floor(T / 4));
    let w = Array(n).fill(1 / n);
    let eq = 1, bmEq = 1, peak = 1;
    const eqC = [1], bmC = [1], ddC = [0], pr = [];
    for (let t = warm; t < T; t++) {
      if ((t - warm) % rebalEvery === 0) {
        const nw = computeWeights(name, rets, t);
        const turn = w.reduce((s, v, i) => s + Math.abs(v - nw[i]), 0) / 2;
        const cost = turn * (bps / 10000);
        w = nw;
        let r = -cost;
        for (let i = 0; i < n; i++) r += w[i] * rets[i][t];
        pr.push(r);
        eq *= 1 + r;
      } else {
        let r = 0;
        for (let i = 0; i < n; i++) r += w[i] * rets[i][t];
        pr.push(r);
        eq *= 1 + r;
        const d = Math.max(1e-8, 1 + r);
        w = w.map((v, i) => (v * (1 + rets[i][t])) / d);
      }
      const bmr = mean(rets.map((arr) => arr[t]));
      bmEq *= 1 + bmr;
      if (eq > peak) peak = eq;
      eqC.push(eq); bmC.push(bmEq); ddC.push(eq / peak - 1);
    }
    const len = pr.length;
    const cagr = Math.pow(eq, 252 / len) - 1;
    const vol = std(pr) * Math.sqrt(252);
    const sharpe = (cagr - 0.03) / (vol || 1);
    const mdd = Math.min(...ddC);
    const calmar = cagr / (Math.abs(mdd) || 1e-6);
    const sorted = pr.slice().sort((a, b) => a - b);
    const idx = Math.floor(sorted.length * 0.05);
    const var95 = -sorted[idx];
    const cvar95 = -mean(sorted.slice(0, Math.max(1, idx)));
    return { name, cagr, vol, sharpe, mdd, calmar, var95, cvar95, eqC, bmC, ddC, lastW: w };
  }

  function drawLine(id, list, pct) {
    const W = 520, H = 215, pad = { l: 46, r: 12, t: 12, b: 22 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    const all = list.flatMap((s) => s.data);
    let lo = Math.min(...all), hi = Math.max(...all);
    if (hi - lo < 1e-6) { hi += 0.1; lo -= 0.1; }
    const sx = (i, n) => pad.l + (i / Math.max(1, n - 1)) * pw;
    const sy = (v) => pad.t + (1 - (v - lo) / (hi - lo)) * ph;
    let g = "";
    for (let k = 0; k <= 4; k++) {
      const v = lo + ((hi - lo) * k) / 4;
      g += `<line x1="${pad.l}" y1="${sy(v)}" x2="${W - pad.r}" y2="${sy(v)}" stroke="var(--border)" stroke-dasharray="3,3" />`;
      g += `<text x="${pad.l - 5}" y="${sy(v) + 4}" font-size="10" text-anchor="end" fill="var(--text-soft)">${pct ? (v * 100).toFixed(0) + "%" : v.toFixed(2)}</text>`;
    }
    const lines = list.map((s) => `<polyline points="${s.data.map((v, i) => `${sx(i, s.data.length).toFixed(1)},${sy(v).toFixed(1)}`).join(" ")}" fill="none" stroke="${s.color}" stroke-width="${s.w || 2}" ${s.d ? `stroke-dasharray="${s.d}"` : ""} />`).join("");
    document.getElementById(id).innerHTML = `<svg viewBox="0 0 ${W} ${H}">${g}${lines}</svg>`;
  }

  function renderAll() {
    const strat = document.getElementById("strategy").value;
    const rebal = Number(document.getElementById("rebal").value);
    const bps = Number(document.getElementById("in-bps").value);
    document.getElementById("v-bps").textContent = `${bps} bps`;

    const allStrats = ["equal_weight", "inverse_vol", "risk_parity", "momentum", "mean_reversion", "regime_adaptive"];
    const results = allStrats.map((s) => runBacktest(s, rebal, bps));
    const cur = results.find((r) => r.name === strat) || results[0];

    document.getElementById("bt-kpis").innerHTML = `
      <div class="kpi"><span class="kpi-label">CAGR</span><span class="kpi-val">${(cur.cagr * 100).toFixed(2)}%</span></div>
      <div class="kpi"><span class="kpi-label">연 변동성</span><span class="kpi-val">${(cur.vol * 100).toFixed(2)}%</span></div>
      <div class="kpi"><span class="kpi-label">Sharpe Ratio</span><span class="kpi-val">${cur.sharpe.toFixed(2)}</span></div>
      <div class="kpi"><span class="kpi-label">MDD</span><span class="kpi-val">${(cur.mdd * 100).toFixed(2)}%</span></div>
      <div class="kpi"><span class="kpi-label">Calmar Ratio</span><span class="kpi-val">${cur.calmar.toFixed(2)}</span></div>
      <div class="kpi"><span class="kpi-label">VaR / CVaR (95%)</span><span class="kpi-val">${(cur.var95 * 100).toFixed(2)}%</span><span class="kpi-sub">CVaR ${(cur.cvar95 * 100).toFixed(2)}%</span></div>
    `;
    drawLine("eq-chart", [{ data: cur.eqC, color: "var(--accent)", w: 2.3 }, { data: cur.bmC, color: "var(--text-soft)", w: 1.5, d: "4,3" }], false);
    drawLine("dd-chart", [{ data: cur.ddC, color: "#dc2626", w: 2 }], true);

    document.getElementById("cmp-table").innerHTML = `<table><thead><tr><th>전략</th><th class="num">CAGR</th><th class="num">변동성</th><th class="num">Sharpe</th><th class="num">MDD</th><th class="num">CVaR(95%)</th></tr></thead><tbody>
      ${results.map((r) => `<tr><td><strong>${esc(r.name)}</strong>${r.name === strat ? ` <span class="badge good">선택</span>` : ""}</td><td class="num">${(r.cagr * 100).toFixed(2)}%</td><td class="num">${(r.vol * 100).toFixed(2)}%</td><td class="num">${r.sharpe.toFixed(2)}</td><td class="num">${(r.mdd * 100).toFixed(2)}%</td><td class="num">${(r.cvar95 * 100).toFixed(2)}%</td></tr>`).join("")}
    </tbody></table>`;

    const scenarios = [
      ["2008 금융위기 (GFC)", [-0.38, -0.42, 0.18, 0.05, -0.52, -0.45]],
      ["2022 금리 급등 충격", [-0.19, -0.33, -0.31, -0.01, -0.22, -0.26]],
      ["스태그플레이션", [-0.18, -0.24, -0.16, 0.18, -0.20, -0.15]],
      ["유동성 경색", [-0.25, -0.29, -0.08, -0.06, -0.35, -0.32]]
    ];
    document.getElementById("stress-table").innerHTML = `<table><thead><tr><th>시나리오</th><th class="num">포트폴리오 예상 손익</th><th>주요 충격 요인</th></tr></thead><tbody>
      ${scenarios.map(([nm, sh]) => {
        const pnl = cur.lastW.reduce((s, w, i) => s + w * (sh[i % sh.length]), 0);
        return `<tr><td><strong>${esc(nm)}</strong></td><td class="num" style="color:${pnl < 0 ? "var(--bad)" : "var(--good)"};font-weight:700;">${pnl >= 0 ? "+" : ""}${(pnl * 100).toFixed(2)}%</td><td class="muted">${market.cols.slice(0, 6).map((c, i) => `${esc(c)} ${(sh[i % sh.length] * 100).toFixed(0)}%`).join(", ")}</td></tr>`;
      }).join("")}
    </tbody></table>`;
  }

  const POS_WORDS = ["호실적", "상승", "급등", "확대", "성장", "최대", "상향", "강세", "돌파", "회복", "개선", "수혜", "strong", "beat", "record", "surge", "rally", "growth", "upgrade", "profit", "bullish", "gain"];
  const NEG_WORDS = ["급락", "하락", "침체", "공포", "우려", "적자", "축소", "하향", "약세", "부진", "리스크", "충격", "위기", "crash", "miss", "drop", "loss", "recession", "downgrade", "bearish", "risk", "fear"];

  function runSentiment() {
    const text = document.getElementById("sent-input").value.toLowerCase();
    const posHits = POS_WORDS.filter((w) => text.includes(w));
    const negHits = NEG_WORDS.filter((w) => text.includes(w));
    const raw = posHits.length - negHits.length;
    const score = raw / Math.max(1, posHits.length + negHits.length);
    const label = score > 0.2 ? "긍정 (Bullish)" : score < -0.2 ? "부정 (Bearish)" : "중립 (Neutral)";
    const bCls = score > 0.2 ? "good" : score < -0.2 ? "bad" : "warn";
    document.getElementById("sent-kpis").innerHTML = `
      <div class="kpi"><span class="kpi-label">감성 점수 (-1 ~ +1)</span><span class="kpi-val">${score >= 0 ? "+" : ""}${score.toFixed(3)}</span></div>
      <div class="kpi"><span class="kpi-label">판정</span><span class="kpi-val"><span class="badge ${bCls}">${label}</span></span></div>
      <div class="kpi"><span class="kpi-label">긍정 / 부정 키워드</span><span class="kpi-val">${posHits.length} / ${negHits.length}</span></div>
    `;
    document.getElementById("sent-tokens").innerHTML = `매칭 긍정: ${esc(posHits.join(", ") || "없음")} · 매칭 부정: ${esc(negHits.join(", ") || "없음")}`;
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".panel").forEach((p) => { p.hidden = p.id !== `tab-${btn.dataset.tab}`; });
    });
  });
  ["strategy", "rebal", "in-bps"].forEach((id) => document.getElementById(id).addEventListener("input", renderAll));
  document.getElementById("btn-run-bt").addEventListener("click", renderAll);
  document.getElementById("btn-reset-demo").addEventListener("click", () => { market = makeDemoMarket(); renderAll(); });
  document.getElementById("csv-file").addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const lines = String(reader.result || "").trim().split(/\r?\n/).filter(Boolean);
      if (lines.length < 20) return;
      const cols = lines[0].split(",").slice(1).map((s) => s.trim());
      const prices = cols.map(() => []);
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(",").slice(1);
        cols.forEach((_, j) => prices[j].push(Number(parts[j])));
      }
      market = { cols, prices };
      renderAll();
    };
    reader.readAsText(f, "utf-8");
  });
  document.getElementById("btn-sent").addEventListener("click", runSentiment);
  document.querySelectorAll("[data-sample]").forEach((b) => b.addEventListener("click", () => {
    document.getElementById("sent-input").value = b.dataset.sample;
    runSentiment();
  }));
  document.getElementById("theme-btn").addEventListener("click", (e) => {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    document.documentElement.setAttribute("data-theme", dark ? "light" : "dark");
    e.target.textContent = dark ? "다크" : "라이트";
  });

  renderAll();
  runSentiment();
})();
