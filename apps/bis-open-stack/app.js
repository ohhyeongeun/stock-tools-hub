(() => {
  'use strict';

  // =========================================================================
  // 1. CONSTANTS, COLORS, AND EMBEDDED, UNVERIFIED DEMONSTRATION SERIES
  //    Embedded quarterly reference examples (2018Q1–2026Q1) have no verified
  //    observation-level source or vintage. Never attribute them to BIS as data.
  //    Actual API responses are distinct and never mixed with this fallback.
  // =========================================================================
  const COUNTRIES = {
    KR: { name: '한국', color: '#2563eb' },
    US: { name: '미국', color: '#16a34a' },
    XM: { name: '유로존', color: '#d97706' },
    JP: { name: '일본', color: '#dc2626' },
    GB: { name: '영국', color: '#7c3aed' },
    CN: { name: '중국', color: '#0891b2' }
  };

  const FLOW_META = {
    WS_CBPOL: {
      title: '중앙은행 정책금리 (WS_CBPOL)',
      unit: '%',
      freq: 'M',
      keyFn: (ctys) => `M.${ctys.join('+')}`,
      desc: 'BIS Central Bank Policy Rates — 주요국 중앙은행 공식 기준금리(%)'
    },
    WS_EER: {
      title: '실질실효환율 REER 광의지수 (WS_EER)',
      unit: 'idx',
      freq: 'M',
      keyFn: (ctys) => `M.R.B.${ctys.join('+')}`,
      desc: 'BIS Real Broad Effective Exchange Rate (2020 = 100, 상승 시 실질 절상)'
    },
    WS_CREDIT_GAP: {
      title: '민간신용/GDP 갭 (WS_CREDIT_GAP)',
      unit: '%p',
      freq: 'Q',
      keyFn: (ctys) => `Q.${ctys.join('+')}.P.A.C`,
      desc: 'BIS Credit-to-GDP Gap — 경기대응완충자본 공통 참고구간(+2/+10%p), 자동 경보 아님'
    }
  };

  const FALLBACK_PERIODS = [
    '2018-Q1','2018-Q2','2018-Q3','2018-Q4',
    '2019-Q1','2019-Q2','2019-Q3','2019-Q4',
    '2020-Q1','2020-Q2','2020-Q3','2020-Q4',
    '2021-Q1','2021-Q2','2021-Q3','2021-Q4',
    '2022-Q1','2022-Q2','2022-Q3','2022-Q4',
    '2023-Q1','2023-Q2','2023-Q3','2023-Q4',
    '2024-Q1','2024-Q2','2024-Q3','2024-Q4',
    '2025-Q1','2025-Q2','2025-Q3','2025-Q4',
    '2026-Q1'
  ];

  const FALLBACK_DATA = {
    WS_CBPOL: {
      KR: [1.50,1.50,1.50,1.75, 1.75,1.75,1.50,1.25, 0.75,0.50,0.50,0.50, 0.50,0.50,0.75,1.00, 1.25,1.75,2.50,3.25, 3.50,3.50,3.50,3.50, 3.50,3.50,3.50,3.00, 2.75,2.50,2.50,2.50, 2.50],
      US: [1.625,1.875,2.125,2.375, 2.375,2.375,1.875,1.625, 0.125,0.125,0.125,0.125, 0.125,0.125,0.125,0.125, 0.375,1.625,3.125,4.375, 4.875,5.125,5.375,5.375, 5.375,5.375,4.875,4.375, 4.375,4.375,4.125,3.875, 3.625],
      XM: [0.00,0.00,0.00,0.00, 0.00,0.00,0.00,0.00, 0.00,0.00,0.00,0.00, 0.00,0.00,0.00,0.00, 0.00,0.00,1.25,2.50, 3.50,4.00,4.50,4.50, 4.50,4.25,3.65,3.15, 2.65,2.15,2.00,2.00, 2.00],
      JP: [-0.10,-0.10,-0.10,-0.10, -0.10,-0.10,-0.10,-0.10, -0.10,-0.10,-0.10,-0.10, -0.10,-0.10,-0.10,-0.10, -0.10,-0.10,-0.10,-0.10, -0.10,-0.10,-0.10,-0.10, 0.05,0.05,0.25,0.25, 0.50,0.50,0.50,0.75, 0.75],
      GB: [0.50,0.50,0.75,0.75, 0.75,0.75,0.75,0.75, 0.10,0.10,0.10,0.10, 0.10,0.10,0.10,0.25, 0.75,1.25,2.25,3.50, 4.25,5.00,5.25,5.25, 5.25,5.25,5.00,4.75, 4.50,4.25,4.00,3.75, 3.75],
      CN: [4.35,4.35,4.35,4.35, 4.35,4.35,4.20,4.15, 4.05,3.85,3.85,3.85, 3.85,3.85,3.85,3.80, 3.70,3.70,3.65,3.65, 3.65,3.55,3.45,3.45, 3.45,3.45,3.35,3.10, 3.10,3.00,3.00,3.00, 2.90]
    },
    WS_EER: {
      KR: [106.4,106.8,105.5,105.1, 104.2,101.6,99.8,101.2, 99.6,98.9,100.1,101.4, 102.0,101.8,100.2,99.1, 98.4,96.9,94.2,95.1, 96.3,95.4,96.8,96.5, 96.1,95.2,94.8,92.4, 91.5,92.1,92.8,91.9, 92.3],
      US: [94.8,97.2,98.4,99.5, 99.1,99.8,100.6,100.1, 101.8,103.5,99.4,95.3, 95.8,95.4,96.9,99.2, 101.4,106.2,111.5,110.2, 107.6,107.9,109.1,109.4, 109.8,111.3,109.6,113.2, 114.1,111.8,110.5,111.2, 110.4],
      XM: [101.5,100.2,100.6,99.4, 98.7,98.3,97.9,97.5, 98.1,99.8,101.4,100.7, 100.2,99.9,98.5,96.8, 95.6,94.1,92.8,95.9, 97.6,98.4,99.1,98.8, 99.2,99.5,100.1,98.9, 98.4,99.6,100.3,100.0, 100.4],
      JP: [96.2,95.4,95.8,97.1, 97.9,98.6,100.4,99.2, 100.3,101.2,99.8,98.7, 95.4,92.8,91.5,88.6, 85.2,78.9,75.6,76.8, 77.4,74.2,71.9,71.2, 70.1,67.8,71.6,70.5, 72.1,73.4,72.8,74.2, 74.9],
      GB: [101.2,100.8,99.4,99.1, 100.5,99.8,97.6,101.4, 100.9,99.1,99.7,100.3, 102.4,103.6,103.2,103.8, 103.5,101.1,98.4,100.2, 101.5,103.8,104.2,103.9, 105.1,106.2,107.4,107.8, 106.9,107.5,107.1,106.8, 107.2],
      CN: [101.8,102.4,99.1,98.5, 100.2,99.4,97.6,98.9, 99.8,100.5,99.2,100.5, 101.6,102.1,103.5,105.4, 106.2,104.5,101.8,99.4, 98.2,95.6,94.1,94.8, 93.9,93.2,92.4,91.8, 91.1,90.6,90.2,89.8, 89.5]
    },
    WS_CREDIT_GAP: {
      KR: [1.4,1.9,2.3,2.8, 3.6,4.2,5.1,6.0, 9.2,12.4,14.1,15.6, 16.2,15.8,16.4,15.9, 15.1,14.3,13.6,11.8, 10.4,8.9,7.6,6.1, 4.8,3.9,3.1,2.4, 1.8,1.3,0.9,0.6, 0.4],
      US: [-5.8,-5.5,-5.1,-4.7, -4.4,-4.2,-3.8,-3.5, 1.2,7.8,6.4,5.1, 3.2,1.1,-0.8,-2.1, -3.4,-4.2,-4.9,-5.6, -6.1,-6.5,-6.8,-7.1, -7.4,-7.6,-7.5,-7.2, -6.9,-6.6,-6.3,-6.0, -5.8],
      XM: [-7.2,-7.0,-6.8,-6.5, -6.2,-5.9,-5.6,-5.4, -2.1,2.4,1.8,1.2, 0.5,-0.8,-1.9,-2.8, -3.5,-4.4,-5.1,-6.0, -6.9,-7.8,-8.4,-8.9, -9.1,-9.2,-9.0,-8.6, -8.2,-7.9,-7.5,-7.2, -7.0],
      JP: [4.2,4.5,4.9,5.3, 5.8,6.1,6.4,6.9, 10.5,16.2,15.8,15.1, 14.3,13.5,12.8,12.1, 11.4,10.8,10.2,9.5, 8.8,8.2,7.6,7.1, 6.5,5.9,5.4,4.9, 4.5,4.1,3.8,3.5, 3.2],
      GB: [-8.4,-8.1,-7.8,-7.5, -7.2,-6.9,-6.6,-6.2, -2.5,3.1,2.2,1.4, -0.4,-2.1,-3.6,-4.8, -5.9,-6.8,-7.5,-8.2, -8.9,-9.4,-9.8,-10.1, -10.0,-9.8,-9.5,-9.1, -8.7,-8.3,-8.0,-7.7, -7.5],
      CN: [6.8,5.9,5.2,4.6, 4.1,3.8,4.2,4.8, 10.4,14.8,15.2,14.6, 12.1,9.8,7.9,6.5, 5.8,6.4,7.2,7.8, 8.5,9.1,9.6,10.1, 10.4,10.2,9.8,9.4, 9.0,8.6,8.2,7.9, 7.6]
    }
  };

  // =========================================================================
  // 2. STATE & UTILITIES
  // =========================================================================
  const state = {
    tab: 'portal',
    flow: 'WS_CBPOL',
    startYear: '2020',
    selectedCountries: ['KR', 'US', 'XM', 'JP'],
    liveMode: false,
    portalSnapshot: null,
    portalRequest: 0,
    portalController: null,
    parserProvenance: { source_kind: 'user_input_unverified' },
    portalSeries: {}, // { cty: [{ period, value }] }
    lastRawCsv: '',
    lastModelCard: null,
    parsedRows: [],
    parsedHeaders: []
  };

  const $ = (id) => document.getElementById(id);

  function showToast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => { t.hidden = true; }, 2400);
  }

  function escHtml(s) {
    return String(s).replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // Robust RFC-4180 CSV line parser
  function parseCsvText(text) {
    const rows = [];
    let cur = [];
    let field = '';
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"' && text[i + 1] === '"') {
          field += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        cur.push(field);
        field = '';
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        cur.push(field);
        field = '';
        if (cur.length > 1 || (cur.length === 1 && cur[0].trim() !== '')) {
          rows.push(cur);
        }
        cur = [];
      } else {
        field += ch;
      }
    }
    if (field.length > 0 || cur.length > 0) {
      cur.push(field);
      rows.push(cur);
    }
    return rows;
  }

  // Calendar axes are opt-in: only the BIS Portal uses observed monthly/quarterly dates.
  function periodOrdinal(period, frequency) {
    const match = frequency === 'M' ? /^(\d{4})-(0[1-9]|1[0-2])$/.exec(period)
      : frequency === 'Q' ? /^(\d{4})-Q([1-4])$/.exec(period) : null;
    return match ? Number(match[1]) * (frequency === 'M' ? 12 : 4) + Number(match[2]) - 1 : null;
  }

  function ordinalPeriod(ordinal, frequency) {
    const perYear = frequency === 'M' ? 12 : 4;
    const year = String(Math.floor(ordinal / perYear)).padStart(4, '0');
    const part = ordinal % perYear + 1;
    return frequency === 'M' ? `${year}-${String(part).padStart(2, '0')}` : `${year}-Q${part}`;
  }

  // Generic SVG multi-line chart renderer (zero CDN)
  function renderLineSvg(container, seriesList, opts = {}) {
    const calendar = opts.calendarFrequency === 'M' || opts.calendarFrequency === 'Q';
    // The Portal chart has 8px padding on both sides. Use actual content width
    // on small screens so labels are not scaled down with a 760px viewBox.
    const measured = Number(container.clientWidth) - 16;
    const W = calendar && measured > 0 ? Math.max(200, Math.min(760, measured)) : 760;
    const H = 290;
    const padL = 52, padR = 20, padT = 18, padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const allPeriods = Array.from(new Set(seriesList.flatMap((s) => s.points.map((p) => p.x)))).sort();
    if (allPeriods.length === 0) {
      container.innerHTML = '<p class="muted" style="padding:20px;text-align:center;">표시할 시계열 데이터가 없습니다.</p>';
      return;
    }

    const vals = [];
    seriesList.forEach((s) => s.points.forEach((p) => {
      if (Number.isFinite(p.y)) vals.push(p.y);
      if (Number.isFinite(p.lo)) vals.push(p.lo);
      if (Number.isFinite(p.hi)) vals.push(p.hi);
    }));
    if (opts.refLines) opts.refLines.forEach((r) => vals.push(r.y));

    let minY = Math.min(...vals);
    let maxY = Math.max(...vals);
    if (minY === maxY) { minY -= 1; maxY += 1; }
    const margin = (maxY - minY) * 0.1;
    minY -= margin;
    maxY += margin;

    const ordinals = calendar ? allPeriods.map(p => periodOrdinal(p, opts.calendarFrequency)) : [];
    const useCalendar = calendar && ordinals.every(Number.isFinite);
    const start = useCalendar ? ordinals[0] : 0;
    const span = useCalendar ? ordinals[ordinals.length - 1] - start : allPeriods.length - 1;
    const xOf = (idx) => padL + (span === 0 ? plotW / 2 : (idx / span) * plotW);
    const yOf = (v) => padT + ((maxY - v) / (maxY - minY)) * plotH;
    const pIndex = new Map(allPeriods.map((p, i) => [p, useCalendar ? ordinals[i] - start : i]));

    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${escHtml(opts.ariaLabel || '시계열 차트')}">`;

    // Horizontal gridlines
    const ticks = 5;
    for (let i = 0; i <= ticks; i++) {
      const v = minY + ((maxY - minY) * i) / ticks;
      const y = yOf(v);
      svg += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="currentColor" stroke-opacity="0.12" stroke-width="1"/>`;
      svg += `<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="currentColor" fill-opacity="0.65">${v.toFixed(1)}</text>`;
    }

    // Optional reference lines (e.g. Basel III +2%p / +10%p or 0 line)
    if (opts.refLines) {
      opts.refLines.forEach((rl) => {
        const y = yOf(rl.y);
        svg += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="${rl.color}" stroke-dasharray="5 4" stroke-width="1.3" stroke-opacity="0.8"/>`;
        svg += `<text x="${W - padR - 4}" y="${(y - 4).toFixed(1)}" text-anchor="end" font-size="10" font-weight="700" fill="${rl.color}">${escHtml(rl.label)}</text>`;
      });
    }

    // Optional shaded bands (fan chart)
    seriesList.forEach((s) => {
      if (!s.band) return;
      const valid = s.points.filter((p) => Number.isFinite(p.lo) && Number.isFinite(p.hi));
      if (valid.length < 2) return;
      const top = valid.map((p) => `${xOf(pIndex.get(p.x)).toFixed(1)},${yOf(p.hi).toFixed(1)}`).join(' ');
      const bot = valid.slice().reverse().map((p) => `${xOf(pIndex.get(p.x)).toFixed(1)},${yOf(p.lo).toFixed(1)}`).join(' ');
      svg += `<polygon points="${top} ${bot}" fill="${s.color}" fill-opacity="${s.bandOpacity || 0.14}"/>`;
    });

    // Lines
    seriesList.forEach((s) => {
      const valid = s.points.filter((p) => Number.isFinite(p.y));
      if (valid.length === 0) return;
      const breaks = (a, b) => useCalendar && pIndex.get(b.x) - pIndex.get(a.x) !== 1;
      const d = valid.map((p, idx) => `${idx === 0 || breaks(valid[idx - 1], p) ? 'M' : 'L'}${xOf(pIndex.get(p.x)).toFixed(1)},${yOf(p.y).toFixed(1)}`).join(' ');
      const dash = s.dashed ? 'stroke-dasharray="6 4"' : '';
      svg += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2.2}" ${dash} stroke-linejoin="round" stroke-linecap="round"/>`;
      // Keep the final marker, and make isolated observations (including 0) visible.
      valid.forEach((p, idx) => {
        const isolated = useCalendar && (idx === 0 || breaks(valid[idx - 1], p)) &&
          (idx === valid.length - 1 || breaks(p, valid[idx + 1]));
        if (idx === valid.length - 1 || isolated) {
          svg += `<circle cx="${xOf(pIndex.get(p.x)).toFixed(1)}" cy="${yOf(p.y).toFixed(1)}" r="3.2" fill="${s.color}"/>`;
        }
      });
    });

    // Calendar labels show elapsed periods, including periods without a point.
    if (useCalendar) {
      const count = Math.min(span + 1, Math.max(2, Math.min(6, Math.floor(plotW / 86) + 1)));
      for (let i = 0; i < count; i++) {
        const offset = count === 1 ? 0 : Math.round(i * span / (count - 1));
        const anchor = count === 1 ? 'middle' : i === 0 ? 'start' : i === count - 1 ? 'end' : 'middle';
        svg += `<text x="${xOf(offset).toFixed(1)}" y="${H - 10}" text-anchor="${anchor}" font-size="10.5" fill="currentColor" fill-opacity="0.65">${ordinalPeriod(start + offset, opts.calendarFrequency)}</text>`;
      }
    } else {
      // Other charts retain their existing categorical labels.
      const step = Math.max(1, Math.floor((allPeriods.length - 1) / 6));
      for (let i = 0; i < allPeriods.length; i += step) {
        const x = xOf(i);
        svg += `<text x="${x.toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="10.5" fill="currentColor" fill-opacity="0.65">${escHtml(allPeriods[i])}</text>`;
      }
      if ((allPeriods.length - 1) % step !== 0) {
        const lastIdx = allPeriods.length - 1;
        svg += `<text x="${xOf(lastIdx).toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="10.5" fill="currentColor" fill-opacity="0.65">${escHtml(allPeriods[lastIdx])}</text>`;
      }
    }

    svg += '</svg>';
    container.innerHTML = svg;
  }

  // =========================================================================
  // 3. TAB 1: BIS DATA PORTAL (LIVE SDMX v2 + FALLBACK)
  // =========================================================================
  function buildBisApiUrl(flow, countries, startYear) {
    const key = FLOW_META[flow].keyFn(countries.length ? countries : ['KR', 'US']);
    return `https://stats.bis.org/api/v2/data/dataflow/BIS/${flow}/1.0/${key}?startPeriod=${startYear}&format=csv`;
  }

  function getFallbackSeries(flow, countries, startYear) {
    const startNum = Number(startYear);
    const out = {};
    const rows = ['TIME_PERIOD,REF_AREA,OBS_VALUE,DATAFLOW'];
    countries.forEach((cty) => {
      const arr = FALLBACK_DATA[flow][cty] || [];
      out[cty] = [];
      FALLBACK_PERIODS.forEach((p, idx) => {
        if (Number(p.slice(0, 4)) >= startNum && arr[idx] != null) {
          out[cty].push({ period: p, value: arr[idx] });
          rows.push(`${p},${cty},${arr[idx]},${flow}`);
        }
      });
    });
    return { series: out, csv: rows.join('\n') };
  }

  // Official flat CSV headers use coded values (e.g. R: Real) and may
  // place EER unit information on a separate series-metadata row.
  const SERIES_SCHEMA = {
    WS_CBPOL: { country: 'REF_AREA', dimensions: {}, unit: '368', multiplier: true },
    WS_EER: { country: 'REF_AREA', dimensions: { EER_TYPE: 'R', EER_BASKET: 'B' }, unit: '882', multiplier: false },
    WS_CREDIT_GAP: { country: 'BORROWERS_CTY', dimensions: { TC_BORROWERS: 'P', TC_LENDERS: 'A', CG_DTYPE: 'C' }, unit: '770', multiplier: true }
  };

  function parseBisSdmxCsv(csvText, countries, flow, startYear) {
    const schema = SERIES_SCHEMA[flow];
    if (!schema) return null;
    const freq = FLOW_META[flow].freq;
    const rows = parseCsvText(csvText);
    if (rows.length < 2) return null;
    const header = rows[0].map(h => h.trim().replace(/^\uFEFF/, '').split(':')[0].toUpperCase());
    if (new Set(header).size !== header.length) return null;
    const flowCols = ['STRUCTURE_ID', 'DATAFLOW'].filter(k => header.includes(k));
    const required = ['FREQ', schema.country, 'TIME_PERIOD', 'OBS_VALUE', 'UNIT_MEASURE', ...Object.keys(schema.dimensions)];
    if (schema.multiplier) required.push('UNIT_MULT');
    if (!flowCols.length || !required.every(k => header.includes(k))) return null;
    const idx = Object.fromEntries(header.map((v, i) => [v, i]));
    const get = (r, k) => (r[idx[k]] ?? '').trim();
    const code = (r, k) => get(r, k).split(':')[0].trim();
    const flowMatches = r => flowCols.every(k => {
      const raw = get(r, k);
      return raw === `BIS,${flow},1.0` || raw === `BIS:${flow}(1.0)` || raw.startsWith(`BIS:${flow}(1.0):`);
    });
    const dimsMatch = r => Object.entries(schema.dimensions).every(([k,v]) => code(r,k) === v);
    const map = Object.fromEntries(countries.map(c => [c, []]));
    const seen = new Set();
    const eerUnits = new Set();
    const periodPattern = freq === 'M' ? /^\d{4}-(0[1-9]|1[0-2])$/ : /^\d{4}-Q[1-4]$/;
    const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
    // In the official EER flat archive the 2020=100 unit is on a
    // distinct (frequency/period/value empty) row for the country/type/basket.
    if (flow === 'WS_EER') for (const r of rows.slice(1)) {
      const c = code(r, schema.country);
      if (!get(r,'TIME_PERIOD') && !get(r,'OBS_VALUE') && !code(r,'FREQ') && Object.hasOwn(map,c) && flowMatches(r) && dimsMatch(r)) {
        if (code(r,'UNIT_MEASURE') && code(r,'UNIT_MEASURE') !== schema.unit) return null;
        if (code(r,'UNIT_MEASURE') === schema.unit) eerUnits.add(c);
      }
    }
    for (const r of rows.slice(1)) {
      if (r.length !== header.length) return null;
      const cty = code(r, schema.country);
      const period = get(r, 'TIME_PERIOD');
      const raw = get(r, 'OBS_VALUE');
      if (!period && !raw) continue; // non-observation metadata
      // Do not accept a different series just because its numeric value is finite.
      if (!Object.hasOwn(map,cty) || !flowMatches(r) || !dimsMatch(r) || code(r,'FREQ') !== freq || !periodPattern.test(period)) return null;
      const unit = code(r,'UNIT_MEASURE'), mult = code(r,'UNIT_MULT');
      if (unit !== schema.unit && !(flow === 'WS_EER' && !unit && eerUnits.has(cty))) return null;
      if (schema.multiplier ? mult !== '0' : mult !== '' && mult !== '0') return null;
      if (Number(period.slice(0,4)) < Number(startYear)) continue;
      if (raw === '' || /^(?:NA|NAN)$/i.test(raw)) continue;
      if (!decimal.test(raw) || !Number.isFinite(Number(raw))) return null;
      const key = `${cty}|${period}`;
      if (seen.has(key)) return null;
      seen.add(key);
      map[cty].push({ period, value: Number(raw) });
    }
    let total = 0;
    Object.keys(map).forEach(c => {
      map[c].sort((a,b) => a.period.localeCompare(b.period));
      total += map[c].length;
    });
    return total > 0 ? map : null;
  }

  function setPortalExports(enabled) {
    for (const id of ['btn-bis-csv', 'btn-bis-json', 'btn-parser-load-live']) $(id).disabled = !enabled;
  }

  function makePortalSnapshot(flow, countries, startYear, url, live, reason, series) {
    return {
      schema_version: 2,
      source_kind: live ? 'bis_api_response' : 'embedded_unverified_demo',
      source: live ? 'Bank for International Settlements (BIS)' : 'stock-tools-hub embedded demonstration; observation provenance unverified',
      notice: 'Independent unofficial Korean web workbench; not endorsed by BIS. Demo is not verified official statistics.',
      dataflow: flow, live_api: live,
      frequency: live ? FLOW_META[flow].freq : 'Q', unit: FLOW_META[flow].unit,
      requested_countries: [...countries], requested_start_year: Number(startYear),
      requested_url: url, checked_at: new Date().toISOString(),
      retrieved_at: live ? new Date().toISOString() : null,
      fallback_reason: live ? null : reason,
      missing_countries: countries.filter(c => !series[c]?.length),
      series
    };
  }

  function portalCsv(snapshot) {
    const keys = ['TIME_PERIOD','REF_AREA','OBS_VALUE','DATAFLOW','unit','frequency','source_kind','source','checked_at','retrieved_at','imported_at','reference_url','requested_url','fallback_reason','requested_countries','missing_countries','notice'];
    const quote = value => '"' + String(value ?? '').replace(/"/g, '""') + '"';
    return [keys.join(','), ...Object.entries(snapshot.series).flatMap(([country, rows]) => rows.map(row =>
      [row.period,country,row.value,snapshot.dataflow,snapshot.unit,snapshot.frequency,snapshot.source_kind,snapshot.source,snapshot.checked_at,snapshot.retrieved_at,snapshot.imported_at,snapshot.reference_url,snapshot.requested_url,snapshot.fallback_reason,snapshot.requested_countries.join('|'),snapshot.missing_countries.join('|'),snapshot.notice].map(quote).join(',')
    ))].join('\n');
  }

  function yearAgo(arr, last) {
    if (!last) return null;
    const period = `${Number(last.period.slice(0, 4)) - 1}${last.period.slice(4)}`;
    return arr.find(row => row.period === period) || null;
  }

  function beginPortalRequest(message) {
    const request = ++state.portalRequest;
    state.portalController?.abort();
    state.portalController = null;
    state.portalSnapshot = null;
    state.portalSeries = {};
    state.lastRawCsv = '';
    setPortalExports(false);
    $('portal-url').value = buildBisApiUrl(state.flow, state.selectedCountries, state.startYear);
    $('portal-kpis').innerHTML = '';
    $('portal-tbody').innerHTML = '';
    $('portal-legend').innerHTML = '';
    $('portal-chart-title').textContent = '조회 중';
    $('portal-chart').textContent = message;
    $('portal-footnote').textContent = '';
    const badge = $('api-mode-badge');
    badge.className = 'badge';
    badge.textContent = message;
    return request;
  }

  const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

  async function importPortalCsv(file) {
    const request = beginPortalRequest('로컬 CSV 검증 중...');
    const flow = state.flow;
    const countries = [...state.selectedCountries];
    const startYear = state.startYear;
    const badge = $('api-mode-badge');
    try {
      if (!file || !Number.isFinite(file.size) || file.size <= 0 || file.size > MAX_IMPORT_BYTES) throw Error('CSV 파일은 2MB 이하만 지원합니다.');
      const text = await file.text();
      if (request !== state.portalRequest) return false;
      if (new TextEncoder().encode(text).length > MAX_IMPORT_BYTES) throw Error('CSV 파일 용량 초과');
      const series = parseBisSdmxCsv(text, countries, flow, startYear);
      if (!series) throw Error('선택한 흐름·국가·월/분기·단위가 일치하는 BIS SDMX CSV가 필요합니다.');
      const snapshot = makePortalSnapshot(flow, countries, startYear, null, false, null, series);
      Object.assign(snapshot, {
        source_kind: 'bis_csv_user_import',
        source: 'User-provided BIS-format CSV; publisher and data vintage not independently verified',
        notice: 'Local user import; schema validated only, not a live API response or certified official data.',
        frequency: FLOW_META[flow].freq, imported_at: new Date().toISOString(),
        reference_url: 'https://data.bis.org/help/export'
      });
      state.liveMode = false;
      state.portalSeries = series;
      state.portalSnapshot = snapshot;
      // Only canonical numeric rows, not user-controlled source headers or raw metadata.
      state.lastRawCsv = portalCsv(snapshot);
      badge.className = 'badge warn';
      badge.textContent = '사용자 BIS 형식 CSV · 원본 미인증';
      setPortalExports(true);
      renderPortalView();
      return true;
    } catch (e) {
      if (request !== state.portalRequest) return false;
      state.portalSnapshot = null;
      state.portalSeries = {};
      state.lastRawCsv = '';
      setPortalExports(false);
      badge.className = 'badge warn';
      badge.textContent = '로컬 CSV 검증 실패';
      $('portal-chart-title').textContent = 'CSV 불러오기 실패';
      $('portal-chart').textContent = e.message || 'CSV 읽기 실패';
      $('portal-footnote').textContent = '이전 결과를 지웠습니다. 조건과 파일을 확인한 뒤 다시 불러오세요.';
      return false;
    }
  }

  async function loadPortalData(tryLive = true) {
    const request = beginPortalRequest('BIS API 조회 중...');
    const flow = state.flow;
    const ctys = [...(state.selectedCountries.length ? state.selectedCountries : ['KR'])];
    const startYear = state.startYear;
    const url = buildBisApiUrl(flow, ctys, startYear);
    const badge = $('api-mode-badge');
    let reason = 'live_not_requested';
    let result = null;
    if (tryLive) {
      const ctrl = new AbortController();
      state.portalController = ctrl;
      const timer = setTimeout(() => ctrl.abort(), 7000);
      try {
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) reason = `HTTP ${res.status}`;
        else {
          const text = await res.text();
          const parsed = parseBisSdmxCsv(text, ctys, flow, startYear);
          if (parsed) result = { series: parsed, csv: text };
          else reason = 'empty_or_invalid_response';
        }
      } catch (e) {
        reason = ctrl.signal.aborted ? 'timeout_or_cancelled' : 'network_or_cors';
      } finally {
        clearTimeout(timer);
      }
    }
    if (request !== state.portalRequest) return false;
    state.portalController = null;
    const live = result !== null;
    result ??= getFallbackSeries(flow, ctys, startYear);
    state.liveMode = live;
    state.portalSeries = result.series;
    state.lastRawCsv = result.csv;
    state.portalSnapshot = makePortalSnapshot(flow, ctys, startYear, url, live, reason, result.series);
    badge.className = live ? 'badge good' : 'badge warn';
    badge.textContent = live ? 'BIS API 응답 수신' : '내장 예시 (공식 실측 아님)';
    setPortalExports(true);
    renderPortalView();
    return true;
  }

  function renderPortalChart() {
    if (!state.portalSnapshot) return;
    const meta = FLOW_META[state.flow];
    const ctys = state.selectedCountries.length ? state.selectedCountries : ['KR'];
    // Chart
    const seriesList = ctys.map((c) => ({
      name: c,
      color: COUNTRIES[c].color,
      points: (state.portalSeries[c] || []).map((p) => ({ x: p.period, y: p.value }))
    }));

    const refLines = [];
    if (state.flow === 'WS_CREDIT_GAP') {
      refLines.push({ y: 2, color: '#d97706', label: '공통 참고 하한 +2%p' });
      refLines.push({ y: 10, color: '#dc2626', label: '공통 참고 상한 +10%p' });
    } else if (state.flow === 'WS_EER') {
      refLines.push({ y: 100, color: '#64748b', label: '기준선 2020=100' });
    }

    renderLineSvg($('portal-chart'), seriesList, { ariaLabel: meta.title, refLines, calendarFrequency: state.portalSnapshot.frequency });
  }

  function renderPortalView() {
    const meta = FLOW_META[state.flow];
    const ctys = state.selectedCountries.length ? state.selectedCountries : ['KR'];
    const snapshot = state.portalSnapshot;
    const imported = snapshot.source_kind === 'bis_csv_user_import';
    const example = !snapshot.live_api && !imported;
    const prefix = imported ? 'CSV · ' : example ? '예시 · ' : '';
    $('portal-chart-title').textContent = `${meta.title} (${snapshot.live_api ? 'BIS API 응답' : imported ? '로컬 CSV · 원본 미인증' : '내장 분기 예시 · 실측 미검증'})`;

    // Legend
    $('portal-legend').innerHTML = ctys.map((c) => `
      <span class="leg-item"><i class="sw" style="background:${COUNTRIES[c].color}"></i>${COUNTRIES[c].name} (${c})</span>
    `).join('');

    // KPIs (top 4 selected countries)
    const kpiHtml = ctys.slice(0, 4).map((c) => {
      const arr = state.portalSeries[c] || [];
      const last = arr[arr.length - 1];
      const prev = yearAgo(arr, last);
      const diff = prev ? last.value - prev.value : null;
      const sign = diff > 0 ? '+' : '';
      const changeUnit = meta.unit === 'idx' ? 'pt' : '%p';
      return `
        <div class="kpi">
          <span class="kpi-label">${prefix}${COUNTRIES[c].name} (${c}) · ${last ? last.period : '-'}</span>
          <strong class="kpi-val">${last ? last.value.toFixed(2) : '-'}${meta.unit === 'idx' ? '' : meta.unit}</strong>
          <span class="kpi-sub">1년 전 ${prev ? `${escHtml(prev.period)} 대비 ${sign}${diff.toFixed(2)}${changeUnit}` : '동일 시점 없음'}</span>
        </div>
      `;
    }).join('');
    $('portal-kpis').innerHTML = kpiHtml;

    renderPortalChart();

    const reasonLabels = { network_or_cors: '네트워크 또는 CORS', timeout_or_cancelled: '시간 초과', empty_or_invalid_response: '빈 응답 또는 시계열·단위 검증 실패', live_not_requested: '조회하지 않음' };
    const missing = snapshot.missing_countries.length ? ` · 미수신 국가: ${snapshot.missing_countries.join(', ')}` : '';
    $('portal-footnote').innerHTML = `
      <span>${escHtml(meta.desc)}</span>
      <span>가로축은 경과 월·분기 기준입니다. 선이 끊긴 구간은 해당 국가의 관측값이 없는 기간이며, 0으로 채우지 않습니다.</span>
      <span>${snapshot.live_api ? '출처: Bank for International Settlements (BIS) · API 응답 수신 UTC ' + escHtml(snapshot.retrieved_at) : imported ? '사용자가 제공한 BIS 형식 파일 · 스키마만 검증 · 브라우저에 가져온 UTC ' + escHtml(snapshot.imported_at) + ' · 원본·공표일 미인증' : '내장 분기 예시(2018Q1–2026Q1) · 관측 출처/공표 시점 미검증 · 조회 실패: ' + escHtml(reasonLabels[snapshot.fallback_reason] || snapshot.fallback_reason) + ' · 확인 UTC ' + escHtml(snapshot.checked_at)}${escHtml(missing)}. 수신 시각은 공표일이 아닙니다.</span>
      ${state.flow === 'WS_CREDIT_GAP' ? '<span>+2/+10%p는 CCyB 공통 참고구간이며 위기 경보·정책 결정이 아닙니다. <a href="https://www.bis.org/committees/bcbs/basel-consolidated-guidelines/module/cad/20" target="_blank" rel="noopener noreferrer">BCBS 지침</a></span>' : ''}
    `;

    // Table
    $('portal-tbody').innerHTML = ctys.map((c) => {
      const arr = state.portalSeries[c] || [];
      if (!arr.length) return `<tr><td>${COUNTRIES[c].name}</td><td class="mono">${c}</td><td colspan="6" class="muted">데이터 없음</td></tr>`;
      const last = arr[arr.length - 1];
      const prev = yearAgo(arr, last);
      const diff = prev ? last.value - prev.value : null;
      const hi = Math.max(...arr.map((x) => x.value));
      const lo = Math.min(...arr.map((x) => x.value));
      let label = '지표값 참고';
      if (state.flow === 'WS_CREDIT_GAP') {
        label = last.value >= 10 ? '공통 참고 상한 이상' : last.value >= 2 ? '공통 참고 범위' : '공통 참고 하한 미만';
      } else if (state.flow === 'WS_EER') {
        label = last.value < 100 ? '지수 100 미만' : last.value > 100 ? '지수 100 초과' : '지수 100';
      }
      const diag = `<span class="status-pill">${prefix}${label}</span>`;
      return `
        <tr>
          <td><strong>${COUNTRIES[c].name}</strong></td>
          <td class="mono">${c}</td>
          <td class="num mono">${last.value.toFixed(2)}</td>
          <td class="num mono">${diff === null ? '—' : `${diff >= 0 ? '+' : ''}${diff.toFixed(2)} (${escHtml(prev.period)})`}</td>
          <td class="num mono">${hi.toFixed(2)}</td>
          <td class="num mono">${lo.toFixed(2)}</td>
          <td class="mono">${escHtml(last.period)}</td>
          <td>${diag}</td>
        </tr>
      `;
    }).join('');
  }

  // =========================================================================
  // 4. TAB 2: GINGADO ML PIPELINE (Augmenter + Benchmark + ModelCard)
  // =========================================================================
  function solveLinearSystem(A, b) {
    const n = b.length;
    const M = A.map((row, i) => [...row, b[i]]);
    for (let i = 0; i < n; i++) {
      let maxRow = i;
      for (let k = i + 1; k < n; k++) {
        if (Math.abs(M[k][i]) > Math.abs(M[maxRow][i])) maxRow = k;
      }
      [M[i], M[maxRow]] = [M[maxRow], M[i]];
      const piv = M[i][i] || 1e-10;
      for (let j = i; j <= n; j++) M[i][j] /= piv;
      for (let k = 0; k < n; k++) {
        if (k === i) continue;
        const f = M[k][i];
        for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j];
      }
    }
    return M.map((r) => r[n]);
  }

  function fitRidge(X, y, alpha) {
    const n = X.length;
    const p = X[0].length;
    const XtX = Array.from({ length: p }, () => Array(p).fill(0));
    const Xty = Array(p).fill(0);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < p; j++) {
        Xty[j] += X[i][j] * y[i];
        for (let k = 0; k < p; k++) XtX[j][k] += X[i][j] * X[i][k];
      }
    }
    for (let j = 1; j < p; j++) XtX[j][j] += alpha; // do not penalize intercept (col 0)
    const w = solveLinearSystem(XtX, Xty);
    return {
      weights: w,
      predict: (rows) => rows.map((r) => r.reduce((acc, v, j) => acc + v * w[j], 0))
    };
  }

  // Bagged Decision Stump Ensemble (deterministic bootstrap RF-style benchmark)
  function fitBaggedBenchmark(X, y, nTrees = 24) {
    const n = X.length;
    const p = X[0].length;
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const trees = [];
    for (let t = 0; t < nTrees; t++) {
      const idx = Array.from({ length: n }, () => Math.floor(rand() * n));
      let bestErr = Infinity;
      let best = { feat: 1, thr: 0, leftVal: 0, rightVal: 0 };
      for (let f = 1; f < p; f++) {
        const vals = idx.map((i) => X[i][f]).sort((a, b) => a - b);
        const candidates = [vals[Math.floor(n * 0.25)], vals[Math.floor(n * 0.5)], vals[Math.floor(n * 0.75)]];
        candidates.forEach((thr) => {
          let lSum = 0, lCnt = 0, rSum = 0, rCnt = 0;
          idx.forEach((i) => {
            if (X[i][f] <= thr) { lSum += y[i]; lCnt++; }
            else { rSum += y[i]; rCnt++; }
          });
          if (!lCnt || !rCnt) return;
          const lMean = lSum / lCnt;
          const rMean = rSum / rCnt;
          let err = 0;
          idx.forEach((i) => {
            const pred = X[i][f] <= thr ? lMean : rMean;
            err += (y[i] - pred) ** 2;
          });
          if (err < bestErr) {
            bestErr = err;
            best = { feat: f, thr, leftVal: lMean, rightVal: rMean };
          }
        });
      }
      trees.push(best);
    }

    return {
      predict: (rows) => rows.map((r) => {
        let s = 0;
        for (let t = 0; t < trees.length; t++) {
          const tr = trees[t];
          s += r[tr.feat] <= tr.thr ? tr.leftVal : tr.rightVal;
        }
        return s / trees.length;
      })
    };
  }

  function calcMetrics(actual, pred) {
    const n = actual.length;
    let mse = 0, mae = 0, meanA = actual.reduce((a, b) => a + b, 0) / n;
    let sst = 0, dirOk = 0;
    for (let i = 0; i < n; i++) {
      const e = actual[i] - pred[i];
      mse += e * e;
      mae += Math.abs(e);
      sst += (actual[i] - meanA) ** 2;
      if (i > 0) {
        const da = actual[i] - actual[i - 1];
        const dp = pred[i] - actual[i - 1];
        if ((da >= 0 && dp >= 0) || (da < 0 && dp < 0)) dirOk++;
      }
    }
    return {
      rmse: Math.sqrt(mse / n),
      mae: mae / n,
      r2: sst > 1e-9 ? 1 - mse / sst : 0,
      dirAcc: n > 1 ? (dirOk / (n - 1)) * 100 : 100
    };
  }

  function runGingado() {
    const cty = $('ggd-country').value;
    const lag = Number($('in-ggd-lag').value);
    const alpha = Number($('in-ggd-alpha').value);
    const splitPct = Number($('in-ggd-split').value) / 100;

    $('v-ggd-lag').textContent = String(lag);
    $('v-ggd-alpha').textContent = alpha.toFixed(2);
    $('v-ggd-split').textContent = `${Math.round(splitPct * 100)}%`;

    const activeFeats = Array.from(document.querySelectorAll('#ggd-features .chip-toggle.active')).map((b) => b.dataset.feat);
    const ySeries = FALLBACK_DATA.WS_CBPOL[cty];
    const usSeries = FALLBACK_DATA.WS_CBPOL.US;
    const reerSeries = FALLBACK_DATA.WS_EER[cty];
    const cgapSeries = FALLBACK_DATA.WS_CREDIT_GAP[cty];

    const featNames = ['Intercept'];
    for (let l = 1; l <= lag; l++) featNames.push(`${cty}_Rate(t-${l})`);
    if (activeFeats.includes('us_rate')) featNames.push('US_Rate(t-1)');
    if (activeFeats.includes('reer')) featNames.push(`${cty}_REER(t-1)`);
    if (activeFeats.includes('cgap')) featNames.push(`${cty}_CreditGap(t-1)`);

    const X = [], y = [], periods = [];
    for (let t = lag; t < ySeries.length; t++) {
      const row = [1];
      for (let l = 1; l <= lag; l++) row.push(ySeries[t - l]);
      if (activeFeats.includes('us_rate')) row.push(usSeries[t - 1]);
      if (activeFeats.includes('reer')) row.push((reerSeries[t - 1] - 100) / 10);
      if (activeFeats.includes('cgap')) row.push(cgapSeries[t - 1] / 10);
      X.push(row);
      y.push(ySeries[t]);
      periods.push(FALLBACK_PERIODS[t]);
    }

    const splitIdx = Math.max(6, Math.min(X.length - 4, Math.floor(X.length * splitPct)));
    const Xtr = X.slice(0, splitIdx), ytr = y.slice(0, splitIdx);
    const Xte = X.slice(splitIdx), yte = y.slice(splitIdx), pte = periods.slice(splitIdx);

    const ridge = fitRidge(Xtr, ytr, alpha);
    const bench = fitBaggedBenchmark(Xtr, ytr, 24);
    const predRidge = ridge.predict(Xte);
    const predBench = bench.predict(Xte);

    const mRidge = calcMetrics(yte, predRidge);
    const mBench = calcMetrics(yte, predBench);
    const winner = mRidge.rmse <= mBench.rmse ? 'Candidate (Ridge)' : 'Bagged Stump (local)';

    $('ggd-kpis').innerHTML = `
      <div class="kpi"><span class="kpi-label">Ridge RMSE (검증)</span><strong class="kpi-val">${mRidge.rmse.toFixed(3)}%p</strong><span class="kpi-sub">MAE ${mRidge.mae.toFixed(3)} · R² ${mRidge.r2.toFixed(2)}</span></div>
      <div class="kpi"><span class="kpi-label">Benchmark RMSE (Bagged)</span><strong class="kpi-val">${mBench.rmse.toFixed(3)}%p</strong><span class="kpi-sub">MAE ${mBench.mae.toFixed(3)} · R² ${mBench.r2.toFixed(2)}</span></div>
      <div class="kpi"><span class="kpi-label">방향성 적중률 (Ridge)</span><strong class="kpi-val">${mRidge.dirAcc.toFixed(1)}%</strong><span class="kpi-sub">검증 표본 ${yte.length}분기</span></div>
      <div class="kpi"><span class="kpi-label">우세 모델</span><strong class="kpi-val" style="font-size:15px;color:var(--good)">${winner}</strong><span class="kpi-sub">증강 변수 ${featNames.length - 1}개</span></div>
    `;

    renderLineSvg($('ggd-chart'), [
      { name: 'Actual', color: '#2563eb', points: pte.map((p, i) => ({ x: p, y: yte[i] })) },
      { name: 'Benchmark', color: '#16a34a', dashed: true, points: pte.map((p, i) => ({ x: p, y: predBench[i] })) },
      { name: 'Ridge', color: '#d97706', points: pte.map((p, i) => ({ x: p, y: predRidge[i] })) }
    ], { ariaLabel: '내장 예시 예측 비교' });

    // Feature importance bars (abs weights excluding intercept)
    const imp = featNames.slice(1).map((name, i) => ({ name, val: Math.abs(ridge.weights[i + 1]), raw: ridge.weights[i + 1] }));
    const maxImp = Math.max(...imp.map((x) => x.val), 0.01);
    $('ggd-importance').innerHTML = imp.map((item) => `
      <div class="bar-row">
        <span class="mono" style="font-size:11.5px;">${escHtml(item.name)}</span>
        <div class="bar-track"><div class="bar-fill ${item.raw >= 0 ? '' : 'warn'}" style="width:${((item.val / maxImp) * 100).toFixed(1)}%"></div></div>
        <span class="mono" style="text-align:right;">${item.raw >= 0 ? '+' : ''}${item.raw.toFixed(2)}</span>
      </div>
    `).join('');

    // ModelCard JSON
    const modelCard = {
      schema: 'stock-tools-hub.demo-model-card/v2',
      model_details: {
        developer: 'stock-tools-hub (independent open-source web workbench)',
        model_date: new Date().toISOString().slice(0, 10),
        model_type: `Ridge Regression (alpha=${alpha}) vs Bagged Stump Benchmark`,
        license: 'Web app: MIT | Inspired by bis-med-it/gingado (Apache-2.0)'
      },
      intended_use: {
        primary_uses: `Educational comparison on embedded example policy rates for ${COUNTRIES[cty].name} (${cty})`,
        out_of_scope_uses: 'Not investment advice, not live-data validation, not an official BIS or gingado forecast'
      },
      data_provenance: {
        source: 'stock-tools-hub embedded quarterly demonstration; observation provenance unverified',
        source_kind: 'embedded_unverified_demo',
        live_api: false,
        frequency: 'Q',
        dataflow_examples: ['WS_CBPOL', 'WS_EER', 'WS_CREDIT_GAP'],
        target_country: cty,
        train_period: [periods[0], periods[splitIdx - 1]],
        test_period: [pte[0], pte[pte.length - 1]],
        augmented_features: featNames.slice(1),
        train_samples: Xtr.length,
        test_samples: Xte.length,
        translation_notice: 'Korean UI labels are unofficial translations'
      },
      metrics: {
        ridge_candidate: { rmse: Number(mRidge.rmse.toFixed(4)), mae: Number(mRidge.mae.toFixed(4)), r2: Number(mRidge.r2.toFixed(4)), directional_accuracy_pct: Number(mRidge.dirAcc.toFixed(1)) },
        local_bagged_stump_benchmark: { rmse: Number(mBench.rmse.toFixed(4)), mae: Number(mBench.mae.toFixed(4)), r2: Number(mBench.r2.toFixed(4)) }
      },
      ethical_considerations: {
        caveats: 'Embedded examples only, not an official gingado execution; small quarterly sample size; structural regime breaks (e.g. pandemic or inflation shocks) can degrade linear extrapolation.'
      }
    };
    state.lastModelCard = modelCard;
    $('ggd-model-card').textContent = JSON.stringify(modelCard, null, 2);

    $('ggd-py-code').textContent = `pip install gingado scikit-learn
python -c "
from gingado.augmentation import AugmentSDMX
from gingado.benchmark import RegressionBenchmark
from gingado.model_documentation import ModelCard
# BIS SDMX 증강 (WS_CBPOL, WS_EER, WS_CREDIT_GAP)
aug = AugmentSDMX(sources={'BIS': ['WS_CBPOL', 'WS_EER', 'WS_CREDIT_GAP']})
# 자동 벤치마크 비교 및 ModelCard JSON 생성
bench = RegressionBenchmark()
card = ModelCard()
print('gingado pipeline ready for ${cty} (lag=${lag}, alpha=${alpha})')
"`;
  }

  // =========================================================================
  // 5. TAB 3: BISTRO CONDITIONAL MACRO SCENARIO FORECASTER
  // =========================================================================
  function runBistro() {
    const cty = $('bistro-target').value;
    const horizon = Number($('in-bistro-h').value);
    const usShockBp = Number($('in-bistro-us').value);
    const reerShockPct = Number($('in-bistro-reer').value);
    const cgapShock = Number($('in-bistro-cgap').value);

    $('v-bistro-h').textContent = String(horizon);
    $('v-bistro-us').textContent = `${usShockBp >= 0 ? '+' : ''}${usShockBp}bp`;
    $('v-bistro-reer').textContent = `${reerShockPct >= 0 ? '+' : ''}${reerShockPct.toFixed(1)}%`;
    $('v-bistro-cgap').textContent = `${cgapShock >= 0 ? '+' : ''}${cgapShock.toFixed(1)}%p`;

    const hist = FALLBACK_DATA.WS_CBPOL[cty];
    const histPeriods = FALLBACK_PERIODS.slice(-12);
    const histVals = hist.slice(-12);

    // Estimate simple AR(2) mean-reverting baseline
    const lrMean = cty === 'JP' ? 1.25 : cty === 'XM' ? 2.25 : cty === 'KR' ? 2.50 : 3.25;
    const uncond = [];
    const cond = [];
    const futPeriods = [];

    let uPrev1 = histVals[histVals.length - 1];
    let uPrev2 = histVals[histVals.length - 2];
    let cPrev1 = uPrev1;
    let cPrev2 = uPrev2;

    // Country-specific transmission elasticities (stylized ARX proxy)
    const betaUs = cty === 'US' ? 1.0 : cty === 'KR' ? 0.55 : cty === 'XM' ? 0.45 : 0.25;
    const betaReer = cty === 'US' ? -0.02 : -0.06; // REER depreciation (-) pushes inflation/rates up (+)
    const betaCgap = 0.08;

    let yr = 2026, q = 1;
    for (let h = 1; h <= horizon; h++) {
      q++;
      if (q > 4) { q = 1; yr++; }
      const pLabel = `${yr}-Q${q}`;
      futPeriods.push(pLabel);

      // Unconditional AR(2) toward long-run neutral rate
      const uNext = Math.max(0, 0.72 * uPrev1 + 0.13 * uPrev2 + 0.15 * lrMean);
      uncond.push(uNext);
      uPrev2 = uPrev1;
      uPrev1 = uNext;

      // Conditional shock path (ramp in over 2 quarters, persist, then gradually decay)
      const ramp = h === 1 ? 0.55 : h === 2 ? 0.90 : Math.pow(0.88, h - 2);
      const shockEffect = ramp * (
        betaUs * (usShockBp / 100) +
        betaReer * reerShockPct +
        betaCgap * cgapShock
      );
      const cNext = Math.max(0, 0.72 * cPrev1 + 0.13 * cPrev2 + 0.15 * lrMean + 0.35 * shockEffect);
      cond.push(cNext);
      cPrev2 = cPrev1;
      cPrev1 = cNext;
    }

    const endDiffBp = Math.round((cond[horizon - 1] - uncond[horizon - 1]) * 100);
    const peakCond = Math.max(...cond);
    const maxSpreadBp = Math.round(Math.max(...cond.map((v, i) => Math.abs(v - uncond[i]))) * 100);

    $('bistro-kpis').innerHTML = `
      <div class="kpi"><span class="kpi-label">예시 마지막 금리 (${cty})</span><strong class="kpi-val">${histVals[histVals.length - 1].toFixed(2)}%</strong><span class="kpi-sub">${histPeriods[histPeriods.length - 1]}</span></div>
      <div class="kpi"><span class="kpi-label">무조건부 말기 예측</span><strong class="kpi-val">${uncond[horizon - 1].toFixed(2)}%</strong><span class="kpi-sub">${futPeriods[horizon - 1]}</span></div>
      <div class="kpi"><span class="kpi-label">조건부 시나리오 말기</span><strong class="kpi-val" style="color:${endDiffBp >= 0 ? 'var(--bad)' : 'var(--good)'}">${cond[horizon - 1].toFixed(2)}%</strong><span class="kpi-sub">격차 ${endDiffBp >= 0 ? '+' : ''}${endDiffBp}bp</span></div>
      <div class="kpi"><span class="kpi-label">시나리오 최고 / 최대격차</span><strong class="kpi-val">${peakCond.toFixed(2)}%</strong><span class="kpi-sub">최대 편차 ±${maxSpreadBp}bp</span></div>
    `;

    const lastHistP = histPeriods[histPeriods.length - 1];
    const lastHistV = histVals[histVals.length - 1];

    const histPts = histPeriods.map((p, i) => ({ x: p, y: histVals[i] }));
    const uncondPts = [{ x: lastHistP, y: lastHistV, lo: lastHistV, hi: lastHistV }]
      .concat(futPeriods.map((p, i) => {
        const sd = 0.22 * Math.sqrt(i + 1);
        return { x: p, y: uncond[i], lo: Math.max(0, uncond[i] - 1.64 * sd), hi: uncond[i] + 1.64 * sd };
      }));
    const condPts = [{ x: lastHistP, y: lastHistV, lo: lastHistV, hi: lastHistV }]
      .concat(futPeriods.map((p, i) => {
        const sd = 0.20 * Math.sqrt(i + 1);
        return { x: p, y: cond[i], lo: Math.max(0, cond[i] - 1.64 * sd), hi: cond[i] + 1.64 * sd };
      }));

    renderLineSvg($('bistro-chart'), [
      { name: 'History', color: '#2563eb', points: histPts },
      { name: 'Unconditional', color: '#16a34a', dashed: true, band: true, bandOpacity: 0.12, points: uncondPts },
      { name: 'Conditional', color: '#dc2626', band: true, bandOpacity: 0.14, points: condPts }
    ], { ariaLabel: 'BISTRO 조건부 시나리오 팬차트' });

    $('bistro-tbody').innerHTML = futPeriods.map((p, i) => {
      const diffBp = Math.round((cond[i] - uncond[i]) * 100);
      const sd = 0.20 * Math.sqrt(i + 1);
      const lo = Math.max(0, cond[i] - 1.64 * sd).toFixed(2);
      const hi = (cond[i] + 1.64 * sd).toFixed(2);
      return `
        <tr>
          <td class="mono">${p}</td>
          <td class="num mono">${uncond[i].toFixed(2)}%</td>
          <td class="num mono"><strong>${cond[i].toFixed(2)}%</strong></td>
          <td class="num mono" style="color:${diffBp >= 0 ? 'var(--bad)' : 'var(--good)'}">${diffBp >= 0 ? '+' : ''}${diffBp}bp</td>
          <td class="num mono">${lo}% ~ ${hi}%</td>
        </tr>
      `;
    }).join('');

    $('bistro-py-code').textContent = `git clone https://github.com/bis-med-it/bistro.git
cd bistro && pip install -e .
# Conditional forecast for ${cty} (horizon=${horizon}Q, US_rate=${usShockBp}bp, REER=${reerShockPct}%)
# Open official Colab/Jupyter notebooks in ./notebooks/`;
  }

  // =========================================================================
  // 6. TAB 4: BIS MULTISECTOR MODEL (Leontief (I-A)^-1 + Sticky-Price IRF)
  // =========================================================================
  const SECTORS = [
    { code: 'ENE', name: '에너지·원자재', sticky: 0.25 },
    { code: 'MFG', name: '제조·반도체', sticky: 0.55 },
    { code: 'CON', name: '건설·부동산', sticky: 0.65 },
    { code: 'FIN', name: '금융·신용', sticky: 0.45 },
    { code: 'SRV', name: '서비스·내수', sticky: 0.78 }
  ];

  // Stylized illustrative technical coefficient matrices A (columns = buyer, rows = supplier)
  // Note: Stylized academic calibration; does not redistribute OECD/BEA/ADB/BLS raw tables.
  const IO_PROFILES = {
    KR: {
      weights: [0.10, 0.34, 0.11, 0.12, 0.33],
      A: [
        [0.16, 0.18, 0.10, 0.03, 0.07],
        [0.08, 0.34, 0.19, 0.05, 0.10],
        [0.03, 0.04, 0.10, 0.06, 0.05],
        [0.05, 0.08, 0.11, 0.16, 0.09],
        [0.06, 0.10, 0.09, 0.12, 0.18]
      ]
    },
    US: {
      weights: [0.08, 0.18, 0.09, 0.20, 0.45],
      A: [
        [0.14, 0.12, 0.08, 0.02, 0.06],
        [0.06, 0.24, 0.14, 0.04, 0.09],
        [0.03, 0.03, 0.08, 0.05, 0.04],
        [0.06, 0.09, 0.12, 0.22, 0.13],
        [0.08, 0.12, 0.11, 0.15, 0.24]
      ]
    },
    EU: {
      weights: [0.11, 0.26, 0.10, 0.15, 0.38],
      A: [
        [0.15, 0.16, 0.09, 0.03, 0.07],
        [0.07, 0.29, 0.16, 0.05, 0.10],
        [0.03, 0.04, 0.09, 0.05, 0.05],
        [0.05, 0.08, 0.10, 0.18, 0.11],
        [0.07, 0.11, 0.10, 0.14, 0.21]
      ]
    },
    JP: {
      weights: [0.09, 0.28, 0.10, 0.14, 0.39],
      A: [
        [0.14, 0.15, 0.08, 0.02, 0.06],
        [0.07, 0.31, 0.17, 0.05, 0.10],
        [0.03, 0.04, 0.09, 0.05, 0.05],
        [0.05, 0.07, 0.09, 0.16, 0.10],
        [0.07, 0.11, 0.10, 0.13, 0.22]
      ]
    }
  };

  function invertMatrix(M) {
    const n = M.length;
    const aug = M.map((row, i) => [
      ...row,
      ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
    ]);
    for (let i = 0; i < n; i++) {
      let pivRow = i;
      for (let k = i + 1; k < n; k++) {
        if (Math.abs(aug[k][i]) > Math.abs(aug[pivRow][i])) pivRow = k;
      }
      [aug[i], aug[pivRow]] = [aug[pivRow], aug[i]];
      const piv = aug[i][i] || 1e-10;
      for (let j = 0; j < 2 * n; j++) aug[i][j] /= piv;
      for (let k = 0; k < n; k++) {
        if (k === i) continue;
        const f = aug[k][i];
        for (let j = 0; j < 2 * n; j++) aug[k][j] -= f * aug[i][j];
      }
    }
    return aug.map((r) => r.slice(n));
  }

  function runMultisector() {
    const econ = $('ms-econ').value;
    const originIdx = Number($('ms-sector').value);
    const shockType = $('ms-type').value;
    const mag = Number($('in-ms-mag').value);
    const cbMode = $('ms-cb').value;

    $('v-ms-mag').textContent = `${mag >= 0 ? '+' : ''}${mag}%`;

    const profile = IO_PROFILES[econ];
    const A = profile.A;
    const n = A.length;
    const IminusA = A.map((row, i) => row.map((v, j) => (i === j ? 1 - v : -v)));
    const L = invertMatrix(IminusA); // Leontief inverse (I - A)^-1

    // Sectoral spillover vector
    // Supply cost-push propagates downstream via transpose of L; Demand propagates upstream via L
    const spillover = Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      const mult = shockType === 'supply' ? L[originIdx][i] : L[i][originIdx];
      spillover[i] = mult * mag;
    }

    const aggPriceImpact = spillover.reduce((acc, v, i) => acc + v * profile.weights[i] * (shockType === 'supply' ? 0.28 : 0.14), 0);
    const totalMult = L.reduce((acc, row) => acc + row[originIdx], 0);
    const phiPi = cbMode === 'hawk' ? 2.2 : cbMode === 'dove' ? 1.1 : 1.5;
    const phiY = cbMode === 'dove' ? 0.75 : 0.5;

    // 12-quarter dynamic IRF (Calvo price stickiness + Taylor rule + IS dampening)
    const quarters = Array.from({ length: 12 }, (_, i) => `Q+${i + 1}`);
    const irfPi = [], irfY = [], irfR = [];
    let pi = 0, yGap = 0, rate = 0;
    const avgSticky = SECTORS.reduce((a, s, i) => a + s.sticky * profile.weights[i], 0);

    for (let t = 0; t < 12; t++) {
      const decay = Math.pow(0.74, t);
      const shockP = shockType === 'supply' ? aggPriceImpact * decay : 0;
      const shockD = shockType === 'demand' ? (mag * profile.weights[originIdx] * totalMult * 0.45) * decay : (-0.35 * aggPriceImpact * decay);

      const nextPi = avgSticky * pi + (1 - avgSticky) * (0.35 * yGap + shockP) + 0.15 * shockP;
      const nextRate = 0.65 * rate + 0.35 * (phiPi * nextPi + phiY * yGap);
      const nextY = 0.62 * yGap - 0.32 * (nextRate - nextPi) + 0.38 * shockD;

      pi = nextPi;
      yGap = nextY;
      rate = nextRate;
      irfPi.push(pi);
      irfY.push(yGap);
      irfR.push(rate);
    }

    const peakPi = irfPi.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0);
    const peakY = irfY.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0);
    const peakR = irfR.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0);

    $('ms-kpis').innerHTML = `
      <div class="kpi"><span class="kpi-label">레온티에프 총승수 (${SECTORS[originIdx].code})</span><strong class="kpi-val">${totalMult.toFixed(2)}×</strong><span class="kpi-sub">공급망 연쇄 증폭 배수</span></div>
      <div class="kpi"><span class="kpi-label">최대 CPI 물가 반응</span><strong class="kpi-val" style="color:var(--bad)">${peakPi >= 0 ? '+' : ''}${peakPi.toFixed(2)}%p</strong><span class="kpi-sub">부문별 가격경직성 반영</span></div>
      <div class="kpi"><span class="kpi-label">최대 산출갭 반응</span><strong class="kpi-val">${peakY >= 0 ? '+' : ''}${peakY.toFixed(2)}%</strong><span class="kpi-sub">IS 금리 전파 포함</span></div>
      <div class="kpi"><span class="kpi-label">중앙은행 기준금리 반응</span><strong class="kpi-val">${peakR >= 0 ? '+' : ''}${peakR.toFixed(2)}%p</strong><span class="kpi-sub">테일러 계수 φπ=${phiPi}</span></div>
    `;

    renderLineSvg($('ms-irf-chart'), [
      { name: 'CPI', color: '#dc2626', points: quarters.map((q, i) => ({ x: q, y: irfPi[i] })) },
      { name: 'OutputGap', color: '#2563eb', points: quarters.map((q, i) => ({ x: q, y: irfY[i] })) },
      { name: 'PolicyRate', color: '#16a34a', dashed: true, points: quarters.map((q, i) => ({ x: q, y: irfR[i] })) }
    ], { ariaLabel: '멀티섹터 충격반응함수 IRF', refLines: [{ y: 0, color: '#64748b', label: '균형 (0)' }] });

    const maxSpill = Math.max(...spillover.map((v) => Math.abs(v)), 0.1);
    $('ms-spillover-bars').innerHTML = SECTORS.map((sec, i) => {
      const v = spillover[i];
      const cls = i === originIdx ? 'bad' : v >= 0 ? '' : 'warn';
      return `
        <div class="bar-row">
          <span>${sec.name}</span>
          <div class="bar-track"><div class="bar-fill ${cls}" style="width:${((Math.abs(v) / maxSpill) * 100).toFixed(1)}%"></div></div>
          <span class="mono" style="text-align:right;">${v >= 0 ? '+' : ''}${v.toFixed(1)}%</span>
        </div>
      `;
    }).join('');

    // Leontief inverse heatmap table
    let tbl = '<table><thead><tr><th>공급 \\ 수요</th>' + SECTORS.map((s) => `<th class="num">${s.code}</th>`).join('') + '</tr></thead><tbody>';
    for (let i = 0; i < n; i++) {
      tbl += `<tr><td><strong>${SECTORS[i].code}</strong></td>`;
      for (let j = 0; j < n; j++) {
        const val = L[i][j];
        const alphaBg = Math.min(0.42, (val - (i === j ? 0.9 : 0)) * 0.95);
        tbl += `<td class="heat-cell" style="background:rgba(37,99,235,${Math.max(0.03, alphaBg).toFixed(2)})">${val.toFixed(2)}</td>`;
      }
      tbl += '</tr>';
    }
    tbl += '</tbody></table>';
    $('ms-leontief-table').innerHTML = tbl;
  }

  // =========================================================================
  // 7. TAB 5: BIS CSV / SDMX PARSER (expersso/BIS · CC0-1.0)
  // =========================================================================
  function runParser() {
    const raw = $('parser-input').value.trim();
    $('parser-source').textContent = state.parserProvenance.source_kind === 'bis_api_response' ? 'BIS API 응답 · 수신 UTC ' + state.parserProvenance.retrieved_at : state.parserProvenance.source_kind === 'embedded_unverified_demo' ? '내장 예시 · 공식 실측 미검증' : '사용자 입력 · 출처 미검증';
    const q = $('parser-filter').value.trim().toLowerCase();
    const naMode = $('parser-na').value;

    state.parsedHeaders = [];
    state.parsedRows = [];
    if (!raw) {
      $('parser-kpis').innerHTML = '';
      $('parser-preview').innerHTML = '<p class="muted" style="padding:14px;">CSV 데이터를 입력하거나 상단 버튼으로 불러오세요.</p>';
      return;
    }

    const rows = parseCsvText(raw);
    if (rows.length < 2) {
      $('parser-kpis').innerHTML = '';
      $('parser-preview').textContent = '헤더와 자료 행이 필요합니다.';
      return;
    }
    const headers = rows[0];
    let body = rows.slice(1);

    let missingCells = 0;
    body.forEach((r) => {
      for (let j = 0; j < headers.length; j++) {
        const v = (r[j] || '').trim();
        if (v === '' || v.toLowerCase() === 'na' || v.toLowerCase() === 'nan') missingCells++;
      }
    });

    if (naMode === 'drop') {
      body = body.filter((r) => headers.every((_, j) => {
        const v = (r[j] || '').trim();
        return v !== '' && v.toLowerCase() !== 'na' && v.toLowerCase() !== 'nan';
      }));
    }

    if (q) {
      body = body.filter((r) => r.join(' ').toLowerCase().includes(q));
    }

    state.parsedHeaders = headers;
    state.parsedRows = body;

    const valIdx = headers.findIndex((h) => h.toUpperCase().includes('OBS_VALUE') || h.toUpperCase() === 'VALUE');
    let meanVal = '-';
    if (valIdx >= 0) {
      const nums = body.map(r => (r[valIdx] ?? '').trim()).filter(v => v !== '').map(Number).filter(Number.isFinite);
      if (nums.length) meanVal = (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2);
    }

    $('parser-kpis').innerHTML = `
      <div class="kpi"><span class="kpi-label">총 행 수 (필터 후)</span><strong class="kpi-val">${body.length.toLocaleString()}</strong><span class="kpi-sub">원본 ${(rows.length - 1).toLocaleString()}행</span></div>
      <div class="kpi"><span class="kpi-label">컬럼 수</span><strong class="kpi-val">${headers.length}</strong><span class="kpi-sub">${escHtml(headers.slice(0, 3).join(', '))}</span></div>
      <div class="kpi"><span class="kpi-label">결측 셀 감사</span><strong class="kpi-val">${missingCells}</strong><span class="kpi-sub">${naMode === 'drop' ? '결측 행 제거됨' : '원본 유지'}</span></div>
      <div class="kpi"><span class="kpi-label">OBS_VALUE 평균</span><strong class="kpi-val">${meanVal}</strong><span class="kpi-sub">수치 컬럼 자동 감지</span></div>
    `;

    const shown = body.slice(0, 40);
    let html = '<table><thead><tr>' + headers.map((h) => `<th>${escHtml(h)}</th>`).join('') + '</tr></thead><tbody>';
    html += shown.map((r) => '<tr>' + headers.map((_, j) => `<td class="mono">${escHtml(r[j] || '')}</td>`).join('') + '</tr>').join('');
    html += '</tbody></table>';
    $('parser-preview').innerHTML = html;

    const flow = state.flow;
    const url = buildBisApiUrl(flow, state.selectedCountries.length ? state.selectedCountries : ['KR', 'US'], state.startYear);
    $('parser-r-code').textContent = `# CRAN package (CC0-1.0, originally expersso/BIS -> stefanangrick/BIS)
install.packages("BIS")
library(BIS)
ds <- get_datasets()
df <- get_bis(ds$url[grep("${flow.toLowerCase()}", ds$url)][1])
head(df)`;

    $('parser-py-code').textContent = `import pandas as pd
url = "${url}"
df = pd.read_csv(url)
print(df[["TIME_PERIOD", "OBS_VALUE"]].tail())`;
  }

  // =========================================================================
  // 8. TAB NAVIGATION, THEME, & EVENT WIRING
  // =========================================================================
  function switchTab(tabId) {
    const valid = ['portal', 'imf', 'payments', 'pyxtrial', 'gingado', 'bistro', 'multisector', 'parser', 'license'];
    const target = valid.includes(tabId) ? tabId : 'portal';
    state.tab = target;
    document.querySelectorAll('#main-tabs .tab-btn').forEach((btn) => {
      const active = btn.dataset.tab === target;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    valid.forEach((id) => {
      const p = $(`panel-${id}`);
      if (p) p.hidden = id !== target;
    });
    if (target === 'portal') renderPortalChart();
    if (window.location.hash !== `#${target}`) {
      history.replaceState(null, '', `#${target}`);
    }
  }

  function wireEvents() {
    // Theme toggle
    $('theme-btn').addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme');
      const next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      $('theme-btn').textContent = next === 'dark' ? '라이트' : '다크';
    });

    // Tabs
    document.querySelectorAll('#main-tabs .tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    window.addEventListener('hashchange', () => {
      const h = window.location.hash.replace('#', '');
      if (h) switchTab(h);
    });

    // Redraw only the Portal chart when its visible width changes.
    if (typeof ResizeObserver === 'function') {
      let lastWidth = 0;
      const chart = $('portal-chart');
      const observer = new ResizeObserver(() => {
        const width = chart.clientWidth;
        if (width !== lastWidth) {
          lastWidth = width;
          if (width > 0) renderPortalChart();
        }
      });
      observer.observe(chart);
    }

    // Tab 1: Portal
    $('portal-flow').addEventListener('change', (e) => {
      state.flow = e.target.value;
      loadPortalData(true);
    });
    $('portal-start').addEventListener('change', (e) => {
      state.startYear = e.target.value;
      loadPortalData(true);
    });
    document.querySelectorAll('#portal-countries .chip-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.classList.toggle('active');
        const active = Array.from(document.querySelectorAll('#portal-countries .chip-toggle.active')).map((b) => b.dataset.cty);
        if (!active.length) {
          btn.classList.add('active');
          return;
        }
        state.selectedCountries = active;
        loadPortalData(true);
      });
    });
    $('btn-bis-fetch').addEventListener('click', () => loadPortalData(true));
    $('portal-file').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (file) importPortalCsv(file);
    });
    $('btn-bis-csv').addEventListener('click', () => {
      const snapshot = state.portalSnapshot;
      if (!snapshot) return;
      downloadFile(`bis_${snapshot.source_kind}_${snapshot.dataflow}_${snapshot.requested_start_year}.csv`, portalCsv(snapshot), 'text/csv;charset=utf-8');
      showToast('표시된 자료와 출처를 CSV로 저장했습니다.');
    });
    $('btn-bis-json').addEventListener('click', () => {
      const snapshot = state.portalSnapshot;
      if (!snapshot) return;
      downloadFile(`bis_${snapshot.source_kind}_${snapshot.dataflow}_${snapshot.requested_start_year}.json`, JSON.stringify(snapshot, null, 2), 'application/json');
      showToast('출처가 포함된 JSON을 저장했습니다.');
    });
    $('btn-send-gingado').addEventListener('click', () => {
      const firstCty = state.selectedCountries.find((c) => ['KR', 'US', 'XM', 'JP'].includes(c)) || 'KR';
      $('ggd-country').value = firstCty;
      runGingado();
      switchTab('gingado');
      showToast(`${COUNTRIES[firstCty].name} 내장 예시 ML을 열었습니다. API 자료는 전달되지 않습니다.`);
    });
    $('btn-send-bistro').addEventListener('click', () => {
      const firstCty = state.selectedCountries.find((c) => ['KR', 'US', 'XM', 'JP'].includes(c)) || 'KR';
      $('bistro-target').value = firstCty;
      runBistro();
      switchTab('bistro');
      showToast(`${COUNTRIES[firstCty].name} 내장 예시 시나리오를 열었습니다. API 자료는 전달되지 않습니다.`);
    });

    // Tab 2: gingado
    ['ggd-country', 'in-ggd-lag', 'in-ggd-alpha', 'in-ggd-split'].forEach((id) => {
      $(id).addEventListener('input', runGingado);
      $(id).addEventListener('change', runGingado);
    });
    document.querySelectorAll('#ggd-features .chip-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.classList.toggle('active');
        runGingado();
      });
    });
    $('btn-ggd-run').addEventListener('click', () => {
      runGingado();
      showToast('내장 예시 파이프라인을 재실행했습니다.');
    });
    $('btn-ggd-copy-card').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(JSON.stringify(state.lastModelCard, null, 2));
        showToast('ModelCard JSON을 클립보드에 복사했습니다.');
      } catch (e) {
        showToast('클립보드 복사를 지원하지 않는 환경입니다.');
      }
    });
    $('btn-ggd-dl-card').addEventListener('click', () => {
      downloadFile('gingado_model_card.json', JSON.stringify(state.lastModelCard, null, 2), 'application/json');
      showToast('ModelCard.json 파일이 저장되었습니다.');
    });

    // Tab 3: BISTRO
    ['bistro-target', 'in-bistro-h', 'in-bistro-us', 'in-bistro-reer', 'in-bistro-cgap'].forEach((id) => {
      $(id).addEventListener('input', runBistro);
      $(id).addEventListener('change', runBistro);
    });
    const PRESETS = {
      fed_hike: { us: 100, reer: -2, cgap: 0 },
      fx_shock: { us: 25, reer: -10, cgap: 0 },
      global_cut: { us: -150, reer: 3, cgap: 1 },
      credit_crunch: { us: -50, reer: -4, cgap: -6 }
    };
    document.querySelectorAll('#bistro-presets .chip-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#bistro-presets .chip-toggle').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const p = PRESETS[btn.dataset.preset];
        $('in-bistro-us').value = p.us;
        $('in-bistro-reer').value = p.reer;
        $('in-bistro-cgap').value = p.cgap;
        runBistro();
      });
    });

    // Tab 4: Multisector
    ['ms-econ', 'ms-sector', 'ms-type', 'in-ms-mag', 'ms-cb'].forEach((id) => {
      $(id).addEventListener('input', runMultisector);
      $(id).addEventListener('change', runMultisector);
    });

    // Tab 5: Parser (2MB safety cap)
    $('parser-file').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      if (f.size > 2 * 1024 * 1024) {
        showToast('보안·성능 보호를 위해 최대 2MB 이하 CSV 파일만 허용됩니다.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        state.parserProvenance = { source_kind: 'user_input_unverified' };
        $('parser-input').value = String(reader.result || '');
        runParser();
        showToast(`${f.name} 파싱 완료`);
      };
      reader.readAsText(f);
    });
    $('btn-parser-load-live').addEventListener('click', () => {
      if (!state.portalSnapshot) return;
      const { series, ...provenance } = state.portalSnapshot;
      state.parserProvenance = provenance;
      $('parser-input').value = state.lastRawCsv;
      runParser();
      showToast('현재 Portal CSV 데이터를 불러왔습니다.');
    });
    $('btn-parser-sample').addEventListener('click', () => {
      const fb = getFallbackSeries('WS_CBPOL', ['KR', 'US', 'XM', 'JP'], '2022');
      state.parserProvenance = { source_kind: 'embedded_unverified_demo', source: 'stock-tools-hub embedded example; observation provenance unverified', frequency: 'Q' };
      $('parser-input').value = fb.csv;
      runParser();
      showToast('내장 SDMX-CSV 예시를 로드했습니다.');
    });
    $('parser-input').addEventListener('input', () => { state.parserProvenance = { source_kind: 'user_input_unverified' }; runParser(); });
    $('parser-filter').addEventListener('input', runParser);
    $('parser-na').addEventListener('change', runParser);
    $('btn-parser-export-csv').addEventListener('click', () => {
      if (!state.parsedHeaders.length) return;
      const lines = [
        `# Source kind: ${state.parserProvenance.source_kind} | ${state.parserProvenance.source || 'user input; source not verified'}${state.parserProvenance.retrieved_at ? ' | retrieved UTC ' + state.parserProvenance.retrieved_at : ''}`,
        state.parsedHeaders.join(','),
        ...state.parsedRows.map((r) => r.map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(','))
      ];
      downloadFile('bis_parsed_clean.csv', lines.join('\n'), 'text/csv;charset=utf-8');
      showToast('정제된 CSV가 저장되었습니다.');
    });
    $('btn-parser-export-json').addEventListener('click', () => {
      if (!state.parsedHeaders.length) return;
      const objs = state.parsedRows.map((r) => {
        const o = {};
        state.parsedHeaders.forEach((h, i) => { o[h] = r[i] ?? ''; });
        return o;
      });
      downloadFile('bis_parsed_clean.json', JSON.stringify({ provenance: state.parserProvenance, rows: objs }, null, 2), 'application/json');
      showToast('JSON 파일이 저장되었습니다.');
    });
  }

  // Expose safe shared utilities for intl-finance.js (strict same-origin)
  window.BISStack = {
    escHtml,
    parseCsvText,
    renderLineSvg,
    downloadFile,
    showToast,
    switchTab
  };

  // =========================================================================
  // 9. INITIALIZE
  // =========================================================================
  wireEvents();
  const initialHash = window.location.hash.replace('#', '');
  if (initialHash) switchTab(initialHash);

  loadPortalData(true).then(applied => {
    if (!applied || $('parser-input').value.trim()) return;
    const { series, ...provenance } = state.portalSnapshot;
    state.parserProvenance = provenance;
    $('parser-input').value = state.lastRawCsv;
    runParser();
  });
  runGingado();
  runBistro();
  runMultisector();
})();
