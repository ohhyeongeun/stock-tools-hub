(() => {
  "use strict";
  const esc = (s) => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");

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
    const dt = new Date("2024-01-02T00:00:00Z");
    for (let t = 1; t < T; t++) {
      dt.setUTCDate(dt.getUTCDate() + (dt.getUTCDay() === 5 ? 3 : 1));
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
    return { dates, cols, prices, source: "synthetic", currentW: { KR_STOCK: 0.35, US_STOCK: 0.35, BOND: 0.20, GOLD: 0.10 } };
  }

  let data = generateDemo();
  let lastReportMd = "";
  let uploadGeneration=0;
  const MIN_TRAIN = 30, MIN_TEST = 10;
  function parsePricesCSV(text) {
    const lines = String(text).replace(/^\uFEFF/, "").trim().split(/\r?\n/).filter(line => line.trim());
    if (lines.length > 10001) throw Error("최대 10,000개 가격 행을 지원합니다.");
    if (lines.some(line => line.includes('"'))) throw Error("따옴표 없는 단순 CSV 형식을 사용하세요.");
    const headers = (lines.shift() || "").split(",").map(s => s.trim());
    const cols = headers.slice(1);
    if (headers[0].toLowerCase() !== "date" || cols.length < 2 || cols.length > 40 ||
        cols.some(c => !c) || new Set(cols).size !== cols.length) throw Error("date와 고유한 자산·벤치마크 열(2~40개)이 필요합니다.");
    const rows = lines.map((line, i) => {
      const parts = line.split(",").map(s => s.trim());
      const date = parts[0], parsedDate = new Date(date + "T00:00:00Z");
      if (parts.length !== headers.length || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
          !Number.isFinite(parsedDate.valueOf()) || parsedDate.toISOString().slice(0,10) !== date ||
          parts.slice(1).some(v => !v || !Number.isFinite(Number(v)) || Number(v) <= 0))
        throw Error("CSV " + (i+2) + "행: 유효한 날짜와 양의 가격이 필요합니다.");
      return {date, values:parts.slice(1).map(Number)};
    }).sort((x,y) => x.date.localeCompare(y.date));
    if (rows.some((r,i) => i > 0 && r.date === rows[i-1].date)) throw Error("중복 날짜를 제거하세요.");
    return {dates:rows.map(r=>r.date), cols, prices:cols.map((_,j)=>rows.map(r=>r.values[j])), currentW:{}, source:"user-csv"};
  }

  function makeSplit(input, bmIdx, fraction) {
    const n = input.dates.length - 1;
    const k = Math.floor(n * fraction);
    if (k < MIN_TRAIN || n-k < MIN_TEST) throw Error("훈련 수익률 30개, 검증 수익률 10개 이상이 필요합니다. 가격 행이나 훈련 비율을 조정하세요.");
    const all = input.prices.map(arr => arr.slice(1).map((v,t) => v / arr[t] - 1));
    if (all.some(rs=>rs.some(r=>!Number.isFinite(r) || r<=-1))) throw Error("계산 불가능한 수익률이 있습니다.");
    const assetIdx = input.cols.map((_,i)=>i).filter(i=>i!==bmIdx);
    return {train:assetIdx.map(i=>all[i].slice(0,k)), test:assetIdx.map(i=>all[i].slice(k)), bm:all[bmIdx].slice(k),
      k, n, trainStart:input.dates[1], trainEnd:input.dates[k], testStart:input.dates[k+1], testEnd:input.dates[n], baseDate:input.dates[k]};
  }

  function clearResults(message) {
    lastReportMd = "";
    document.getElementById("audit-status").textContent = message;
    document.getElementById("btn-export-md").disabled = true;
    ["kpi-grid","eq-chart","dd-chart","weights-table","corr-table"].forEach(id=>document.getElementById(id).innerHTML="");
  }

  function mean(arr) { return arr.reduce((a, b) => a + b, 0) / (arr.length || 1); }
  function std(arr) {
    const m = mean(arr);
    return Math.sqrt(arr.reduce((a, b) => a + (b - m) * (b - m), 0) / Math.max(1, arr.length - 1));
  }
  // Treat variation at floating-point noise scale as unavailable, not as an artificial denominator.
  function hasVariation(values) {
    if (values.length < 2) return false;
    const scale = values.reduce((m,v)=>Math.max(m, Math.abs(v)),1);
    const sigma = std(values);
    return Number.isFinite(sigma) && sigma > 1e-12 * scale;
  }
  const formatMetric = (v,digits,percent=false) =>
    Number.isFinite(v) ? (v*(percent?100:1)).toFixed(digits)+(percent?"%":"") : "산출 불가";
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
      let turn = 0;
      if (t > 0 && t % rebalEvery === 0) {
        turn = w.reduce((s, v, i) => s + Math.abs(v - targetW[i]), 0) / 2;
        totalTurn += turn;
        w = targetW.slice(); // rebalance before this period's return
      }
      const gross = w.reduce((sum, v, i) => sum + v * rets[i][t], 0);
      const r = (1 - turn * costBps / 10000) * (1 + gross) - 1;
      const denom = 1 + gross;
      w = w.map((v, i) => v * (1 + rets[i][t]) / denom);
      portR.push(r);
      eq *= 1 + r;
      bmEq *= 1 + bmRets[t];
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
    const chosen = data.cols.includes("BENCH") ? "BENCH" : data.cols[data.cols.length-1];
    sel.innerHTML = data.cols.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
    sel.value = chosen;
  }

  function run() {
    const rf = Number(document.getElementById("in-rf").value) / 100;
    const shrink = Number(document.getElementById("in-sh").value);
    const costBps = Number(document.getElementById("in-cost").value);
    const cap = Number(document.getElementById("in-cap").value) / 100;
    const strat = document.getElementById("opt-strategy").value;
    const rebalEvery = Number(document.getElementById("rebal-freq").value);
    const bmCol = document.getElementById("bm-col").value;
    if (![rf,shrink,costBps,cap,rebalEvery].every(Number.isFinite) || rf<0 || shrink<0 || shrink>1 || costBps<0 || cap<=0 || cap>1 || !Number.isInteger(rebalEvery) || rebalEvery<1) return clearResults("입력 파라미터 범위를 확인하세요.");

    document.getElementById("v-rf").textContent = `${(rf * 100).toFixed(2)}%`;
    document.getElementById("v-sh").textContent = shrink.toFixed(2);
    document.getElementById("v-cost").textContent = `${costBps} bps`;
    document.getElementById("v-cap").textContent = `${(cap * 100).toFixed(0)}%`;

    if (!data) return clearResults("유효한 CSV를 업로드하거나 합성 샘플을 복원하세요.");
    const fraction = Number(document.getElementById("train-share").value) / 100;
    const bmIdx = data.cols.indexOf(bmCol);
    if (bmIdx < 0 || !Number.isFinite(fraction) || fraction < .5 || fraction > .85) return clearResults("검증 설정을 확인하세요.");
    const assetIdx = data.cols.map((_, i) => i).filter((i) => i !== bmIdx);
    const assetNames = assetIdx.map((i) => data.cols[i]);

    if (strat !== "current" && cap*assetNames.length < 1-1e-9) return clearResults("비중 상한 × 자산 수가 100% 미만입니다. 상한을 높이세요.");
    let split;
    try { split=makeSplit(data,bmIdx,fraction); } catch(e) { return clearResults(e.message); }
    const rets = split.train, bmRets=split.bm;
    const cov = covMatrix(rets, shrink);
    const annMu = rets.map(r=>mean(r)*252);

    const curW = assetNames.map((name) => data.currentW?.[name] ?? (1 / assetNames.length));
    const w = optimizeWeights(strat, rets, cov, annMu, rf, cap, curW);
    const bt = backtest(split.test, bmRets, w, rebalEvery, costBps);
    if (bt.eqCurve.some(v=>!Number.isFinite(v)||v<=0) || bt.bmCurve.some(v=>!Number.isFinite(v)||v<=0) || w.some(v=>!Number.isFinite(v))) return clearResults("누적 수익률 또는 비중 계산이 범위를 벗어났습니다.");
    const source = data.source === "synthetic" ? "합성 샘플" : "사용자 CSV (가격·통화·조정 여부 미검증)";
    const currentNote = strat === "current" ? (data.source === "synthetic" ? "샘플 비중 사용; 상한 미적용." : "업로드된 현재 비중 없음: 균등 가정; 상한 미적용.") : "";
    document.getElementById("audit-status").textContent = source + " · 훈련 " + split.trainStart + " ~ " + split.trainEnd + " (" + split.k + "개) · 표본 외 검증 " + split.testStart + " ~ " + split.testEnd + " (" + (split.n-split.k) + "개). 검증 시작 가격 기준일: " + split.baseDate + ". " + currentNote;
    document.getElementById("btn-export-md").disabled = false;

    const T = bt.portR.length;
    const totalRet = bt.eqCurve[T] - 1;
    const cagr = Math.pow(bt.eqCurve[T], 252 / T) - 1;
    const vol = std(bt.portR) * Math.sqrt(252);
    const sharpe = hasVariation(bt.portR) ? (cagr-rf)/vol : null;
    const downR = bt.portR.filter((r) => r < 0);
    const downVol = std(downR) * Math.sqrt(252);
    const sortino = hasVariation(downR) ? (cagr-rf)/downVol : null;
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
    const beta = hasVariation(bmRets) ? covBm/varBm : null;
    const bmCagr = Math.pow(bt.bmCurve[T], 252 / T) - 1;
    const alpha = Number.isFinite(beta) ? cagr-(rf+beta*(bmCagr-rf)) : null;
    const diffR = bt.portR.map((r, t) => r - bmRets[t]);
    const te = std(diffR) * Math.sqrt(252);
    const ir = hasVariation(diffR) ? (cagr-bmCagr)/te : null;
    const unavailable = [
      [sharpe, "Sharpe: 포트폴리오 수익률 변동성 없음"],
      [sortino, "Sortino: 기존 음수 수익률 표본의 변동성 또는 표본 수 부족"],
      [beta, "Beta/Alpha: 벤치마크 수익률 변동성 없음"],
      [ir, "IR: 초과수익률 추적오차 없음"]
    ].filter(([v])=>!Number.isFinite(v)).map(([,reason])=>reason);
    const unavailableNote = unavailable.length ? "산출 불가: "+unavailable.join("; ") : "";
    if (unavailableNote) document.getElementById("audit-status").textContent += " · "+unavailableNote+" (수치 허용오차 적용).";
    const hhi = w.reduce((s, v) => s + v * v, 0);
    const effN = 1 / (hhi || 1);

    const cw = matVec(cov, w);
    const portVar = Math.max(1e-10, dot(w, cw));
    const rc = w.map((v, i) => (v * cw[i]) / portVar);

    document.getElementById("kpi-grid").innerHTML = `
      <div class="kpi"><span class="kpi-label">CAGR / 총수익률</span><span class="kpi-val">${(cagr * 100).toFixed(2)}%</span><span class="kpi-sub">총 ${(totalRet * 100).toFixed(1)}%</span></div>
      <div class="kpi"><span class="kpi-label">연 변동성</span><span class="kpi-val">${(vol * 100).toFixed(2)}%</span><span class="kpi-sub">MDD ${(mdd * 100).toFixed(2)}%</span></div>
      <div class="kpi"><span class="kpi-label">Sharpe / Sortino</span><span class="kpi-val">${formatMetric(sharpe,2)}</span><span class="kpi-sub">Sortino ${formatMetric(sortino,2)}</span></div>
      <div class="kpi"><span class="kpi-label">VaR / CVaR (95%)</span><span class="kpi-val">${(var95 * 100).toFixed(2)}%</span><span class="kpi-sub">CVaR ${(cvar95 * 100).toFixed(2)}%</span></div>
      <div class="kpi"><span class="kpi-label">Beta / Alpha</span><span class="kpi-val">${formatMetric(beta,2)}</span><span class="kpi-sub">Alpha ${formatMetric(alpha,2,true)}</span></div>
      <div class="kpi"><span class="kpi-label">HHI / 유효자산수</span><span class="kpi-val">${effN.toFixed(2)}</span><span class="kpi-sub">HHI ${hhi.toFixed(3)} · IR ${formatMetric(ir,2)}</span></div>
    `;

    drawLineChart("eq-chart", [
      { data: bt.eqCurve, color: "var(--accent)", width: 2.3 },
      { data: bt.bmCurve, color: "var(--text-soft)", width: 1.6, dash: "4,3" }
    ], false);
    drawLineChart("dd-chart", [{ data: bt.ddCurve, color: "#dc2626", width: 2.0 }], true);

    document.getElementById("weights-table").innerHTML = `<table><thead><tr><th>자산</th><th class="num">최적/적용 비중</th><th class="num">리스크 기여(%)</th><th class="num">훈련 연환산 평균</th></tr></thead><tbody>
      ${assetNames.map((nm, i) => `<tr><td><strong>${esc(nm)}</strong></td><td class="num">${(w[i] * 100).toFixed(1)}%</td><td class="num">${(rc[i] * 100).toFixed(1)}%</td><td class="num">${(annMu[i] * 100).toFixed(1)}%</td></tr>`).join("")}
    </tbody></table>`;

    const rawCov = covMatrix(rets, 0);
    let corrHtml = `<table><thead><tr><th>자산</th>${assetNames.map((nm) => `<th class="num">${esc(nm)}</th>`).join("")}</tr></thead><tbody>`;
    assetNames.forEach((nm, i) => {
      corrHtml += `<tr><td><strong>${esc(nm)}</strong></td>${assetNames.map((_, j) => {
        const denom = Math.sqrt(rawCov[i][i] * rawCov[j][j]);
        const c = denom > 0 ? rawCov[i][j] / denom : null;
        const bg = i === j ? "var(--accent-soft)" : c !== null && c > 0.5 ? "rgba(239,68,68,.12)" : c !== null && c < 0 ? "rgba(34,197,94,.12)" : "transparent";
        return `<td class="num" style="background:${bg}">${c === null ? "N/A" : c.toFixed(2)}</td>`;
      }).join("")}</tr>`;
    });
    corrHtml += `</tbody></table>`;
    document.getElementById("corr-table").innerHTML = corrHtml;

    lastReportMd = `# Quant Portfolio Audit Report\n\n- Source: ${source}\n- Fit period (return dates): ${split.trainStart} – ${split.trainEnd} (${split.k})\n- Holdout period (return dates): ${split.testStart} – ${split.testEnd} (${split.n-split.k})\n- Starting price date: ${split.baseDate}\n- Fixed target weights fitted only on training returns. Repeated tuning against this holdout compromises independence.\n- Assumptions: aligned positive daily prices, 252 trading days/year; user must verify currency, adjustment, source and survivorship. No initial purchase fee; periodic one-way turnover cost. Benchmark excludes costs. Risk ratios retain prior approximate CAGR-numerator conventions; no claim of institutional risk-model validation.\n- ${currentNote || "Long-only target allocation."}\n- Strategy: \`${strat}\`\n- Benchmark: \`${bmCol}\`\n- Train share: ${(fraction*100).toFixed(0)}% | RF: ${(rf*100).toFixed(2)}% | shrinkage: ${shrink} | cap: ${(cap*100).toFixed(0)}% | rebalance: ${rebalEvery} observations | cost: ${costBps} bps\n- CAGR: ${(cagr * 100).toFixed(2)}%\n- Volatility: ${(vol * 100).toFixed(2)}%\n- Sharpe: ${formatMetric(sharpe,3)} | Sortino: ${formatMetric(sortino,3)}\n- Max Drawdown: ${(mdd * 100).toFixed(2)}%\n- Historical VaR(95%): ${(var95 * 100).toFixed(2)}% | CVaR(95%): ${(cvar95 * 100).toFixed(2)}%\n- Beta: ${formatMetric(beta,3)} | Alpha: ${formatMetric(alpha,2,true)} | IR: ${formatMetric(ir,3)}\n- ${unavailableNote || "All risk-ratio denominators available"}\n- HHI: ${hhi.toFixed(3)} | Effective N: ${effN.toFixed(2)}\n\n## Training weights & risk contributions (not holdout estimates)\n` +
      assetNames.map((nm, i) => `- ${nm}: weight ${(w[i] * 100).toFixed(2)}%, RC ${(rc[i] * 100).toFixed(2)}%`).join("\n");
  }

  document.getElementById("prices-file").addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    const generation=++uploadGeneration;
    data = null;
    clearResults("CSV 읽는 중...");
    reader.onload = () => {
      if (generation!==uploadGeneration) return;
      try { data = parsePricesCSV(reader.result); populateBm(); run(); }
      catch(e) { data = null; clearResults(e.message); }
    };
    reader.onerror = () => { if (generation!==uploadGeneration) return; data=null; clearResults("CSV 파일을 읽지 못했습니다."); };
    reader.readAsText(f, "utf-8");
  });

  ["in-rf", "in-sh", "in-cost", "in-cap", "opt-strategy", "rebal-freq", "bm-col", "train-share"].forEach((id) => {
    document.getElementById(id).addEventListener("input", run);
  });
  document.getElementById("btn-run").addEventListener("click", run);
  document.getElementById("btn-demo").addEventListener("click", () => { ++uploadGeneration; data = generateDemo(); document.getElementById("prices-file").value=""; populateBm(); run(); });
  document.getElementById("btn-export-md").addEventListener("click", () => {
    if (!lastReportMd) return;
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
