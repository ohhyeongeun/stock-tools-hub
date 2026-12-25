(() => {
  "use strict";
  function read() {
    return {
      contrib: Number(document.getElementById("in-contrib").value) / 100,
      replace: Number(document.getElementById("in-replace").value) / 100,
      ret: Number(document.getElementById("in-ret").value) / 100,
      dep: Number(document.getElementById("in-dep").value),
      wage: Number(document.getElementById("in-wage").value) / 100,
      fund0: Number(document.getElementById("in-fund0").value)
    };
  }

  function simFund(p) {
    const startYear = 2026;
    const years = [];
    const vals = [];
    let f = p.fund0;
    let exhaustYear = null;
    // Simplified demographic drift so 13%/43%/5.5% approximates ~2071 baseline
    const baseContribRev = 62; // trillion KRW normalized baseline at 13%
    for (let t = 0; t <= 60; t++) {
      const yr = startYear + t;
      years.push(yr);
      vals.push(Math.max(0, f));
      const depT = p.dep + t * 0.015;
      const inflow = baseContribRev * (p.contrib / 0.13) * Math.pow(1 + p.wage, t * 0.45);
      const outflow = baseContribRev * (p.replace / 0.43) * (depT / 0.45) * 0.86 * Math.pow(1 + p.wage, t * 0.45);
      if (f > 0) {
        f = f * (1 + p.ret) + (inflow - outflow);
        if (f <= 0 && exhaustYear === null) {
          exhaustYear = yr + 1;
          f = 0;
        }
      }
    }
    return { years, vals, exhaustYear };
  }

  function renderChart(sim) {
    const W = 520, H = 250, pad = { l: 50, r: 16, t: 16, b: 30 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    const maxY = Math.max(1500, Math.ceil(Math.max(...sim.vals) / 500) * 500);
    const sx = (i) => pad.l + (i / (sim.vals.length - 1)) * pw;
    const sy = (v) => pad.t + (1 - v / maxY) * ph;

    let grid = "";
    for (let k = 0; k <= 4; k++) {
      const v = (maxY * k) / 4;
      grid += `<line x1="${pad.l}" y1="${sy(v)}" x2="${W - pad.r}" y2="${sy(v)}" stroke="var(--border)" stroke-dasharray="3,3" />`;
      grid += `<text x="${pad.l - 6}" y="${sy(v) + 4}" font-size="10" text-anchor="end" fill="var(--text-soft)">${Math.round(v).toLocaleString()}</text>`;
    }
    [0, 15, 30, 45, 60].forEach((i) => {
      grid += `<text x="${sx(i)}" y="${H - 10}" font-size="10" text-anchor="middle" fill="var(--text-soft)">${sim.years[i]}</text>`;
    });

    const pts = sim.vals.map((v, i) => `${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join(" ");
    const area = `${sx(0).toFixed(1)},${sy(0).toFixed(1)} ${pts} ${sx(sim.vals.length - 1).toFixed(1)},${sy(0).toFixed(1)}`;
    document.getElementById("fund-chart").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="국민연금 적립기금 경로">
      ${grid}
      <polygon points="${area}" fill="var(--accent)" opacity="0.16" />
      <polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2.5" />
    </svg>`;
  }

  function render() {
    const p = read();
    document.getElementById("v-contrib").textContent = `${(p.contrib * 100).toFixed(1)}%`;
    document.getElementById("v-replace").textContent = `${(p.replace * 100).toFixed(1)}%`;
    document.getElementById("v-ret").textContent = `${(p.ret * 100).toFixed(1)}%`;
    document.getElementById("v-dep").textContent = p.dep.toFixed(2);
    document.getElementById("v-wage").textContent = `${(p.wage * 100).toFixed(1)}%`;
    document.getElementById("v-fund0").textContent = `${p.fund0.toLocaleString()}조`;

    const reqRate = p.replace * p.dep;
    const gap = p.contrib - reqRate;
    const aaron = p.ret - p.wage;
    const sim = simFund(p);
    const peak = Math.max(...sim.vals);

    document.getElementById("kpi-grid").innerHTML = `
      <div class="kpi"><span class="kpi-label">PAYG 균형 보험료율</span><span class="kpi-val">${(reqRate * 100).toFixed(1)}%</span><span class="kpi-sub">대체율 × 부양비</span></div>
      <div class="kpi"><span class="kpi-label">보험료율 갭 (현재−균형)</span><span class="kpi-val">${gap >= 0 ? "+" : ""}${(gap * 100).toFixed(1)}%p</span><span class="kpi-sub">${gap >= 0 ? "흑자 여력" : "적자 전환 구간"}</span></div>
      <div class="kpi"><span class="kpi-label">Aaron 스프레드 (r − g_w)</span><span class="kpi-val">${aaron >= 0 ? "+" : ""}${(aaron * 100).toFixed(1)}%p</span><span class="kpi-sub">${aaron > 0 ? "적립식 유리" : "부과식 유리"}</span></div>
      <div class="kpi"><span class="kpi-label">단순 모형 최대 기금</span><span class="kpi-val">${Math.round(peak).toLocaleString()}조</span><span class="kpi-sub">2026~2086년 구간</span></div>
      <div class="kpi"><span class="kpi-label">추정 소진 연도 (단순식)</span><span class="kpi-val">${sim.exhaustYear ? sim.exhaustYear + "년" : "2086+"}</span><span class="kpi-sub">참고용 근사치</span></div>
    `;

    renderChart(sim);
    document.getElementById("fund-note").textContent = `2026년 ${p.fund0.toLocaleString()}조 원 출발 기준 단순 재귀식: ${sim.exhaustYear ? `${sim.exhaustYear}년 전후 소진` : "시뮬레이션 기간(2086년) 내 유지"}. 공식 재정계산 기준(13%·43%·5.5%)에서는 2071년 소진 전망입니다.`;

    const deps = [0.3, 0.45, 0.6, 0.8, 1.0, 1.2];
    const reps = [0.35, 0.40, 0.43, 0.45, 0.50];
    let html = `<table><thead><tr><th>소득대체율 \\ 부양비</th>${deps.map((d) => `<th class="num">${d.toFixed(2)}</th>`).join("")}</tr></thead><tbody>`;
    reps.forEach((r) => {
      html += `<tr><td><strong>${(r * 100).toFixed(0)}%</strong></td>${deps.map((d) => `<td class="num">${(r * d * 100).toFixed(1)}%</td>`).join("")}</tr>`;
    });
    html += `</tbody></table>`;
    document.getElementById("payg-table").innerHTML = html;
  }

  ["in-contrib", "in-replace", "in-ret", "in-dep", "in-wage", "in-fund0"].forEach((id) => {
    document.getElementById(id).addEventListener("input", render);
  });
  document.getElementById("btn-reform").addEventListener("click", () => {
    document.getElementById("in-contrib").value = 13; document.getElementById("in-replace").value = 43;
    document.getElementById("in-ret").value = 5.5; render();
  });
  document.getElementById("btn-old").addEventListener("click", () => {
    document.getElementById("in-contrib").value = 9; document.getElementById("in-replace").value = 40;
    document.getElementById("in-ret").value = 4.5; render();
  });
  document.getElementById("btn-highret").addEventListener("click", () => {
    document.getElementById("in-contrib").value = 13; document.getElementById("in-replace").value = 43;
    document.getElementById("in-ret").value = 6.5; render();
  });
  document.getElementById("theme-btn").addEventListener("click", (e) => {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    document.documentElement.setAttribute("data-theme", dark ? "light" : "dark");
    e.target.textContent = dark ? "다크" : "라이트";
  });

  render();
})();
