(() => {
  "use strict";
  const BENCH = [
    { key: "16-4", N: 16, d: 4, strat: "naive_elementwise", cts: 4, mul: 16, rot: 0, ms: 1.01, exp: 68.5, err: "6.33e-07" },
    { key: "16-4", N: 16, d: 4, strat: "diagonal_simd", cts: 1, mul: 4, rot: 3, ms: 0.56, exp: 17.1, err: "1.51e-06" },
    { key: "32-4", N: 32, d: 4, strat: "naive_elementwise", cts: 4, mul: 16, rot: 0, ms: 2.95, exp: 137.0, err: "5.50e-06" },
    { key: "32-4", N: 32, d: 4, strat: "diagonal_simd", cts: 1, mul: 4, rot: 3, ms: 1.62, exp: 34.2, err: "1.82e-06" },
    { key: "32-8", N: 32, d: 8, strat: "naive_elementwise", cts: 8, mul: 64, rot: 0, ms: 11.47, exp: 137.0, err: "9.14e-06" },
    { key: "32-8", N: 32, d: 8, strat: "diagonal_simd", cts: 1, mul: 8, rot: 7, ms: 3.49, exp: 17.1, err: "9.12e-06" },
    { key: "64-8", N: 64, d: 8, strat: "naive_elementwise", cts: 8, mul: 64, rot: 0, ms: 41.27, exp: 274.0, err: "4.01e-06" },
    { key: "64-8", N: 64, d: 8, strat: "diagonal_simd", cts: 1, mul: 8, rot: 7, ms: 12.56, exp: 34.2, err: "9.16e-06" }
  ];

  const sigmoid = (u) => 1 / (1 + Math.exp(-u));
  const polyAct = (u) => 0.5 + 0.25 * u + 0.0625 * u * u;

  function renderBench() {
    const f = document.getElementById("bench-filter").value;
    const metric = document.getElementById("bench-metric").value;
    const rows = f === "all" ? BENCH : BENCH.filter((r) => r.key === f);
    const maxVal = Math.max(...rows.map((r) => r[metric]));

    const W = 500, H = Math.max(140, rows.length * 30 + 36);
    const bars = rows.map((r, i) => {
      const y = 20 + i * 28;
      const bw = Math.max(4, (r[metric] / (maxVal || 1)) * 240);
      const color = r.strat === "diagonal_simd" ? "#16a34a" : "var(--accent)";
      const label = `N=${r.N},d=${r.d} ${r.strat === "diagonal_simd" ? "SIMD" : "Naive"}`;
      return `<text x="6" y="${y + 13}" font-size="10.5" fill="var(--text-muted)">${label}</text>
              <rect x="148" y="${y + 2}" width="${bw.toFixed(1)}" height="14" rx="4" fill="${color}" />
              <text x="${(154 + bw).toFixed(1)}" y="${y + 13}" font-size="10.5" fill="var(--text)">${r[metric]}</text>`;
    }).join("");
    document.getElementById("bench-chart").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="CKKS 벤치마크 막대 차트">${bars}</svg>`;

    const n64Naive = BENCH[6], n64Simd = BENCH[7];
    document.getElementById("kpi-grid").innerHTML = `
      <div class="kpi"><span class="kpi-label">N=64, d=8 속도 향상</span><span class="kpi-val">${(n64Naive.ms / n64Simd.ms).toFixed(2)}×</span><span class="kpi-sub">${n64Naive.ms}ms → ${n64Simd.ms}ms</span></div>
      <div class="kpi"><span class="kpi-label">암호문 확장률 절감</span><span class="kpi-val">${(n64Naive.exp / n64Simd.exp).toFixed(1)}×</span><span class="kpi-sub">${n64Naive.exp}× → ${n64Simd.exp}×</span></div>
      <div class="kpi"><span class="kpi-label">곱셈 연산 감소</span><span class="kpi-val">${n64Naive.mul} → ${n64Simd.mul}</span><span class="kpi-sub">회전(rot) 7회 사용</span></div>
      <div class="kpi"><span class="kpi-label">AI 레이어 오차 (N=32)</span><span class="kpi-val">6.05e-07</span><span class="kpi-sub">평균 오차 2.64e-07</span></div>
      <div class="kpi"><span class="kpi-label">Lean 4 불변성</span><span class="kpi-val">6 정리 · 0 sorry</span><span class="kpi-sub">pytest 12/12 통과</span></div>
    `;
  }

  function renderAct() {
    const x1 = Number(document.getElementById("in-x1").value);
    const x2 = Number(document.getElementById("in-x2").value);
    const bits = Number(document.getElementById("in-bits").value);
    document.getElementById("v-x1").textContent = x1.toFixed(2);
    document.getElementById("v-x2").textContent = x2.toFixed(2);
    document.getElementById("v-bits").textContent = `${bits} bits`;

    const delta = Math.pow(2, bits);
    const u = 0.7 * x1 - 0.5 * x2 + 0.1;
    const exact = sigmoid(u);
    const approxRaw = polyAct(u);
    const approxQuant = Math.round(approxRaw * delta) / delta;
    const err = Math.abs(exact - approxQuant);

    const W = 500, H = 190, pad = { l: 38, r: 16, t: 14, b: 26 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    const sx = (v) => pad.l + ((v + 3) / 6) * pw;
    const sy = (v) => pad.t + (1 - v / 1.5) * ph;
    const sigPts = [], polyPts = [];
    for (let v = -3; v <= 3.01; v += 0.2) {
      sigPts.push(`${sx(v).toFixed(1)},${sy(sigmoid(v)).toFixed(1)}`);
      polyPts.push(`${sx(v).toFixed(1)},${sy(Math.min(1.5, polyAct(v))).toFixed(1)}`);
    }
    const cx = sx(Math.max(-3, Math.min(3, u))).toFixed(1);
    document.getElementById("act-chart").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Sigmoid vs 2차 다항 활성화 근사">
      <line x1="${pad.l}" y1="${sy(0.5)}" x2="${W - pad.r}" y2="${sy(0.5)}" stroke="var(--border)" stroke-dasharray="3,3" />
      <line x1="${pad.l}" y1="${sy(1.0)}" x2="${W - pad.r}" y2="${sy(1.0)}" stroke="var(--border)" stroke-dasharray="3,3" />
      <polyline points="${sigPts.join(" ")}" fill="none" stroke="var(--accent)" stroke-width="2" />
      <polyline points="${polyPts.join(" ")}" fill="none" stroke="#d97706" stroke-width="2" stroke-dasharray="4,3" />
      <circle cx="${cx}" cy="${sy(exact).toFixed(1)}" r="5" fill="var(--accent)" />
      <circle cx="${cx}" cy="${sy(Math.min(1.5, approxQuant)).toFixed(1)}" r="4" fill="#d97706" />
    </svg>`;
    document.getElementById("act-note").textContent = `u = 0.7x₁ − 0.5x₂ + 0.1 = ${u.toFixed(3)} → Sigmoid ${exact.toFixed(6)} vs CKKS 2차근사(Δ=2^${bits}) ${approxQuant.toFixed(6)} | 오차 ${err.toExponential(2)}`;
  }

  document.getElementById("bench-tbody").innerHTML = BENCH.map((r) => `<tr>
    <td class="num">${r.N}</td><td class="num">${r.d}</td>
    <td><span class="badge ${r.strat === "diagonal_simd" ? "good" : ""}">${r.strat}</span></td>
    <td class="num">${r.cts}</td><td class="num">${r.mul}</td><td class="num">${r.rot}</td>
    <td class="num">${r.ms.toFixed(2)}</td><td class="num">${r.exp.toFixed(1)}×</td><td class="num">${r.err}</td>
  </tr>`).join("");

  ["bench-filter", "bench-metric"].forEach((id) => document.getElementById(id).addEventListener("change", renderBench));
  ["in-x1", "in-x2", "in-bits"].forEach((id) => document.getElementById(id).addEventListener("input", renderAct));
  document.getElementById("theme-btn").addEventListener("click", (e) => {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    document.documentElement.setAttribute("data-theme", dark ? "light" : "dark");
    e.target.textContent = dark ? "다크" : "라이트";
  });

  renderBench();
  renderAct();
})();
