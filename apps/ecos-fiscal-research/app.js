(() => {
  "use strict";
  const ECOS_SPECS = [
    ["200Y101", "국민계정 (주요지표 · 연간)", "연간", "명목/실질 GDP 성장률 (g)"],
    ["200Y111", "국민계정 (GDP 디플레이터)", "분기/연간", "물가 보정 성장률"],
    ["721Y001", "시장금리 (일별/월별)", "월별/연별", "국고채 3년/10년 수익률 (r)"],
    ["817Y002", "주요 시장금리 (장기시계열)", "월별/연별", "장기 금리-성장률 스프레드"],
    ["722Y001", "한국은행 기준금리", "월별", "통화정책 기준금리 레짐"],
    ["901Y009", "소비자물가지수 (CPI)", "월별", "실질금리(r - π) 산출"]
  ];

  const esc = (s) => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function randn(rng) {
    const u1 = Math.max(1e-12, rng()), u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }
  function quantile(sorted, q) {
    const pos = (sorted.length - 1) * q;
    const base = Math.floor(pos), rest = pos - base;
    return sorted[base + 1] !== undefined ? sorted[base] + rest * (sorted[base + 1] - sorted[base]) : sorted[base];
  }

  function readParams() {
    return {
      b0: Number(document.getElementById("in-b0").value),
      bstar: Number(document.getElementById("in-bstar").value),
      r: Number(document.getElementById("in-r").value) / 100,
      g: Number(document.getElementById("in-g").value) / 100,
      pb0: Number(document.getElementById("in-pb0").value),
      drift: Number(document.getElementById("in-drift").value),
      phi: Number(document.getElementById("in-phi").value),
      sigma: Number(document.getElementById("in-sigma").value) / 100
    };
  }

  function syncLabels(p) {
    document.getElementById("v-b0").textContent = `${p.b0.toFixed(1)}%`;
    document.getElementById("v-bstar").textContent = `${p.bstar.toFixed(1)}%`;
    document.getElementById("v-r").textContent = `${(p.r * 100).toFixed(1)}%`;
    document.getElementById("v-g").textContent = `${(p.g * 100).toFixed(1)}%`;
    document.getElementById("v-pb0").textContent = `${p.pb0.toFixed(1)}%`;
    document.getElementById("v-drift").textContent = `${p.drift.toFixed(2)}%p`;
    document.getElementById("v-phi").textContent = `${p.phi.toFixed(2)}`;
    document.getElementById("v-sigma").textContent = `${(p.sigma * 100).toFixed(1)}%p`;
  }

  function simulate(p, seed = 2026) {
    const T = 20, N = 1000;
    const mu = p.r - p.g;
    const rng = mulberry32(seed);
    const paths = Array.from({ length: T + 1 }, () => []);
    for (let i = 0; i < N; i++) {
      let b = p.b0;
      let rg = mu;
      paths[0].push(b);
      for (let t = 1; t <= T; t++) {
        rg = mu + p.phi * (rg - mu) + p.sigma * randn(rng);
        const factor = Math.max(0.8, Math.min(1.25, (1 + p.g + rg) / (1 + p.g)));
        const pb = p.pb0 + p.drift * (t - 1);
        b = Math.max(0, b * factor - pb);
        paths[t].push(b);
      }
    }
    const years = Array.from({ length: T + 1 }, (_, t) => 2026 + t);
    const p10 = [], p50 = [], p90 = [];
    for (let t = 0; t <= T; t++) {
      const s = paths[t].slice().sort((a, b) => a - b);
      p10.push(quantile(s, 0.1));
      p50.push(quantile(s, 0.5));
      p90.push(quantile(s, 0.9));
    }
    return { years, p10, p50, p90 };
  }

  function renderChart(sim) {
    const W = 520, H = 260, pad = { l: 46, r: 18, t: 16, b: 32 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    const maxY = Math.max(80, Math.ceil(Math.max(...sim.p90) / 10) * 10);
    const minY = Math.max(0, Math.floor(Math.min(...sim.p10) / 10) * 10 - 5);
    const sx = (i) => pad.l + (i / (sim.years.length - 1)) * pw;
    const sy = (v) => pad.t + (1 - (v - minY) / (maxY - minY || 1)) * ph;

    let grid = "";
    for (let k = 0; k <= 4; k++) {
      const v = minY + ((maxY - minY) * k) / 4;
      grid += `<line x1="${pad.l}" y1="${sy(v)}" x2="${W - pad.r}" y2="${sy(v)}" stroke="var(--border)" stroke-dasharray="3,3" />`;
      grid += `<text x="${pad.l - 6}" y="${sy(v) + 4}" font-size="10" text-anchor="end" fill="var(--text-soft)">${v.toFixed(0)}%</text>`;
    }
    [0, 5, 10, 15, 20].forEach((i) => {
      grid += `<text x="${sx(i)}" y="${H - 10}" font-size="10" text-anchor="middle" fill="var(--text-soft)">${sim.years[i]}</text>`;
    });

    const fanPts = [
      ...sim.p90.map((v, i) => `${sx(i).toFixed(1)},${sy(v).toFixed(1)}`),
      ...sim.p10.slice().reverse().map((v, idx) => `${sx(sim.p10.length - 1 - idx).toFixed(1)},${sy(v).toFixed(1)}`)
    ].join(" ");
    const medPts = sim.p50.map((v, i) => `${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join(" ");

    document.getElementById("fan-chart").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="20년 국가채무 비율 팬차트">
      ${grid}
      <polygon points="${fanPts}" fill="var(--accent)" opacity="0.2" />
      <polyline points="${sim.p90.map((v, i) => `${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join(" ")}" fill="none" stroke="var(--accent)" stroke-width="1.2" stroke-dasharray="4,3" />
      <polyline points="${sim.p10.map((v, i) => `${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join(" ")}" fill="none" stroke="var(--accent)" stroke-width="1.2" stroke-dasharray="4,3" />
      <polyline points="${medPts}" fill="none" stroke="var(--accent)" stroke-width="2.6" />
    </svg>`;
  }

  function renderMatrix(p) {
    const rgs = [-0.02, -0.01, 0, 0.01, 0.02, 0.03];
    const bstars = [40, 50, 60, 70, 80];
    let html = `<table><thead><tr><th>목표 b* \\ r−g</th>${rgs.map((rg) => `<th class="num">${rg >= 0 ? "+" : ""}${(rg * 100).toFixed(0)}%p</th>`).join("")}</tr></thead><tbody>`;
    bstars.forEach((b) => {
      html += `<tr><td><strong>${b}%</strong></td>${rgs.map((rg) => {
        const pb = (rg / (1 + p.g)) * b;
        return `<td class="num">${pb >= 0 ? "+" : ""}${pb.toFixed(2)}%</td>`;
      }).join("")}</tr>`;
    });
    html += `</tbody></table>`;
    document.getElementById("pb-matrix").innerHTML = html;
  }

  function updateCli() {
    const s = document.getElementById("cli-start").value;
    const e = document.getElementById("cli-end").value;
    const mode = document.getElementById("cli-mode").value;
    const cmd = mode === "demo"
      ? `python3 ecos_fiscal_research.py --demo --out-dir ./demo_out`
      : mode === "spec"
        ? `python3 ecos_fiscal_research.py --show-spec`
        : `export ECOS_API_KEY="YOUR_ECOS_API_KEY"\npython3 ecos_fiscal_research.py --start ${s} --end ${e} --out-dir ./ecos_out`;
    document.getElementById("cli-box").textContent = cmd;
  }

  function runAll(seed = 2026) {
    const p = readParams();
    syncLabels(p);
    const rg = p.r - p.g;
    const pbStar = (rg / (1 + p.g)) * p.bstar;
    const sim = simulate(p, seed);
    const endIdx = sim.p50.length - 1;
    const prob60 = (() => {
      const m = sim.p50[endIdx];
      return m >= 60 ? "높음" : sim.p90[endIdx] >= 60 ? "중간" : "낮음";
    })();

    document.getElementById("kpi-grid").innerHTML = `
      <div class="kpi"><span class="kpi-label">r − g 스프레드</span><span class="kpi-val">${rg >= 0 ? "+" : ""}${(rg * 100).toFixed(2)}%p</span><span class="kpi-sub">${rg > 0 ? "금리 > 성장률 (부채 확대 압력)" : "성장률 ≥ 금리 (완화 국면)"}</span></div>
      <div class="kpi"><span class="kpi-label">안정화 기초재정수지 pb*</span><span class="kpi-val">${pbStar >= 0 ? "+" : ""}${pbStar.toFixed(2)}%</span><span class="kpi-sub">목표 b*=${p.bstar.toFixed(1)}% 기준</span></div>
      <div class="kpi"><span class="kpi-label">재정 갭 (pb₀ − pb*)</span><span class="kpi-val">${(p.pb0 - pbStar) >= 0 ? "+" : ""}${(p.pb0 - pbStar).toFixed(2)}%p</span><span class="kpi-sub">${p.pb0 < pbStar ? "추가 건전화 필요" : "안정화 경로"}</span></div>
      <div class="kpi"><span class="kpi-label">2046년 중앙값 (p50)</span><span class="kpi-val">${sim.p50[endIdx].toFixed(1)}%</span><span class="kpi-sub">p10 ${sim.p10[endIdx].toFixed(1)}% ~ p90 ${sim.p90[endIdx].toFixed(1)}%</span></div>
      <div class="kpi"><span class="kpi-label">60% 돌파 위험</span><span class="kpi-val">${prob60}</span><span class="kpi-sub">시뮬레이션 1,000경로</span></div>
    `;
    renderChart(sim);
    document.getElementById("fan-note").textContent = `2026년 ${p.b0.toFixed(1)}% 출발 → 2046년 p10 ${sim.p10[endIdx].toFixed(1)}% / p50 ${sim.p50[endIdx].toFixed(1)}% / p90 ${sim.p90[endIdx].toFixed(1)}% (시드 ${seed})`;
    renderMatrix(p);
  }

  document.getElementById("ecos-tbody").innerHTML = ECOS_SPECS.map((r) => `<tr><td><code>${esc(r[0])}</code></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td></tr>`).join("");

  ["in-b0", "in-bstar", "in-r", "in-g", "in-pb0", "in-drift", "in-phi", "in-sigma"].forEach((id) => {
    document.getElementById(id).addEventListener("input", () => runAll(2026));
  });
  let seedCtr = 2026;
  document.getElementById("btn-rerun").addEventListener("click", () => runAll(++seedCtr));
  document.getElementById("btn-preset-base").addEventListener("click", () => {
    document.getElementById("in-b0").value = 48.3; document.getElementById("in-r").value = 3.5;
    document.getElementById("in-g").value = 3.2; document.getElementById("in-pb0").value = -1.5;
    document.getElementById("in-drift").value = -0.08; runAll(2026);
  });
  document.getElementById("btn-preset-shock").addEventListener("click", () => {
    document.getElementById("in-b0").value = 48.3; document.getElementById("in-r").value = 4.8;
    document.getElementById("in-g").value = 2.4; document.getElementById("in-pb0").value = -2.2;
    document.getElementById("in-drift").value = -0.12; runAll(2026);
  });
  document.getElementById("btn-preset-consol").addEventListener("click", () => {
    document.getElementById("in-b0").value = 48.3; document.getElementById("in-r").value = 3.2;
    document.getElementById("in-g").value = 3.4; document.getElementById("in-pb0").value = 0.5;
    document.getElementById("in-drift").value = -0.04; runAll(2026);
  });
  ["cli-start", "cli-end", "cli-mode"].forEach((id) => document.getElementById(id).addEventListener("input", updateCli));
  document.getElementById("theme-btn").addEventListener("click", (e) => {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    document.documentElement.setAttribute("data-theme", dark ? "light" : "dark");
    e.target.textContent = dark ? "다크" : "라이트";
  });

  updateCli();
  runAll(2026);
})();
