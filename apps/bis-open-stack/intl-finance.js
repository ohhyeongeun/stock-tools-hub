(() => {
  'use strict';

  const MAX_XML_BYTES = 512 * 1024; // 512 KB DoS guard
  const $ = (id) => document.getElementById(id);

  // Shared helpers exposed by app.js
  function api() {
    return window.BISStack || {};
  }

  function esc(s) {
    return api().escHtml ? api().escHtml(s) : String(s).replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  // =========================================================================
  // 1. LIVE ECB SDMX API (CORS-ENABLED) & WORLD BANK OPEN API (CORS-ENABLED)
  // =========================================================================
  // Fallback ECB reference rates (per 1 EUR) used only if offline
  const ecbState = {
    live: false,
    date: '2026-12-24 (참조)',
    rates: { USD: 1.085, KRW: 1520.0, JPY: 164.5, GBP: 0.842, CNY: 7.82 }
  };

  async function loadEcbLiveFx() {
    const badge = $('ecb-live-badge');
    const url = 'https://data-api.ecb.europa.eu/service/data/EXR/D.USD+KRW+JPY+GBP+CNY.EUR.SP00.A?lastNObservations=1&format=csvdata';
    if (badge) {
      badge.className = 'badge';
      badge.textContent = 'ECB API 조회 중...';
    }
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 7000);
      const res = await fetch(url, { signal: ctrl.signal });
      clearTimeout(t);
      if (res.ok) {
        const text = await res.text();
        const rows = api().parseCsvText(text);
        if (rows.length >= 2) {
          const h = rows[0].map((x) => x.trim().toUpperCase());
          const iCur = h.indexOf('CURRENCY');
          const iVal = h.indexOf('OBS_VALUE');
          const iTime = h.indexOf('TIME_PERIOD');
          if (iCur >= 0 && iVal >= 0) {
            let found = 0;
            for (let i = 1; i < rows.length; i++) {
              const cur = (rows[i][iCur] || '').trim();
              const val = Number(rows[i][iVal]);
              if (cur && Number.isFinite(val) && Object.prototype.hasOwnProperty.call(ecbState.rates, cur)) {
                ecbState.rates[cur] = val;
                if (iTime >= 0 && rows[i][iTime]) ecbState.date = rows[i][iTime].trim();
                found++;
              }
            }
            if (found >= 3) {
              ecbState.live = true;
              if (badge) {
                badge.className = 'badge good';
                badge.textContent = `ECB Live (${ecbState.date})`;
              }
              renderEcbAndSdr();
              return;
            }
          }
        }
      }
    } catch (e) {
      // Graceful fallback
    }
    ecbState.live = false;
    if (badge) {
      badge.className = 'badge warn';
      badge.textContent = 'ECB 참조 환율';
    }
    renderEcbAndSdr();
  }

  async function loadWorldBankExternal() {
    const tbody = $('wb-ext-tbody');
    const badge = $('wb-live-badge');
    if (!tbody) return;
    if (badge) { badge.className = 'badge'; badge.textContent = 'World Bank 조회 중...'; }

    const countries = [
      { code: 'KOR', label: '한국 (KOR)' },
      { code: 'USA', label: '미국 (USA)' },
      { code: 'EMU', label: '유로존 (EMU)' },
      { code: 'JPN', label: '일본 (JPN)' },
      { code: 'GBR', label: '영국 (GBR)' },
      { code: 'CHN', label: '중국 (CHN)' }
    ];

    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      const [rCa, rRes, rInf] = await Promise.all([
        fetch('https://api.worldbank.org/v2/country/KOR;USA;EMU;JPN;GBR;CHN/indicator/BN.CAB.XOKA.GD.ZS?format=json&mrnev=1&per_page=30', { signal: ctrl.signal }),
        fetch('https://api.worldbank.org/v2/country/KOR;USA;EMU;JPN;GBR;CHN/indicator/FI.RES.TOTL.CD?format=json&mrnev=1&per_page=30', { signal: ctrl.signal }),
        fetch('https://api.worldbank.org/v2/country/KOR;USA;EMU;JPN;GBR;CHN/indicator/FP.CPI.TOTL.ZG?format=json&mrnev=1&per_page=30', { signal: ctrl.signal })
      ]);
      clearTimeout(timer);

      if (rCa.ok && rRes.ok && rInf.ok) {
        const [dCa, dRes, dInf] = await Promise.all([rCa.json(), rRes.json(), rInf.json()]);
        const toMap = (arr) => {
          const m = {};
          (Array.isArray(arr) && Array.isArray(arr[1]) ? arr[1] : []).forEach((item) => {
            const iso = item && item.countryiso3code;
            if (iso && item.value != null) m[iso] = { val: Number(item.value), yr: item.date };
          });
          return m;
        };
        const mCa = toMap(dCa), mRes = toMap(dRes), mInf = toMap(dInf);

        tbody.innerHTML = countries.map((c) => {
          const ca = mCa[c.code], res = mRes[c.code], inf = mInf[c.code];
          const caStr = ca ? `${ca.val >= 0 ? '+' : ''}${ca.val.toFixed(2)}%` : '-';
          const resStr = res ? `$${(res.val / 1e9).toLocaleString('en-US', { maximumFractionDigits: 1 })}B` : '-';
          const infStr = inf ? `${inf.val.toFixed(2)}%` : '-';
          const yr = (ca && ca.yr) || (res && res.yr) || (inf && inf.yr) || '-';
          return `<tr>
            <td><strong>${esc(c.label)}</strong></td>
            <td class="num mono">${esc(caStr)}</td>
            <td class="num mono">${esc(resStr)}</td>
            <td class="num mono">${esc(infStr)}</td>
            <td class="mono">${esc(yr)}</td>
          </tr>`;
        }).join('');
        if (badge) { badge.className = 'badge good'; badge.textContent = 'World Bank Live (CC-BY-4.0)'; }
        return;
      }
    } catch (e) {
      // Fallback below
    }
    if (badge) { badge.className = 'badge warn'; badge.textContent = 'World Bank 응답 지연'; }
    tbody.innerHTML = '<tr><td colspan="5" class="muted">World Bank API 일시 지연 — 상단 새로고침으로 재시도하세요.</td></tr>';
  }

  // =========================================================================
  // 2. TAB 2: IMF SDR BASKET VALUATION + MAC DSA (DEBT SUSTAINABILITY)
  // =========================================================================
  // Official IMF SDR Currency Amounts (Aug 2022 – 2027 review)
  const SDR_AMOUNTS = {
    USD: 0.57813,
    EUR: 0.37379,
    CNY: 1.0993,
    JPY: 13.452,
    GBP: 0.080870
  };

  function renderEcbAndSdr() {
    const r = ecbState.rates;
    // 1 SDR expressed in EUR
    const sdrInEur =
      (SDR_AMOUNTS.USD / r.USD) +
      SDR_AMOUNTS.EUR +
      (SDR_AMOUNTS.CNY / r.CNY) +
      (SDR_AMOUNTS.JPY / r.JPY) +
      (SDR_AMOUNTS.GBP / r.GBP);

    const sdrInUsd = sdrInEur * r.USD;
    const sdrInKrw = sdrInEur * r.KRW;
    const sdrInJpy = sdrInEur * r.JPY;
    const usdKrw = r.KRW / r.USD;

    // Live ECB FX summary strip in Portal tab
    const ecbBox = $('ecb-fx-kpis');
    if (ecbBox) {
      ecbBox.innerHTML = `
        <div class="kpi"><span class="kpi-label">USD/KRW (ECB 교차)</span><strong class="kpi-val">${usdKrw.toLocaleString('ko-KR', { maximumFractionDigits: 1 })}</strong><span class="kpi-sub">${esc(ecbState.date)}</span></div>
        <div class="kpi"><span class="kpi-label">EUR/USD (ECB 공식)</span><strong class="kpi-val">${r.USD.toFixed(4)}</strong><span class="kpi-sub">1 EUR = ${r.USD.toFixed(4)} USD</span></div>
        <div class="kpi"><span class="kpi-label">USD/JPY (ECB 교차)</span><strong class="kpi-val">${(r.JPY / r.USD).toFixed(2)}</strong><span class="kpi-sub">EUR/JPY ${r.JPY.toFixed(2)}</span></div>
        <div class="kpi"><span class="kpi-label">1 IMF SDR (KRW)</span><strong class="kpi-val">${Math.round(sdrInKrw).toLocaleString('ko-KR')}원</strong><span class="kpi-sub">$${sdrInUsd.toFixed(4)} USD</span></div>
      `;
    }

    // IMF SDR Valuation KPIs in Tab 2
    const sdrKpis = $('imf-sdr-kpis');
    if (sdrKpis) {
      const usdAmount = Number($('in-sdr-amt') ? $('in-sdr-amt').value : 1000) || 1000;
      sdrKpis.innerHTML = `
        <div class="kpi"><span class="kpi-label">1 SDR → USD</span><strong class="kpi-val">$${sdrInUsd.toFixed(4)}</strong><span class="kpi-sub">1 USD = ${(1 / sdrInUsd).toFixed(4)} SDR</span></div>
        <div class="kpi"><span class="kpi-label">1 SDR → KRW</span><strong class="kpi-val">${Math.round(sdrInKrw).toLocaleString('ko-KR')}원</strong><span class="kpi-sub">ECB ${ecbState.live ? 'Live' : '참조'} 환율 기반</span></div>
        <div class="kpi"><span class="kpi-label">1 SDR → EUR / JPY</span><strong class="kpi-val">€${sdrInEur.toFixed(4)}</strong><span class="kpi-sub">¥${sdrInJpy.toFixed(2)} JPY</span></div>
        <div class="kpi"><span class="kpi-label">${usdAmount.toLocaleString()} SDR 환산</span><strong class="kpi-val">$${(usdAmount * sdrInUsd).toLocaleString('en-US', { maximumFractionDigits: 0 })}</strong><span class="kpi-sub">약 ${Math.round((usdAmount * sdrInKrw) / 1e4).toLocaleString('ko-KR')}만 원</span></div>
      `;
    }

    // SDR Basket composition table
    const sdrTbody = $('imf-sdr-tbody');
    if (sdrTbody) {
      const items = [
        { cur: 'USD (미국 달러)', amt: SDR_AMOUNTS.USD, eurVal: SDR_AMOUNTS.USD / r.USD },
        { cur: 'EUR (유로)', amt: SDR_AMOUNTS.EUR, eurVal: SDR_AMOUNTS.EUR },
        { cur: 'CNY (중국 위안)', amt: SDR_AMOUNTS.CNY, eurVal: SDR_AMOUNTS.CNY / r.CNY },
        { cur: 'JPY (일본 엔)', amt: SDR_AMOUNTS.JPY, eurVal: SDR_AMOUNTS.JPY / r.JPY },
        { cur: 'GBP (영국 파운드)', amt: SDR_AMOUNTS.GBP, eurVal: SDR_AMOUNTS.GBP / r.GBP }
      ];
      sdrTbody.innerHTML = items.map((it) => {
        const w = (it.eurVal / sdrInEur) * 100;
        const usdEq = it.eurVal * r.USD;
        return `<tr>
          <td><strong>${esc(it.cur)}</strong></td>
          <td class="num mono">${it.amt}</td>
          <td class="num mono">$${usdEq.toFixed(4)}</td>
          <td class="num mono">${w.toFixed(2)}%</td>
        </tr>`;
      }).join('');
    }
  }

  function runImfDsa() {
    const d0 = Number($('in-dsa-d0').value);
    const rRate = Number($('in-dsa-r').value) / 100;
    const gRate = Number($('in-dsa-g').value) / 100;
    const pb = Number($('in-dsa-pb').value);
    const fxShare = Number($('in-dsa-fxshare').value) / 100;
    const fxDep = Number($('in-dsa-fxdep').value) / 100;
    const rollPct = Number($('in-dsa-roll').value) / 100;

    $('v-dsa-d0').textContent = `${d0.toFixed(1)}%`;
    $('v-dsa-r').textContent = `${(rRate * 100).toFixed(1)}%`;
    $('v-dsa-g').textContent = `${(gRate * 100).toFixed(1)}%`;
    $('v-dsa-pb').textContent = `${pb >= 0 ? '+' : ''}${pb.toFixed(1)}%`;
    $('v-dsa-fxshare').textContent = `${Math.round(fxShare * 100)}%`;
    $('v-dsa-fxdep').textContent = `${fxDep >= 0 ? '+' : ''}${Math.round(fxDep * 100)}%`;
    $('v-dsa-roll').textContent = `${Math.round(rollPct * 100)}%`;

    const yrs = [];
    const baseDebt = [], shockDebt = [], gfnSeries = [];
    let dBase = d0, dShock = d0;
    for (let t = 0; t <= 10; t++) {
      yrs.push(`T+${t}`);
      baseDebt.push(dBase);
      shockDebt.push(dShock);
      const interestBill = dShock * rRate;
      const gfn = Math.max(0, -pb + interestBill + dShock * rollPct);
      gfnSeries.push(gfn);

      // Standard IMF DSA debt dynamics: d_t = ((1+r)/(1+g))*d_{t-1} - pb
      const factorBase = (1 + rRate) / (1 + gRate);
      dBase = Math.max(0, factorBase * dBase - pb);

      // Shock scenario: +150bp rate shock + Year-1 FX depreciation valuation jump on FX-denominated debt
      const factorShock = (1 + rRate + 0.015) / (1 + Math.max(-0.04, gRate - 0.008));
      const fxJump = t === 0 ? dShock * fxShare * fxDep : 0;
      dShock = Math.max(0, factorShock * dShock + fxJump - pb);
    }

    const pbStab = ((rRate - gRate) / (1 + gRate)) * d0;
    const maxGfn = Math.max(...gfnSeries);
    const riskBadge = maxGfn >= 20 || shockDebt[10] >= 100
      ? '<span class="status-pill bad">고위험 (GFN≥20% 또는 부채≥100%)</span>'
      : maxGfn >= 15 || shockDebt[10] >= 70
        ? '<span class="status-pill warn">주의 (IMF MAC 모니터링)</span>'
        : '<span class="status-pill good">지속가능 구간</span>';

    $('imf-dsa-kpis').innerHTML = `
      <div class="kpi"><span class="kpi-label">10년 후 기준 부채/GDP</span><strong class="kpi-val">${baseDebt[10].toFixed(1)}%</strong><span class="kpi-sub">초기 ${d0.toFixed(1)}% 대비 ${(baseDebt[10] - d0 >= 0 ? '+' : '')}${(baseDebt[10] - d0).toFixed(1)}%p</span></div>
      <div class="kpi"><span class="kpi-label">복합충격 시 부채/GDP</span><strong class="kpi-val" style="color:var(--bad)">${shockDebt[10].toFixed(1)}%</strong><span class="kpi-sub">금리+150bp · 환율 ${Math.round(fxDep * 100)}% 반영</span></div>
      <div class="kpi"><span class="kpi-label">최대 총자금조달소요 (GFN)</span><strong class="kpi-val">${maxGfn.toFixed(1)}%</strong><span class="kpi-sub">IMF 신흥국 경보 15% / 선진국 20%</span></div>
      <div class="kpi"><span class="kpi-label">부채안정화 기초수지 (pb*)</span><strong class="kpi-val">${pbStab >= 0 ? '+' : ''}${pbStab.toFixed(2)}%</strong><span class="kpi-sub">${riskBadge}</span></div>
    `;

    api().renderLineSvg($('imf-dsa-chart'), [
      { name: 'BaseDebt', color: '#2563eb', points: yrs.map((y, i) => ({ x: y, y: baseDebt[i] })) },
      { name: 'ShockDebt', color: '#dc2626', dashed: true, points: yrs.map((y, i) => ({ x: y, y: shockDebt[i] })) },
      { name: 'GFN', color: '#d97706', points: yrs.map((y, i) => ({ x: y, y: gfnSeries[i] })) }
    ], {
      ariaLabel: 'IMF 부채지속가능성(DSA) 및 GFN 경로',
      refLines: [
        { y: 20, color: '#d97706', label: 'GFN 경보 20%' },
        { y: 60, color: '#64748b', label: '재정준칙 60%' }
      ]
    });

    $('imf-code-box').textContent = `# Python: IMF DataMapper / Official IMF SDMX 3.0 API (로컬 서버·스크립트용, 브라우저 CORS 미지원)
import requests
# 1) IMF WEO Debt-to-GDP (GGXWDG_NGDP)
r = requests.get("https://www.imf.org/external/datamapper/api/v1/GGXWDG_NGDP/KOR/USA/JPN/DEU", timeout=15)
print(r.json()["values"]["GGXWDG_NGDP"]["KOR"])

# 2) R (readimf / imf.data)
# install.packages("imf.data")
# library(imf.data); ifs <- load_datasets("IFS")`;
  }

  // =========================================================================
  // 3. TAB 3: INTERNATIONAL PAYMENTS — ISO 20022, IBAN, BIC, LEI, NEXUS
  // =========================================================================
  const ISO4217_SET = new Set([
    'USD','EUR','KRW','JPY','GBP','CNY','CHF','AUD','CAD','SGD','HKD','THB','MYR','IDR','INR','PHP','VND','TWD','SEK','NOK','DKK','NZD','MXN','BRL','ZAR','SAR','AED','XDR'
  ]);

  // Exact Mod-97-10 calculation for large alphanumeric strings (ISO 7064)
  function mod97(str) {
    let rem = 0;
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i);
      if (code >= 48 && code <= 57) {
        rem = (rem * 10 + (code - 48)) % 97;
      } else if (code >= 65 && code <= 90) {
        const val = code - 55; // A=10 .. Z=35
        rem = (rem * 100 + val) % 97;
      } else {
        return -1;
      }
    }
    return rem;
  }

  function validateIban(raw) {
    const s = raw.replace(/\s+/g, '').toUpperCase();
    if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/.test(s)) return { ok: false, reason: '형식 오류 (국가코드2 + 체크2 + BBAN 11~30자)' };
    const rearranged = s.slice(4) + s.slice(0, 4);
    const ok = mod97(rearranged) === 1;
    return { ok, clean: s, reason: ok ? `유효한 IBAN (국가 ${s.slice(0, 2)}, Mod-97-10 통과)` : '체크섬(Mod-97-10) 불일치' };
  }

  function validateBic(raw) {
    const s = raw.replace(/\s+/g, '').toUpperCase();
    const ok = /^[A-Z]{4}[A-Z]{2}[A-Z2-9][A-NP-Z0-9]([A-Z0-9]{3})?$/.test(s);
    return {
      ok,
      clean: s,
      reason: ok
        ? `유효한 SWIFT/BIC (${s.length}자 · 은행 ${s.slice(0, 4)} / 국가 ${s.slice(4, 6)} / 지역 ${s.slice(6, 8)})`
        : 'ISO 9362 형식 오류 (8자리 또는 11자리 영숫자)'
    };
  }

  function validateLei(raw) {
    const s = raw.replace(/\s+/g, '').toUpperCase();
    if (!/^[A-Z0-9]{18}[0-9]{2}$/.test(s)) return { ok: false, reason: 'ISO 17442 형식 오류 (20자리, 끝 2자 숫자)' };
    const ok = mod97(s) === 1;
    return { ok, clean: s, reason: ok ? `유효한 LEI (LOU ${s.slice(0, 4)}, Mod-97-10 통과)` : 'LEI 체크섬(Mod-97-10) 불일치' };
  }

  const SAMPLE_PACS008 = `<?xml version="1.0" encoding="UTF-8"?>
<Document xmlns="urn:iso:std:iso:20022:tech:xsd:pacs.008.001.08">
  <FIToFICstmrCdtTrf>
    <GrpHdr>
      <MsgId>NEXUS-KR-SG-20261226-0001</MsgId>
      <CreDtTm>2026-12-26T10:30:00Z</CreDtTm>
      <NbOfTxs>2</NbOfTxs>
      <CtrlSum>12500.50</CtrlSum>
      <SttlmInf><SttlmMtd>CLRG</SttlmMtd></SttlmInf>
    </GrpHdr>
    <CdtTrfTxInf>
      <PmtId><EndToEndId>E2E-2026-001</EndToEndId></PmtId>
      <IntrBkSttlmAmt Ccy="EUR">7500.50</IntrBkSttlmAmt>
      <Dbtr><Nm>HANKOOK EXPORT CO LTD</Nm><PstlAdr><Ctry>KR</Ctry></PstlAdr></Dbtr>
      <DbtrAgt><FinInstnId><BICFI>KOEXKRSEXXX</BICFI></FinInstnId></DbtrAgt>
      <CdtrAgt><FinInstnId><BICFI>DEUTDEFFXXX</BICFI></FinInstnId></CdtrAgt>
      <Cdtr><Nm>BERLIN TECH GMBH</Nm><PstlAdr><Ctry>DE</Ctry></PstlAdr></Cdtr>
      <CdtrAcct><Id><IBAN>DE89370400440532013000</IBAN></Id></CdtrAcct>
    </CdtTrfTxInf>
    <CdtTrfTxInf>
      <PmtId><EndToEndId>E2E-2026-002</EndToEndId></PmtId>
      <IntrBkSttlmAmt Ccy="EUR">5000.00</IntrBkSttlmAmt>
      <Dbtr><Nm>SEOUL SEMICONDUCTOR LAB</Nm><PstlAdr><Ctry>KR</Ctry></PstlAdr></Dbtr>
      <DbtrAgt><FinInstnId><BICFI>CZNBKRSEXXX</BICFI></FinInstnId></DbtrAgt>
      <CdtrAgt><FinInstnId><BICFI>BNPAFRPPXXX</BICFI></FinInstnId></CdtrAgt>
      <Cdtr><Nm>PARIS PHOTONICS SAS</Nm><PstlAdr><Ctry>FR</Ctry></PstlAdr></Cdtr>
      <CdtrAcct><Id><IBAN>FR7630006000011234567890189</IBAN></Id></CdtrAcct>
    </CdtTrfTxInf>
  </FIToFICstmrCdtTrf>
</Document>`;

  function validateIso20022Xml() {
    const raw = ($('iso-xml-input').value || '').trim();
    const out = $('iso-validation-out');
    if (!raw) {
      out.innerHTML = '<p class="muted">ISO 20022 XML 전문을 입력하거나 샘플을 로드하세요.</p>';
      return;
    }

    const checks = [];
    const addCheck = (ok, title, detail, level) => checks.push({ ok, title, detail, level: level || (ok ? 'good' : 'bad') });

    // Security Gate 1: Size limit
    if (raw.length > MAX_XML_BYTES) {
      addCheck(false, '보안 크기 제한 초과', `입력 크기(${raw.length}B)가 최대 허용치(512KB)를 초과합니다.`);
      renderIsoChecks(checks);
      return;
    }

    // Security Gate 2: Block DOCTYPE / ENTITY (XXE / Billion Laughs defense-in-depth)
    if (/<!\s*(DOCTYPE|ENTITY)/i.test(raw)) {
      addCheck(false, '보안 차단 (XXE 방어)', '<!DOCTYPE 또는 <!ENTITY 선언이 포함된 XML은 보안상 파싱을 거부합니다.');
      renderIsoChecks(checks);
      return;
    }
    addCheck(true, '보안 사전 검사 (XXE·크기)', 'DOCTYPE/ENTITY 미포함, 로컬 브라우저 메모리 전용 처리');

    // Parse XML safely via DOMParser
    const doc = new DOMParser().parseFromString(raw, 'application/xml');
    const parseErr = doc.getElementsByTagName('parsererror')[0];
    if (parseErr) {
      addCheck(false, 'XML 구문 오류', parseErr.textContent.slice(0, 180));
      renderIsoChecks(checks);
      return;
    }
    addCheck(true, 'XML Well-Formed 검증', '표준 XML 트리 파싱 통과');

    const root = doc.documentElement;
    const ns = root.getAttribute('xmlns') || '';
    const isPacs008 = ns.includes('pacs.008') || doc.getElementsByTagName('FIToFICstmrCdtTrf').length > 0;
    const isCamt053 = ns.includes('camt.053') || doc.getElementsByTagName('BkToCstmrStmt').length > 0;
    addCheck(isPacs008 || isCamt053, '메시지 유형 식별', isPacs008 ? `pacs.008 (은행간 고객신용이체 · ${ns || 'no xmlns'})` : isCamt053 ? `camt.053 (은행 거래명세서 · ${ns || 'no xmlns'})` : 'pacs.008 / camt.053 루트 요소 미감지', isPacs008 || isCamt053 ? 'good' : 'warn');

    const txt = (tag) => {
      const el = doc.getElementsByTagName(tag)[0];
      return el ? el.textContent.trim() : '';
    };

    // MsgId & CreDtTm
    const msgId = txt('MsgId');
    addCheck(msgId.length > 0 && msgId.length <= 35, 'GrpHdr / MsgId (≤35자)', msgId ? `"${msgId}" (${msgId.length}자)` : 'MsgId 누락');
    const creDt = txt('CreDtTm');
    addCheck(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(creDt), 'CreDtTm (ISO-8601)', creDt || 'CreDtTm 누락');

    if (isPacs008) {
      const txs = Array.from(doc.getElementsByTagName('CdtTrfTxInf'));
      const nbOfTxs = Number(txt('NbOfTxs'));
      addCheck(nbOfTxs === txs.length && txs.length > 0, 'CBPR+ 거래 건수 일치 (NbOfTxs)', `헤더 ${nbOfTxs}건 vs 실제 CdtTrfTxInf ${txs.length}건`);

      let sumAmt = 0;
      const badCcys = [];
      let travelRuleMissing = 0;
      txs.forEach((tx) => {
        const amtEl = tx.getElementsByTagName('IntrBkSttlmAmt')[0];
        const v = amtEl ? Number(amtEl.textContent.trim()) : NaN;
        const ccy = amtEl ? (amtEl.getAttribute('Ccy') || '').trim() : '';
        if (Number.isFinite(v)) sumAmt += v;
        if (!ISO4217_SET.has(ccy)) badCcys.push(ccy || '(없음)');
        // FATF Travel Rule / BIS Project Mandala check (>= 1,000 requires Debtor & Creditor Name)
        if (v >= 1000) {
          const dNm = tx.getElementsByTagName('Dbtr')[0]?.getElementsByTagName('Nm')[0]?.textContent.trim();
          const cNm = tx.getElementsByTagName('Cdtr')[0]?.getElementsByTagName('Nm')[0]?.textContent.trim();
          if (!dNm || !cNm) travelRuleMissing++;
        }
      });

      const ctrlSumStr = txt('CtrlSum');
      if (ctrlSumStr) {
        const ctrlSum = Number(ctrlSumStr);
        const match = Math.abs(ctrlSum - sumAmt) < 0.005;
        addCheck(match, '제어합계 일치 (CtrlSum)', `헤더 ${ctrlSum.toFixed(2)} vs 합계 ${sumAmt.toFixed(2)}`);
      }
      addCheck(badCcys.length === 0, 'ISO 4217 통화코드 검증', badCcys.length === 0 ? '모든 거래 통화코드 유효' : `미지원/오류 통화코드: ${badCcys.join(', ')}`);
      addCheck(travelRuleMissing === 0, 'FATF Travel Rule / Project Mandala', travelRuleMissing === 0 ? '고액(≥1,000) 송·수취인 실명 필드 충족' : `송·수취인 정보 누락 거래 ${travelRuleMissing}건`, travelRuleMissing === 0 ? 'good' : 'warn');
    }

    // Validate all BICFI & IBAN tags inside the XML
    const bics = Array.from(doc.getElementsByTagName('BICFI')).map((e) => e.textContent.trim());
    if (bics.length) {
      const badBics = bics.filter((b) => !validateBic(b).ok);
      addCheck(badBics.length === 0, `ISO 9362 SWIFT/BIC 검증 (${bics.length}건)`, badBics.length === 0 ? bics.join(', ') : `오류 BIC: ${badBics.join(', ')}`);
    }
    const ibans = Array.from(doc.getElementsByTagName('IBAN')).map((e) => e.textContent.trim());
    if (ibans.length) {
      const badIbans = ibans.filter((ib) => !validateIban(ib).ok);
      addCheck(badIbans.length === 0, `ISO 13616 IBAN Mod-97 검증 (${ibans.length}건)`, badIbans.length === 0 ? ibans.join(', ') : `체크섬 오류 IBAN: ${badIbans.join(', ')}`);
    }

    renderIsoChecks(checks);
  }

  function renderIsoChecks(checks) {
    const passCount = checks.filter((c) => c.ok).length;
    const html = `
      <div class="kpi-grid mb-8">
        <div class="kpi"><span class="kpi-label">검증 통과 항목</span><strong class="kpi-val" style="color:${passCount === checks.length ? 'var(--good)' : 'var(--bad)'}">${passCount} / ${checks.length}</strong><span class="kpi-sub">${passCount === checks.length ? 'CBPR+ 기본 규칙 충족' : '수정 필요 항목 존재'}</span></div>
      </div>
      <div class="table-wrap"><table>
        <thead><tr><th>상태</th><th>검증 항목</th><th>상세 결과</th></tr></thead>
        <tbody>
          ${checks.map((c) => `<tr>
            <td><span class="status-pill ${c.level}">${c.ok ? 'PASS' : 'FAIL'}</span></td>
            <td><strong>${esc(c.title)}</strong></td>
            <td class="wrap mono">${esc(c.detail)}</td>
          </tr>`).join('')}
        </tbody>
      </table></div>`;
    $('iso-validation-out').innerHTML = html;
  }

  function runIdValidators() {
    const ibanRes = validateIban($('in-val-iban').value || '');
    const bicRes = validateBic($('in-val-bic').value || '');
    const leiRes = validateLei($('in-val-lei').value || '');
    $('out-val-iban').innerHTML = `<span class="status-pill ${ibanRes.ok ? 'good' : 'bad'}">${ibanRes.ok ? 'VALID' : 'INVALID'}</span> ${esc(ibanRes.reason)}`;
    $('out-val-bic').innerHTML = `<span class="status-pill ${bicRes.ok ? 'good' : 'bad'}">${bicRes.ok ? 'VALID' : 'INVALID'}</span> ${esc(bicRes.reason)}`;
    $('out-val-lei').innerHTML = `<span class="status-pill ${leiRes.ok ? 'good' : 'bad'}">${leiRes.ok ? 'VALID' : 'INVALID'}</span> ${esc(leiRes.reason)}`;
  }

  function runNexusSim() {
    const amtUsd = Number($('in-nexus-amt').value) || 5000;
    const corridor = $('in-nexus-corridor').value;
    const corridors = {
      'KR-SG': { name: '한국 ↔ 싱가포르 (PayNow)', legacyFeePct: 3.8, legacyWire: 35, legacyHrs: 36, nexusFeePct: 0.45, nexusSec: 45 },
      'KR-EU': { name: '한국 ↔ 유로존 (SEPA Inst)', legacyFeePct: 3.4, legacyWire: 30, legacyHrs: 28, nexusFeePct: 0.55, nexusSec: 50 },
      'KR-TH': { name: '한국 ↔ 태국 (PromptPay)', legacyFeePct: 4.5, legacyWire: 40, legacyHrs: 48, nexusFeePct: 0.50, nexusSec: 40 },
      'US-IN': { name: '미국 ↔ 인도 (UPI)', legacyFeePct: 4.2, legacyWire: 35, legacyHrs: 40, nexusFeePct: 0.42, nexusSec: 35 }
    };
    const c = corridors[corridor] || corridors['KR-SG'];
    const legacyTotalCost = amtUsd * (c.legacyFeePct / 100) + c.legacyWire;
    const legacyTotalPct = (legacyTotalCost / amtUsd) * 100;
    const nexusTotalCost = amtUsd * (c.nexusFeePct / 100) + 0.5;
    const nexusTotalPct = (nexusTotalCost / amtUsd) * 100;
    const saved = legacyTotalCost - nexusTotalCost;

    $('nexus-kpis').innerHTML = `
      <div class="kpi"><span class="kpi-label">기존 환거래은행 (SWIFT MT/CBPR+)</span><strong class="kpi-val" style="color:var(--bad)">$${legacyTotalCost.toFixed(1)} (${legacyTotalPct.toFixed(2)}%)</strong><span class="kpi-sub">정산 약 ${c.legacyHrs}시간 · 중개은행 경유</span></div>
      <div class="kpi"><span class="kpi-label">BIS Project Nexus (IPS 연동)</span><strong class="kpi-val" style="color:var(--good)">$${nexusTotalCost.toFixed(1)} (${nexusTotalPct.toFixed(2)}%)</strong><span class="kpi-sub">실시간 ${c.nexusSec}초 정산 · FXP 환율 사전확정</span></div>
      <div class="kpi"><span class="kpi-label">건당 비용 절감</span><strong class="kpi-val">$${saved.toFixed(1)}</strong><span class="kpi-sub">비용 ${((saved / legacyTotalCost) * 100).toFixed(0)}% 절감</span></div>
      <div class="kpi"><span class="kpi-label">G20 2027 목표 (≤1% · ≤60분)</span><strong class="kpi-val" style="color:${nexusTotalPct <= 1.0 ? 'var(--good)' : 'var(--warn)'}">${nexusTotalPct <= 1.0 ? '목표 충족' : '근접'}</strong><span class="kpi-sub">${esc(c.name)}</span></div>
    `;
  }

  // =========================================================================
  // 4. TAB 4: BIS PROJECT PYXTRIAL (STABLECOIN BALANCE-SHEET SUPERVISION)
  // =========================================================================
  function runPyxtrial() {
    const supply = Number($('in-pyx-supply').value);
    const tbill = Number($('in-pyx-tbill').value);
    const cash = Number($('in-pyx-cash').value);
    const repo = Number($('in-pyx-repo').value);
    const corp = Number($('in-pyx-corp').value);
    const risky = Number($('in-pyx-risky').value);

    $('v-pyx-supply').textContent = `$${supply}B`;
    $('v-pyx-tbill').textContent = `$${tbill}B`;
    $('v-pyx-cash').textContent = `$${cash}B`;
    $('v-pyx-repo').textContent = `$${repo}B`;
    $('v-pyx-corp').textContent = `$${corp}B`;
    $('v-pyx-risky').textContent = `$${risky}B`;

    const totalAssets = tbill + cash + repo + corp + risky;
    const coverageRatio = (totalAssets / supply) * 100;
    // Basel III LCR-style HQLA weights: Cash/T-Bills/O/N Repo = 100%, Corp Bonds = 50%, Risky/Crypto = 0%
    const hqla = tbill * 1.0 + cash * 1.0 + repo * 0.98 + corp * 0.5 + risky * 0.0;
    const hqlaRatio = (hqla / supply) * 100;

    // Stress redemption scenarios (20%, 40%, 60%, 80% bank run with fire-sale haircuts on non-HQLA)
    const runPcts = [10, 20, 40, 60, 80];
    const stressPts = runPcts.map((pct) => {
      const outflow = supply * (pct / 100);
      // Fire-sale stressed liquidation value
      const liquidVal = cash * 0.98 + tbill * 0.99 + repo * 0.97 + corp * 0.72 + risky * 0.35;
      const postBuffer = ((liquidVal - outflow) / Math.max(0.1, supply - outflow)) * 100;
      return { x: `${pct}% 런`, y: Math.max(0, Math.min(130, postBuffer)) };
    });

    const status = coverageRatio < 100
      ? '<span class="status-pill bad">준비금 부족 (Depeg 위험)</span>'
      : hqlaRatio < 85
        ? '<span class="status-pill warn">HQLA 유동성 취약</span>'
        : '<span class="status-pill good">감독 기준 충족 (건전)</span>';

    $('pyx-kpis').innerHTML = `
      <div class="kpi"><span class="kpi-label">총 준비자산 / 발행량</span><strong class="kpi-val" style="color:${coverageRatio >= 100 ? 'var(--good)' : 'var(--bad)'}">${coverageRatio.toFixed(1)}%</strong><span class="kpi-sub">$${totalAssets.toFixed(1)}B / $${supply.toFixed(1)}B</span></div>
      <div class="kpi"><span class="kpi-label">바젤III HQLA 유동성 비율</span><strong class="kpi-val">${hqlaRatio.toFixed(1)}%</strong><span class="kpi-sub">국채·현금·레포 가중 합계 $${hqla.toFixed(1)}B</span></div>
      <div class="kpi"><span class="kpi-label">40% 대량환매 후 커버리지</span><strong class="kpi-val" style="color:${stressPts[2].y >= 100 ? 'var(--good)' : 'var(--bad)'}">${stressPts[2].y.toFixed(1)}%</strong><span class="kpi-sub">투매 헤어컷 반영</span></div>
      <div class="kpi"><span class="kpi-label">Pyxtrial 감독 판정</span><strong class="kpi-val" style="font-size:14px;">${status}</strong><span class="kpi-sub">자산≥부채 실시간 모니터링</span></div>
    `;

    api().renderLineSvg($('pyx-chart'), [
      { name: 'PostRunCoverage', color: '#dc2626', points: stressPts }
    ], {
      ariaLabel: '스테이블코인 대량환매 스트레스 테스트',
      refLines: [{ y: 100, color: '#16a34a', label: '1:1 페그 유지선 (100%)' }]
    });
  }

  // =========================================================================
  // 5. TAB 8 SUPPLEMENT: bis-med-it/pysdmx · sdmx-rest4js · marco-BIS
  // =========================================================================
  function renderBisDevSnippets() {
    const box = $('bis-dev-snippets');
    if (!box) return;
    box.textContent = `# 1) bis-med-it/pysdmx (Apache-2.0) — 공식 BIS SDMX Python SDK
pip install pysdmx
python -c "
from pysdmx.api.fmr import RegistryClient
client = RegistryClient('https://stats.bis.org/api/v2')
flows = client.get_dataflows()
print('BIS Dataflows:', len(flows))
"

# 2) bis-med-it/sdmx-rest4js (Apache-2.0) — JS/TS SDMX 클라이언트
# https://github.com/bis-med-it/sdmx-rest4js

# 3) bis-med-it/marco-BIS (Apache-2.0) — MaRCo@BIS 에이전트 거시계량 분석
# https://github.com/bis-med-it/marco-BIS`;
  }

  // =========================================================================
  // 6. WIRE EVENTS & INIT
  // =========================================================================
  function initIntlModules() {
    // Portal live refreshes
    const btnEcb = $('btn-ecb-refresh');
    if (btnEcb) btnEcb.addEventListener('click', () => { loadEcbLiveFx(); loadWorldBankExternal(); });

    // Tab 2: IMF
    if ($('in-sdr-amt')) $('in-sdr-amt').addEventListener('input', renderEcbAndSdr);
    ['in-dsa-d0','in-dsa-r','in-dsa-g','in-dsa-pb','in-dsa-fxshare','in-dsa-fxdep','in-dsa-roll'].forEach((id) => {
      const el = $(id);
      if (el) el.addEventListener('input', runImfDsa);
    });
    const dsaPresets = {
      kr: { d0: 54.0, r: 3.4, g: 3.6, pb: -1.2, fx: 5, dep: 10, roll: 12 },
      us: { d0: 122.0, r: 4.1, g: 3.8, pb: -3.5, fx: 0, dep: 0, roll: 22 },
      em: { d0: 68.0, r: 6.5, g: 4.5, pb: -2.0, fx: 45, dep: 25, roll: 18 }
    };
    document.querySelectorAll('#imf-dsa-presets .chip-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#imf-dsa-presets .chip-toggle').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const p = dsaPresets[btn.dataset.preset];
        $('in-dsa-d0').value = p.d0;
        $('in-dsa-r').value = p.r;
        $('in-dsa-g').value = p.g;
        $('in-dsa-pb').value = p.pb;
        $('in-dsa-fxshare').value = p.fx;
        $('in-dsa-fxdep').value = p.dep;
        $('in-dsa-roll').value = p.roll;
        runImfDsa();
      });
    });

    // Tab 3: ISO 20022 & Payments
    if ($('iso-xml-input')) {
      $('iso-xml-input').value = SAMPLE_PACS008;
      $('btn-iso-validate').addEventListener('click', validateIso20022Xml);
      $('btn-iso-sample').addEventListener('click', () => {
        $('iso-xml-input').value = SAMPLE_PACS008;
        validateIso20022Xml();
        api().showToast('pacs.008 표준 샘플을 로드했습니다.');
      });
      $('btn-iso-bad-sample').addEventListener('click', () => {
        $('iso-xml-input').value = SAMPLE_PACS008
          .replace('<CtrlSum>12500.50</CtrlSum>', '<CtrlSum>99999.00</CtrlSum>')
          .replace('DE89370400440532013000', 'DE00370400440532013000');
        validateIso20022Xml();
        api().showToast('오류 테스트 샘플(CtrlSum·IBAN 체크섬 오류)을 검증했습니다.');
      });
      validateIso20022Xml();
    }
    ['in-val-iban', 'in-val-bic', 'in-val-lei'].forEach((id) => {
      const el = $(id);
      if (el) el.addEventListener('input', runIdValidators);
    });
    if ($('in-val-iban')) runIdValidators();

    if ($('in-nexus-amt')) {
      $('in-nexus-amt').addEventListener('input', runNexusSim);
      $('in-nexus-corridor').addEventListener('change', runNexusSim);
      runNexusSim();
    }

    // Tab 4: Pyxtrial
    ['in-pyx-supply','in-pyx-tbill','in-pyx-cash','in-pyx-repo','in-pyx-corp','in-pyx-risky'].forEach((id) => {
      const el = $(id);
      if (el) el.addEventListener('input', runPyxtrial);
    });
    const pyxPresets = {
      usdc: { s: 100, tb: 78, ca: 12, rp: 11, co: 0, rk: 0 },
      mixed: { s: 100, tb: 52, ca: 8, rp: 10, co: 18, rk: 14 },
      fragile: { s: 100, tb: 25, ca: 10, rp: 5, co: 25, rk: 32 }
    };
    document.querySelectorAll('#pyx-presets .chip-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#pyx-presets .chip-toggle').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const p = pyxPresets[btn.dataset.preset];
        $('in-pyx-supply').value = p.s;
        $('in-pyx-tbill').value = p.tb;
        $('in-pyx-cash').value = p.ca;
        $('in-pyx-repo').value = p.rp;
        $('in-pyx-corp').value = p.co;
        $('in-pyx-risky').value = p.rk;
        runPyxtrial();
      });
    });
    if ($('in-pyx-supply')) runPyxtrial();

    renderBisDevSnippets();
    runImfDsa();
    loadEcbLiveFx();
    loadWorldBankExternal();
  }

  initIntlModules();
})();
