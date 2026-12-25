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
  function randn(rng) {
    return Math.sqrt(-2 * Math.log(Math.max(1e-12, rng()))) * Math.cos(2 * Math.PI * rng());
  }

  function generateDemo() {
    const rng = mulberry32(42);
    const cols = ["KR_STOCK", "US_STOCK", "BOND", "GOLD", "BENCH"];
    const mu = [0.00032, 0.00048, 0.00014, 0.00024, 0.00035];
    const vol = [0.0135, 0.0115, 0.0042, 0.0085, 0.0102];
    const T = 504;
    const prices = cols.map(() => [100]);
    const dates = ["2024-01-02"];
    const dt = new Date(2024, 0, 2);
    for (let t = 1; t < T; t++) {
      dt.setDate(dt.getDate() + (dt.getDay() === 5 ? 3 : 1));
      dates.push(dt.toISOString().slice(0, 10));
      const mkt = randn(rng);
      const safe = randn(rng);
      const shocks = [
        0.65 * mkt + 0.76 * randn(rng),
        0.78 * mkt + 0.62 * randn(rng),
        -0.25 * mkt + 0.7 * safe + 0.66 * randn(rng),
        0.10 * mkt + 0.55 * safe + 0.83 * randn(rng),
        0.92 * mkt + 0.39 * randn(rng)
      ];
      for (let j = 0; j < cols.length; j++) {
        const r = mu[j] + vol[j] * shocks[j];
        prices[j].push(prices[j][t - 1] * (1 + r));
      }
    }
    return { dates, cols, prices, currentW: { KR_STOCK: 0.35, US_STOCK: 0.35, BOND: 0.20, GOLD: 0.10 } };
  }

  let data = generateDemo();
  let lastReportMd = "";

  function mean(arr) { return arr.reduce((a, b) => a + b, 0) / (arr.length || 1); }
  function std(arr) {
    const m = mean(arr);
    return Math.sqrt(arr.reduce((a, b) => a + (b - m) * (b - m), 0) / Math.max(1, arr.length - 1));
  }
  function covMatrix(rets, shrink) {
    const n = rets.length, T = rets[0].length;
    const ms = rets.map(mean);
    const cov = Array.from({ length: n }, () => Array(n).fill(0));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        let s = 0;
        for (let t = 0; t < T; t++) s += (rets[i][t] - ms[i]) * (rets[j][t] - ms[j]);
        cov[i][j] = (s / Math.max(1, T - 1)) * 252;
      }
    }
    const avgVar = mean(cov.map((r, i) => r[i]));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const target = i === j ? avgVar : 0;
        cov[i][j] = (1 - shrink) * cov[i][j] + shrink * target;
      }
    }
    return cov;
  }
  function matVec(M, v) { return M.map((row) => row.reduce((a, x, j) => a + x * v[j], 0)); }
  function dot(a, b) { return a.reduce((s, x, i) => s + x * b[i], 0); }
  function projectSimplexBox(w, cap) {
    let x = w.map((v) => Math.max(0, Math.min(cap, v)));
    for (let k = 0; k < 20; k++) {
      const s = x.reduce((a, b) => a + b, 0);
      if (Math.abs(s - 1) < 1e-9) break;
      if (s < 1) {
        const free = x.map((v, i) => (v < cap - 1e-9 ? i : -1)).filter((i) => i >= 0);
        if (!free.length) break;
        const add = (1 - s) / free.length;
        free.forEach((i) => { x[i] = Math.min(cap, x[i] + add); });
      } else {
        const free = x.map((v, i) => (v > 1e-9 ? i : -1)).filter((i) => i >= 0);
        if (!free.length) break;
        const sub = (s - 1) / free.length;
        free.forEach((i) => { x[i] = Math.max(0, x[i] - sub); });
      }
    }
    const s = x.reduce((a, b) => a + b, 0) || 1;
    return x.map((v) => v / s);
  }

  function optimizeWeights(strat, rets, cov, annMu, rf, cap, curW) {
    const n = rets.length;
    if (strat === "current") return projectSimplexBox(curW, 1.0);
    if (strat === "equal") return projectSimplexBox(Array(n).fill(1 / n), cap);
    if (strat === "min_variance") {
      let w = Array(n).fill(1 / n);
      const lr = 0.25;
      for (let k = 0; k < 350; k++) {
        const g = matVec(cov, w);
        w = projectSimplexBox(w.map((v, i) => v - lr * g[i]), cap);
      }
      return w;
    }
    if (strat === "risk_parity") {
      let w = Array(n).fill(1 / n);
      for (let k = 0; k < 250; k++) {
        const cw = matVec(cov, w);
        const portV = Math.max(1e-10, dot(w, cw));
        const rc = w.map((v, i) => (v * cw[i]) / portV);
        w = w.map((v, i) => v * Math.pow((1 / n) / Math.max(1e-6, rc[i]), 0.35));
        w = projectSimplexBox(w, cap);
      }
      return w;
    }
    let w = Array(n).fill(1 / n);
    for (let k = 0; k < 300; k++) {
      const cw = matVec(cov, w);
      const pv = Math.max(1e-8, dot(w, cw));
      const pvol = Math.sqrt(pv);
      const ex = dot(w, annMu) - rf;
      const g = annMu.map((m, i) => (m - rf) / pvol - (ex * cw[i]) / (pv * pvol));
      w = projectSimplexBox(w.map((v, i) => v + 0.08 * g[i]), cap);
    }
    return w;
  }

  function backtest(rets, bmRets, targetW, rebalEvery, costBps) {
    const n = rets.length, T = rets[0].length;
    let w = targetW.slice();
    const portR = [];
    let eq = 1, bmEq = 1, peak = 1;
    const eqCurve = [1], bmCurve = [1], ddCurve = [0];
    let totalTurn = 0;
    for (let t = 0; t < T; t++) {
      let r = 0;
      for (let i = 0; i < n; i++) r += w[i] * rets[i][t];
      if (t > 0 && t % rebalEvery === 0) {
        const turn = w.reduce((s, v, i) => s + Math.abs(v - targetW[i]), 0) / 2;
        totalTurn += turn;
        r -= turn * (costBps / 10000);
        w = targetW.slice();
      } else {
        const denom = Math.max(1e-8, 1 + r);
        w = w.map((v, i) => (v * (1 + rets[i][t])) / denom);
      }
      portR.push(r);
      eq *= 1 + r;
      bmEq *= 1 + (bmRets[t] || 0);
      if (eq > peak) peak = eq;
      eqCurve.push(eq);
      bmCurve.push(bmEq);
      ddCurve.push(eq / peak - 1);
    }
    return { portR, eqCurve, bmCurve, ddCurve, totalTurn };
  }

  function drawLineChart(elId, seriesList, isPct = false) {
    const W = 520, H = 220, pad = { l: 46, r: 12, t: 12, b: 22 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    const all = seriesList.flatMap((s) => s.data);
    let minY = Math.min(...all), maxY = Math.max(...all);
    if (maxY - minY < 1e-6) { maxY += 0.1; minY -= 0.1; }
    const sx = (i, len) => pad.l + (i / Math.max(1, len - 1)) * pw;
    const sy = (v) => pad.t + (1 - (v - minY) / (maxY - minY)) * ph;

    let grid = "";
    for (let k = 0; k <= 4; k++) {
      const v = minY + ((maxY - minY) * k) / 4;
      grid += `<line x1="${pad.l}" y1="${sy(v)}" x2="${W - pad.r}" y2="${sy(v)}" stroke="var(--border)" stroke-dasharray="3,3" />`;
      grid += `<text x="${pad.l - 5}" y="${sy(v) + 4}" font-size="10" text-anchor="end" fill="var(--text-soft)">${isPct ? (v * 100).toFixed(0) + "%" : v.toFixed(2)}</text>`;
    }
    const paths = seriesList.map((s) => {
      const pts = s.data.map((v, i) => `${sx(i, s.data.length).toFixed(1)},${sy(v).toFixed(1)}`).join(" ");
      return `<polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2}" ${s.dash ? `stroke-dasharray="${s.dash}"` : ""} />`;
    }).join("");
    document.getElementById(elId).innerHTML = `<svg viewBox="0 0 ${W} ${H}">${grid}${paths}</svg>`;
  }

  function populateBm() {
    const sel = document.getElementById("bm-col");
    sel.innerHTML = data.cols.map((c) => `<option value="${esc(c)}" ${c === "BENCH" ? "selected" : ""}>${esc(c)}</option>`).join("");
  }

  function run() {
    const rf = Number(document.getElementById("in-rf").value) / 100;
    const shrink = Number(document.getElementById("in-sh").value);
    const costBps = Number(document.getElementById("in-cost").value);
    const cap = Number(document.getElementById("in-cap").value) / 100;
    const strat = document.getElementById("opt-strategy").value;
    const rebalEvery = Number(document.getElementById("rebal-freq").value);
    const bmCol = document.getElementById("bm-col").value;

    document.getElementById("v-rf").textContent = `${(rf * 100).toFixed(2)}%`;
    document.getElementById("v-sh").textContent = shrink.toFixed(2);
    document.getElementById("v-cost").textContent = `${costBps} bps`;
    document.getElementById("v-cap").textContent = `${(cap * 100).toFixed(0)}%`;

    const bmIdx = Math.max(0, data.cols.indexOf(bmCol));
    const assetIdx = data.cols.map((_, i) => i).filter((i) => i !== bmIdx);
    const assetNames = assetIdx.map((i) => data.cols[i]);

    const allRets = data.prices.map((arr) => arr.slice(1).map((v, t) => v / arr[t] - 1));
    const rets = assetIdx.map((i) => allRets[i]);
    const bmRets = allRets[bmIdx];
    const cov = covMatrix(rets, shrink);
    const annMu = rets.map((r) => mean(r) * 252);

    const curW = assetNames.map((name) => data.currentW?.[name] ?? (1 / assetNames.length));
    const w = optimizeWeights(strat, rets, cov, annMu, rf, cap, curW);
    const bt = backtest(rets, bmRets, w, rebalEvery, costBps);

    const T = bt.portR.length;
    const totalRet = bt.eqCurve[T] - 1;
    const cagr = Math.pow(bt.eqCurve[T], 252 / T) - 1;
    const vol = std(bt.portR) * Math.sqrt(252);
    const sharpe = (cagr - rf) / (vol || 1);
    const downR = bt.portR.filter((r) => r < 0);
    const downVol = std(downR) * Math.sqrt(252);
    const sortino = (cagr - rf) / (downVol || 1);
    const mdd = Math.min(...bt.ddCurve);

    const sortedR = bt.portR.slice().sort((a, b) => a - b);
    const idx95 = Math.floor(sortedR.length * 0.05);
    const var95 = -sortedR[idx95];
    const cvar95 = -mean(sortedR.slice(0, Math.max(1, idx95)));

    const bmMean = mean(bmRets), pMean = mean(bt.portR);
    let covBm = 0, varBm = 0;
    for (let t = 0; t < T; t++) {
      covBm += (bt.portR[t] - pMean) * (bmRets[t] - bmMean);
      varBm += (bmRets[t] - bmMean) * (bmRets[t] - bmMean);
    }
    const beta = covBm / (varBm || 1e-10);
    const bmCagr = Math.pow(bt.bmCurve[T], 252 / T) - 1;
    const alpha = cagr - (rf + beta * (bmCagr - rf));
    const diffR = bt.portR.map((r, t) => r - bmRets[t]);
    const te = std(diffR) * Math.sqrt(252);
    const ir = (cagr - bmCagr) / (te || 1e-10);
    const hhi = w.reduce((s, v) => s + v * v, 0);
    const effN = 1 / (hhi || 1);

    const cw = matVec(cov, w);
    const portVar = Math.max(1e-10, dot(w, cw));
    const rc = w.map((v, i) => (v * cw[i]) / portVar);

    document.getElementById("kpi-grid").innerHTML = `
      <div class="kpi"><span class="kpi-label">CAGR / 총수익률</span><span class="kpi-val">${(cagr * 100).toFixed(2)}%</span><span class="kpi-sub">총 ${(totalRet * 100).toFixed(1)}%</span></div>
      <div class="kpi"><span class="kpi-label">연 변동성</span><span class="kpi-val">${(vol * 100).toFixed(2)}%</span><span class="kpi-sub">MDD ${(mdd * 100).toFixed(2)}%</span></div>
      <div class="kpi"><span class="kpi-label">Sharpe / Sortino</span><span class="kpi-val">${sharpe.toFixed(2)}</span><span class="kpi-sub">Sortino ${sortino.toFixed(2)}</span></div>
      <div class="kpi"><span class="kpi-label">VaR / CVaR (95%)</span><span class="kpi-val">${(var95 * 100).toFixed(2)}%</span><span class="kpi-sub">CVaR ${(cvar95 * 100).toFixed(2)}%</span></div>
      <div class="kpi"><span class="kpi-label">Beta / Alpha</span><span class="kpi-val">${beta.toFixed(2)}</span><span class="kpi-sub">Alpha ${(alpha * 100).toFixed(2)}%</span></div>
      <div class="kpi"><span class="kpi-label">HHI / 유효자산수</span><span class="kpi-val">${effN.toFixed(2)}</span><span class="kpi-sub">HHI ${hhi.toFixed(3)} · IR ${ir.toFixed(2)}</span></div>
    `;

    drawLineChart("eq-chart", [
      { data: bt.eqCurve, color: "var(--accent)", width: 2.3 },
      { data: bt.bmCurve, color: "var(--text-soft)", width: 1.6, dash: "4,3" }
    ], false);
    drawLineChart("dd-chart", [{ data: bt.ddCurve, color: "#dc2626", width: 2.0 }], true);

    document.getElementById("weights-table").innerHTML = `<table><thead><tr><th>자산</th><th class="num">최적/적용 비중</th><th class="num">리스크 기여(%)</th><th class="num">연 기대수익</th></tr></thead><tbody>
      ${assetNames.map((nm, i) => `<tr><td><strong>${esc(nm)}</strong></td><td class="num">${(w[i] * 100).toFixed(1)}%</td><td class="num">${(rc[i] * 100).toFixed(1)}%</td><td class="num">${(annMu[i] * 100).toFixed(1)}%</td></tr>`).join("")}
    </tbody></table>`;

    const stds = rets.map((r) => std(r) * Math.sqrt(252));
    let corrHtml = `<table><thead><tr><th>자산</th>${assetNames.map((nm) => `<th class="num">${esc(nm)}</th>`).join("")}</tr></thead><tbody>`;
    assetNames.forEach((nm, i) => {
      corrHtml += `<tr><td><strong>${esc(nm)}</strong></td>${assetNames.map((_, j) => {
        const c = cov[i][j] / Math.max(1e-10, stds[i] * stds[j]);
        const bg = i === j ? "var(--accent-soft)" : c > 0.5 ? "rgba(239,68,68,.12)" : c < 0 ? "rgba(34,197,94,.12)" : "transparent";
        return `<td class="num" style="background:${bg}">${c.toFixed(2)}</td>`;
      }).join("")}</tr>`;
    });
    corrHtml += `</tbody></table>`;
    document.getElementById("corr-table").innerHTML = corrHtml;

    lastReportMd = `# Quant Portfolio Audit Report\n\n- Strategy: \`${strat}\`\n- Benchmark: \`${bmCol}\`\n- CAGR: ${(cagr * 100).toFixed(2)}%\n- Volatility: ${(vol * 100).toFixed(2)}%\n- Sharpe: ${sharpe.toFixed(3)} | Sortino: ${sortino.toFixed(3)}\n- Max Drawdown: ${(mdd * 100).toFixed(2)}%\n- Historical VaR(95%): ${(var95 * 100).toFixed(2)}% | CVaR(95%): ${(cvar95 * 100).toFixed(2)}%\n- Beta: ${beta.toFixed(3)} | Alpha: ${(alpha * 100).toFixed(2)}% | IR: ${ir.toFixed(3)}\n- HHI: ${hhi.toFixed(3)} | Effective N: ${effN.toFixed(2)}\n\n## Weights & Risk Contributions\n` +
      assetNames.map((nm, i) => `- ${nm}: weight ${(w[i] * 100).toFixed(2)}%, RC ${(rc[i] * 100).toFixed(2)}%`).join("\n");
  }

  document.getElementById("prices-file").addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const lines = String(reader.result || "").trim().split(/\r?\n/).filter(Boolean);
      if (lines.length < 10) return;
      const headers = lines[0].split(",").map((s) => s.trim());
      const cols = headers.slice(1);
      const dates = [];
      const prices = cols.map(() => []);
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(",").map((s) => s.trim());
        dates.push(parts[0]);
        cols.forEach((_, j) => prices[j].push(Number(parts[j + 1])));
      }
      data = { dates, cols, prices, currentW: {} };
      populateBm();
      run();
    };
    reader.readAsText(f, "utf-8");
  });

  ["in-rf", "in-sh", "in-cost", "in-cap", "opt-strategy", "rebal-freq", "bm-col"].forEach((id) => {
    document.getElementById(id).addEventListener("input", run);
  });
  document.getElementById("btn-run").addEventListener("click", run);
  document.getElementById("btn-demo").addEventListener("click", () => { data = generateDemo(); populateBm(); run(); });
  document.getElementById("btn-export-md").addEventListener("click", () => {
    const blob = new Blob([lastReportMd], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "portfolio_audit_report.md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  document.getElementById("theme-btn").addEventListener("click", (e) => {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    document.documentElement.setAttribute("data-theme", dark ? "light" : "dark");
    e.target.textContent = dark ? "다크" : "라이트";
  });

  populateBm();
  run();
})();
