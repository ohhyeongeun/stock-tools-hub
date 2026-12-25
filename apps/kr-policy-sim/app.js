(() => {
  "use strict";

  const STORAGE_KEY = "kr_policy_sim_v1";
  const SESSION_KEY_NAME = "kr_policy_sim_openfiscal_byok";
  const MAX_QUARTERS = 16;

  // Runtime-only API key holder (never persisted unless user opts into sessionStorage)
  let runtimeApiKey = "";

  const esc = (s) =>
    String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");

  const safeUrl = (url) => {
    try {
      const u = new URL(url, window.location.href);
      return u.protocol === "https:" || u.protocol === "http:" ? u.href : "#";
    } catch {
      return "#";
    }
  };

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const round1 = (v) => Math.round(v * 10) / 10;
  const round2 = (v) => Math.round(v * 100) / 100;
  const roundQ = (v) => Math.round(v * 4) / 4;
  const el = (id) => document.getElementById(id);

  function loadStore() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { bestScore: null, unlocked: {}, runs: 0 };
      const parsed = JSON.parse(raw);
      return {
        bestScore: typeof parsed.bestScore === "number" ? parsed.bestScore : null,
        unlocked: parsed.unlocked && typeof parsed.unlocked === "object" ? parsed.unlocked : {},
        runs: typeof parsed.runs === "number" ? parsed.runs : 0
      };
    } catch {
      return { bestScore: null, unlocked: {}, runs: 0 };
    }
  }

  function saveStore(store) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage quota or sandbox restrictions
    }
  }

  function loadSessionKey() {
    try {
      return window.sessionStorage.getItem(SESSION_KEY_NAME) || "";
    } catch {
      return "";
    }
  }

  function saveSessionKey(val) {
    try {
      if (val) window.sessionStorage.setItem(SESSION_KEY_NAME, val);
      else window.sessionStorage.removeItem(SESSION_KEY_NAME);
    } catch {
      // Ignore sandbox restrictions
    }
  }

  function showToast(msg) {
    const t = el("toast");
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      t.hidden = true;
    }, 2200);
  }

  const PRESETS = {
    base: {
      label: "기본 국면",
      rate: 3.0, tone: "neutral", fxStance: "none",
      fiscal: "neutral", dsr: 2, pfStance: "manage",
      cpi: 2.6, cpiE: 2.4, gdp: 2.2, gPot: 2.0, unemp: 3.0, rStar: 0.75,
      fx: 1350, fxBase: 1320, hhDebt: 93.5, hhGrowth: 3.5,
      govDebt: 51.5, fiscalBal: -1.8, ktbYield: 3.3, pfRisk: 42, cred: 68
    },
    fx: {
      label: "고환율·고물가",
      rate: 3.5, tone: "hawk", fxStance: "verbal",
      fiscal: "tight", dsr: 2, pfStance: "manage",
      cpi: 3.9, cpiE: 3.5, gdp: 1.8, gPot: 2.0, unemp: 3.2, rStar: 0.75,
      fx: 1465, fxBase: 1320, hhDebt: 94.0, hhGrowth: 2.8,
      govDebt: 52.0, fiscalBal: -2.1, ktbYield: 3.9, pfRisk: 48, cred: 58
    },
    pf: {
      label: "부동산·PF 경색",
      rate: 3.25, tone: "neutral", fxStance: "none",
      fiscal: "neutral", dsr: 3, pfStance: "tight",
      cpi: 2.4, cpiE: 2.3, gdp: 1.3, gPot: 2.0, unemp: 3.5, rStar: 0.5,
      fx: 1385, fxBase: 1320, hhDebt: 97.5, hhGrowth: 4.5,
      govDebt: 52.8, fiscalBal: -2.4, ktbYield: 3.6, pfRisk: 72, cred: 56
    },
    slump: {
      label: "내수 침체·추경 압박",
      rate: 2.75, tone: "dove", fxStance: "none",
      fiscal: "expand", dsr: 1, pfStance: "ease",
      cpi: 1.9, cpiE: 2.0, gdp: 0.9, gPot: 2.0, unemp: 3.8, rStar: 0.5,
      fx: 1395, fxBase: 1320, hhDebt: 95.0, hhGrowth: 4.0,
      govDebt: 54.0, fiscalBal: -3.2, ktbYield: 3.2, pfRisk: 54, cred: 61
    }
  };

  // 5 Fictional Institutional Archetypes (No real living politicians/officials)
  const CAST = {
    bokHawk: { name: "금통위 매파 위원", short: "금통위 매파", role: "물가·환율 안정 중시", color: "#dc2626", bg: "#fee2e2", accent: "#991b1b" },
    moef: { name: "기재부 예산실", short: "기재부 예산실", role: "재정건전성·r−g 관리", color: "#d97706", bg: "#fef3c7", accent: "#92400e" },
    fsc: { name: "금융위 사무처", short: "금융위 사무처", role: "DSR·PF 시스템 안정", color: "#0f766e", bg: "#ccfbf1", accent: "#115e59" },
    market: { name: "외환·채권시장", short: "외환·채권시장", role: "원/달러·국고채 수급", color: "#7c3aed", bg: "#ede9fe", accent: "#5b21b6" },
    household: { name: "가계·영끌 대표", short: "가계·영끌", role: "주담대·내수 체감경기", color: "#2563eb", bg: "#dbeafe", accent: "#1e40af" }
  };

  function portraitSvg(id) {
    const c = CAST[id] || CAST.bokHawk;
    const shapes = {
      bokHawk: `<path d="M25 98c5-24 19-32 29-32s24 8 29 32" fill="${c.accent}"/><circle cx="54" cy="44" r="19" fill="#fde6d2"/><path d="M35 40c2-18 36-20 38 0-6-8-14-10-19-10s-13 2-19 10z" fill="#334155"/><rect x="41" y="42" width="10" height="6" rx="2" fill="none" stroke="#1e293b" stroke-width="2"/><rect x="57" y="42" width="10" height="6" rx="2" fill="none" stroke="#1e293b" stroke-width="2"/><line x1="51" y1="45" x2="57" y2="45" stroke="#1e293b" stroke-width="2"/><path d="M47 54c4-2 10-2 14 0" stroke="#7f1d1d" stroke-width="2" fill="none" stroke-linecap="round"/>`,
      moef: `<path d="M23 98c6-25 20-33 31-33s25 8 31 33" fill="#334155"/><polygon points="54,65 48,88 54,96 60,88" fill="${c.color}"/><circle cx="54" cy="44" r="19" fill="#f5d5be"/><path d="M34 40c2-16 38-18 40 0-8-8-32-8-40 0z" fill="#64748b"/><circle cx="47" cy="45" r="2.1" fill="#1e293b"/><circle cx="61" cy="45" r="2.1" fill="#1e293b"/><line x1="47" y1="54" x2="61" y2="54" stroke="#78350f" stroke-width="2" stroke-linecap="round"/>`,
      fsc: `<path d="M24 98c5-25 19-33 30-33s25 8 30 33" fill="${c.accent}"/><circle cx="54" cy="44" r="19" fill="#f7d8c2"/><path d="M35 38c3-16 35-16 38 0-6-7-32-7-38 0z" fill="#1f2937"/><path d="M41 40l9 2M67 40l-9 2" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/><circle cx="47" cy="46" r="2.1" fill="#1e293b"/><circle cx="61" cy="46" r="2.1" fill="#1e293b"/><path d="M47 55h14" stroke="#134e4a" stroke-width="2" stroke-linecap="round"/>`,
      market: `<path d="M26 98c4-24 18-32 28-32s24 8 28 32" fill="${c.accent}"/><circle cx="54" cy="44" r="19" fill="#fde8d7"/><path d="M34 48c0-20 8-26 20-26s20 6 20 26c-4-12-10-18-20-18s-16 6-20 18z" fill="#312e81"/><circle cx="47" cy="45" r="2.2" fill="#1e293b"/><circle cx="61" cy="45" r="2.2" fill="#1e293b"/><path d="M47 53c5 3 11 2 14-2" stroke="#5b21b6" stroke-width="2" fill="none" stroke-linecap="round"/>`,
      household: `<path d="M24 98c6-25 19-33 30-33s24 8 30 33" fill="${c.accent}"/><circle cx="54" cy="44" r="19" fill="#f9dec9"/><path d="M35 42c1-19 37-20 38 0-4-6-11-9-19-9s-15 3-19 9z" fill="#78350f"/><circle cx="47" cy="45" r="2.2" fill="#1e293b"/><circle cx="61" cy="45" r="2.2" fill="#1e293b"/><path d="M46 53c4 4 12 4 16 0" stroke="#1e40af" stroke-width="2" fill="none" stroke-linecap="round"/>`
    };
    return `<svg viewBox="0 0 108 108" xmlns="http://www.w3.org/2000/svg"><rect width="108" height="108" fill="${c.bg}"/><circle cx="54" cy="54" r="44" fill="#ffffff" fill-opacity="0.38"/>${shapes[id] || shapes.bokHawk}</svg>`;
  }

  const BASELINE_FISCAL = [
    { metric: "관리재정수지 (GDP 대비)", value: "-2.0% ~ -3.0%", note: "단순화 기준선 (추경 미반영)" },
    { metric: "국가채무비율 (GDP 대비)", value: "약 51.5%", note: "중앙+지방채무 시뮬레이션 초기값" },
    { metric: "가계부채비율 (GDP 대비)", value: "약 93.5%", note: "시뮬레이션 출발 기준선" },
    { metric: "한국은행 물가안정목표", value: "2.0%", note: "소비자물가상승률(CPI) 전년동기대비" },
    { metric: "기준 환율 벤치마크", value: "1,320원/USD", note: "환율 증강 준칙 갭 산출 기준" }
  ];

  const EVENTS = [
    {
      id: "fx-spike",
      speaker: "market",
      tag: "외환 급등",
      headline: "달러 강세로 원/달러 환율이 단기간에 35원 급등했습니다.",
      dialogue: "역외 NDF 매수가 몰리고 있습니다. 한·미 금리차 확대 우려와 수입물가 전이를 동시에 막아야 합니다.",
      choices: [
        { label: "구두개입·외환안정 의지를 분명히 밝힌다", hint: "환율↓ · 신뢰↑ · 외환시장 호감↑", effect: { dfx: -22, dcpi: -0.08, cred: 3, rel: { market: 9, bokHawk: 5, household: -2 } }, reply: "외환·채권시장: \"메시지가 명확하니 과도한 쏠림이 진정됩니다.\"" },
        { label: "펀더멘털에 맡기며 시장 개입을 최소화한다", hint: "환율 소폭↑ · 정책 일관성 유지", effect: { dfx: 16, dcpi: 0.1, cred: 1, rel: { market: -4, moef: 4, bokHawk: -2 } }, reply: "외환·채권시장: \"당분간 변동성 확대는 감수해야겠군요.\"" },
        { label: "실질금리 방어 기조를 강조하며 기대인플레를 누른다", hint: "환율↓ · CPI↓ · 성장 소폭↓", effect: { dfx: -18, dcpi: -0.16, dgdp: -0.12, cred: 4, rel: { bokHawk: 10, household: -6, market: 6 } }, reply: "외환·채권시장: \"원화 캐리 매력도가 일부 회복되고 있습니다.\"" }
      ]
    },
    {
      id: "apt-debt",
      speaker: "household",
      tag: "가계부채",
      headline: "수도권 아파트 거래가 살아나며 주담대가 빠르게 늘고 있습니다.",
      dialogue: "금리 인하 기대가 커지자 영끌 수요가 다시 붙고 있습니다. 대출 한도를 옥죄면 실수요자 반발이 거셀 텐데요.",
      choices: [
        { label: "스트레스 DSR 강화로 부채 급증을 선제 차단한다", hint: "가계부채↓ · PF위험↓ · 가계 호감↓", effect: { dhh: -1.4, dhhg: -0.8, dpf: -3, dgdp: -0.1, cred: 4, rel: { fsc: 10, bokHawk: 7, household: -9 } }, reply: "가계·영끌 대표: \"당장은 팍팍하지만 과열을 막는 데는 동의하는 목소리도 있습니다.\"" },
        { label: "정책대출만 선별 조정하고 시장 추이를 지켜본다", hint: "변동 완만 · 균형 유지", effect: { dhh: -0.4, dpf: -1, cred: 2, rel: { fsc: 3, household: 1, moef: 2 } }, reply: "가계·영끌 대표: \"실수요자 숨통은 트였는데, 집값 불안은 남네요.\"" },
        { label: "서민 주거안정을 우선해 대출 규제를 완화한다", hint: "성장↑ · 가계부채↑ · 금융안정↓", effect: { dhh: 1.6, dhhg: 1.1, dpf: 4, dgdp: 0.18, cred: -4, rel: { household: 10, fsc: -10, bokHawk: -7 } }, reply: "가계·영끌 대표: \"단기 숨통은 트였지만 이자 부담은 더 커질 수 있겠어요.\"" }
      ]
    },
    {
      id: "supp-budget",
      speaker: "moef",
      tag: "추경 압박",
      headline: "국회·지자체에서 민생 회복 추경 편성 요구가 커졌습니다.",
      dialogue: "세수 여건이 넉넉지 않은 상황에서 국채 발행이 늘면 국가채무비율과 국고채 금리가 동시에 뛸 수 있습니다.",
      choices: [
        { label: "재정준칙 기조를 지키며 기금·예산 재배치로 대응한다", hint: "국가채무↓ · 신뢰↑ · 성장 소폭↓", effect: { ddebt: -0.4, dfbal: 0.35, dyield: -0.12, dgdp: -0.1, cred: 5, rel: { moef: 11, market: 6, household: -4 } }, reply: "기재부 예산실: \"재정 신인도를 지키는 데 큰 힘이 됩니다.\"" },
        { label: "취약계층 선별 지원으로 규모를 최소화한다", hint: "균형적 재정 · 갈등 완화", effect: { ddebt: 0.35, dfbal: -0.25, dgdp: 0.12, cred: 2, rel: { moef: 3, household: 4, market: 1 } }, reply: "기재부 예산실: \"적자 확대는 불가피하지만 관리 가능한 범위입니다.\"" },
        { label: "대규모 확장 재정·추경으로 내수를 부양한다", hint: "성장↑ · 국가채무↑ · 물가·금리↑", effect: { ddebt: 1.35, dfbal: -0.95, dgdp: 0.35, dcpi: 0.22, dyield: 0.25, cred: -4, rel: { household: 9, moef: -11, market: -6 } }, reply: "기재부 예산실: \"국고채 수급 부담과 이자비용 증가가 우려됩니다.\"" }
      ]
    },
    {
      id: "pf-crunch",
      speaker: "fsc",
      tag: "부동산 PF",
      headline: "지방 미분양이 늘면서 중견 건설사 PF 만기 연장이 막혔습니다.",
      dialogue: "옥석 가리기가 늦어지면 부실이 금융권으로 번지고, 반대로 한꺼번에 정리하면 신용경색이 올 수 있습니다.",
      choices: [
        { label: "사업성 평가 강화로 부실 사업장을 신속 정리한다", hint: "PF위험 장기↓ · 단기 성장↓ · 금융위 신뢰↑", effect: { dpf: -7, dgdp: -0.16, dktb: 0.08, cred: 5, rel: { fsc: 12, market: 5, household: -5 } }, reply: "금융위 사무처: \"단기 아픔이 있어도 시스템 리스크 전이를 끊을 수 있습니다.\"" },
        { label: "대주단 협약·신보 보증으로 질서 있는 연착륙을 유도한다", hint: "PF위험↓ · 재정 소폭 부담", effect: { dpf: -4, ddebt: 0.3, cred: 3, rel: { fsc: 6, moef: -2, market: 4 } }, reply: "금융위 사무처: \"우량 사업장까지 무너지는 일은 막을 수 있겠습니다.\"" },
        { label: "유동성 공급을 확대해 만기를 전면 연장한다", hint: "단기 안정 · 중장기 PF위험↑", effect: { dpf: 6, dhh: 0.6, cred: -5, rel: { fsc: -9, bokHawk: -6, household: 4 } }, reply: "금융위 사무처: \"폭탄 돌리기라는 시장 비판을 피하기 어렵습니다.\"" }
      ]
    },
    {
      id: "agri-cpi",
      speaker: "bokHawk",
      tag: "생활물가",
      headline: "농산물·공공요금 인상이 겹쳐 체감물가가 다시 들썩입니다.",
      dialogue: "기대인플레이션이 2%대 중반 위로 안착하면 임금·서비스 가격까지 번지는 2차 파급을 막기 어렵습니다.",
      choices: [
        { label: "통화정책의 물가 안정 의지를 재확인한다", hint: "CPI↓ · 기대물가↓ · 매파 호감↑", effect: { dcpi: -0.22, dcpiE: -0.24, cred: 4, rel: { bokHawk: 10, household: -4, market: 3 } }, reply: "금통위 매파 위원: \"기대심리를 꺾으려면 원칙 있는 소통이 필수입니다.\"" },
        { label: "일시적 공급충격과 기조적 물가를 분리 설명한다", hint: "균형 소통 · 신뢰 소폭↑", effect: { dcpi: -0.05, dcpiE: -0.08, cred: 2, rel: { bokHawk: 2, household: 3, market: 2 } }, reply: "금통위 매파 위원: \"근원물가 흐름을 다음 달에도 꼼꼼히 확인합시다.\"" },
        { label: "공급 요인이니 통화긴축 부담을 줄여야 한다고 밝힌다", hint: "성장↑ · 기대물가↑ · 신뢰↓", effect: { dcpi: 0.16, dcpiE: 0.25, dgdp: 0.12, cred: -5, rel: { bokHawk: -11, household: 6, market: -4 } }, reply: "금통위 매파 위원: \"안일한 신호가 인플레 기대를 자극할까 걱정입니다.\"" }
      ]
    },
    {
      id: "semi-boom",
      speaker: "market",
      tag: "수출 호조",
      headline: "반도체·AI 서버 수출이 급증하며 경상수지가 크게 개선됐습니다.",
      dialogue: "달러 유입 덕분에 환율 방어 여력이 생겼지만, 내수 소비와의 양극화는 여전히 뚜렷합니다.",
      choices: [
        { label: "수출 호조로 확보한 여력을 국가채무·신뢰도 개선에 쓴다", hint: "환율↓ · 국가채무↓ · 성장↑", effect: { dfx: -24, dgdp: 0.28, ddebt: -0.45, cred: 4, rel: { moef: 8, market: 7, bokHawk: 3 } }, reply: "외환·채권시장: \"경상흑자 확대가 원화 약세 압력을 확실히 덜어줍니다.\"" },
        { label: "수출-내수 균형을 위해 선별적 내수 보강을 병행한다", hint: "성장↑ · 실업↓ · 가계 호감↑", effect: { dfx: -14, dgdp: 0.35, dunemp: -0.15, ddebt: 0.25, rel: { household: 8, moef: -2, market: 3 } }, reply: "외환·채권시장: \"균형 잡힌 회복 스토리가 외국인 수급에 우호적입니다.\"" },
        { label: "경기 과열 가능성에 대비해 통화·건전성 규율을 유지한다", hint: "물가↓ · 가계부채↓", effect: { dcpi: -0.12, dhh: -0.5, cred: 3, rel: { bokHawk: 7, fsc: 6, household: -3 } }, reply: "외환·채권시장: \"자산시장 쏠림을 억제하는 신중한 접근입니다.\"" }
      ]
    },
    {
      id: "us-rate-cut",
      speaker: "bokHawk",
      tag: "글로벌 금리",
      headline: "주요국 중앙은행이 금리 인하 사이클을 재개했습니다.",
      dialogue: "금리차 축소는 반갑지만, 섣부른 동반 인하는 가계부채와 수도권 집값을 다시 자극할 수 있습니다.",
      choices: [
        { label: "국내 물가·가계부채를 확인하며 독자적 속도로 간다", hint: "신뢰↑ · 부채 억제 · 환율 안정", effect: { dfx: -12, dhh: -0.5, cred: 4, rel: { bokHawk: 9, fsc: 5, household: -4 } }, reply: "금통위 매파 위원: \"한국은행의 통화정책 독립성이 돋보이는 판단입니다.\"" },
        { label: "글로벌 여건과 국내 내수를 종합해 완만한 조정을 시사한다", hint: "시장 안정 · 균형 호감", effect: { dgdp: 0.14, dfx: -6, cred: 2, rel: { market: 6, household: 4, bokHawk: -2 } }, reply: "금통위 매파 위원: \"속도 조절만 지켜진다면 시장 충격은 크지 않겠습니다.\"" },
        { label: "내수 진작을 위해 선제적 동반 인하를 강조한다", hint: "성장↑ · 환율↑ · 부채↑", effect: { dgdp: 0.25, dfx: 15, dhh: 0.9, cred: -3, rel: { household: 9, bokHawk: -8, fsc: -6 } }, reply: "금통위 매파 위원: \"부동산과 환율에 다시 불씨를 당길 위험이 큽니다.\"" }
      ]
    },
    {
      id: "ktb-wgb",
      speaker: "market",
      tag: "채권 수급",
      headline: "국고채 발행 물량과 글로벌 자금 흐름이 겹쳐 장기금리가 흔들립니다.",
      dialogue: "국고채 10년물 금리가 튀면 회사채·PF 조달비용까지 동반 상승합니다. 재정·통화 공조 메시지가 필요합니다.",
      choices: [
        { label: "발행 물량 분산과 재정 지속가능성 로드맵을 제시한다", hint: "국고채금리↓ · 신뢰↑", effect: { dyield: -0.22, ddebt: -0.2, cred: 4, rel: { market: 10, moef: 7, fsc: 3 } }, reply: "외환·채권시장: \"예측 가능한 국채 발행 계획이 변동성을 빠르게 낮춥니다.\"" },
        { label: "필요시 시장안정조치를 가동하겠다고 구두 시사한다", hint: "금리 안정 · 단기 신뢰↑", effect: { dyield: -0.15, dpf: -2, cred: 2, rel: { market: 6, fsc: 5, bokHawk: -3 } }, reply: "외환·채권시장: \"채권시장 안전판이 작동하고 있다는 인식이 형성됐습니다.\"" },
        { label: "시장 가격 발견 기능에 맡기고 관망한다", hint: "장기금리↑ · PF위험↑", effect: { dyield: 0.22, dpf: 3, cred: -2, rel: { market: -6, moef: -2, fsc: -3 } }, reply: "외환·채권시장: \"투자심리가 위축되면서 회사채 스프레드가 벌어집니다.\"" }
      ]
    }
  ];

  const ENDINGS = [
    {
      id: "soft-landing",
      tier: "TRUE ENDING · S",
      title: "연착륙 성공 (3대 정책 공조)",
      desc: "물가(CPI 2.0% 근방), 환율, 가계부채, 부동산·PF, 국가채무까지 어느 하나 터뜨리지 않고 4년 임기를 완벽하게 이끌었습니다. 한은·재정·금융위 공조의 교과서적 사례로 남았습니다.",
      check: (s) => Math.abs(s.cpi - 2.0) <= 0.65 && s.fx <= 1385 && s.pfRisk <= 50 && s.govDebt <= 58 && s.cred >= 68
    },
    {
      id: "fx-defense",
      tier: "ENDING · A",
      title: "외환방어 성공",
      desc: "글로벌 달러 강세와 대외 변동성 속에서도 원/달러 환율 급등을 효과적으로 차단하고 외환·채권시장의 신뢰를 지켜냈습니다.",
      check: (s) => s.preset === "fx" && s.fx <= 1390 && s.cred >= 58
    },
    {
      id: "volcker-kr",
      tier: "ENDING · B",
      title: "물가 안정 · 성장 희생",
      desc: "소비자물가를 목표치 아래로 확실히 눌러냈지만, 고강도 긴축과 대출 규제의 여파로 내수와 고용이 크게 위축됐습니다.",
      check: (s) => s.cpi <= 1.65 && s.gdp <= 1.25
    },
    {
      id: "hh-bomb",
      tier: "BAD ENDING · C",
      title: "가계부채 폭탄",
      desc: "완화적 통화·대출 기조가 누적되며 GDP 대비 가계부채비율이 위험 임계치를 돌파했습니다. 이자 부담이 소비를 짓누르는 악순환이 시작됐습니다.",
      check: (s) => s.hhDebt >= 103.5
    },
    {
      id: "pf-crisis",
      tier: "BAD ENDING · D",
      title: "PF 연쇄 부실",
      desc: "부동산·PF 위험지수가 통제 범위를 넘어 금융권 건전성 우려가 확산됐습니다. 신용경색과 구조조정 충격이 장기화되고 있습니다.",
      check: (s) => s.pfRisk >= 82
    },
    {
      id: "stagflation",
      tier: "BAD ENDING · D",
      title: "스태그플레이션",
      desc: "고물가와 저성장이 동시에 굳어지며 정책 신뢰도가 급락했습니다. 한은의 금리 인하도, 재정의 확대도 모두 막힌 진퇴양난의 국면입니다.",
      check: (s) => s.cpi >= 3.6 && s.gdp <= 1.3
    },
    {
      id: "fiscal-alarm",
      tier: "ENDING · C",
      title: "재정건전성 경보",
      desc: "반복된 확장 재정과 높은 조달금리(r > g)가 겹치며 국가채무비율이 가파르게 치솟았습니다. 국제신용평가사의 경고 메시지가 도착했습니다.",
      check: (s) => s.govDebt >= 63.0
    },
    {
      id: "survivor",
      tier: "ENDING · B",
      title: "무난한 임기 완주",
      desc: "크고 작은 대내외 충격 속에서도 치명적 위기 없이 16분기를 완주했습니다. 다만 다음 정책팀에는 여전히 가계부채와 잠재성장률이라는 숙제가 남아 있습니다.",
      check: () => true
    }
  ];

  // Korean Policy Rules
  function computeRules(inp) {
    const piStar = 2.0;
    const hdStar = 3.0;
    const piGap = inp.pi - piStar;
    const yGap = inp.yGap; // g - g*
    const fxGap = inp.fxGap; // % depreciation vs benchmark (positive = weak KRW)
    const hdGap = inp.hdGrowth - hdStar;
    const rStar = inp.rStar;
    const prev = inp.prevRate;
    const rho = inp.rho;

    const taylorKR = clamp(round2(rStar + inp.pi + 0.5 * piGap + 0.5 * yGap), 0.5, 7.5);
    const fxTaylor = clamp(round2(taylorKR + 0.08 * fxGap), 0.5, 7.5);
    const fsTaylor = clamp(round2(taylorKR + 0.12 * hdGap), 0.5, 7.5);
    const inertial = clamp(round2(rho * prev + (1 - rho) * ((fxTaylor + fsTaylor) / 2)), 0.5, 7.5);

    return [
      {
        id: "taylor",
        name: "기본 테일러 (한국형)",
        short: "테일러",
        formula: "r* + π + 0.5(π−π*) + 0.5(g−g*)",
        rate: taylorKR,
        note: "물가안정과 성장 갭에 균형 가중치를 둔 기준 준칙"
      },
      {
        id: "fx",
        name: "환율 증강 테일러",
        short: "환율증강",
        formula: "Taylor + 0.08 × ΔFX(%)",
        rate: fxTaylor,
        note: "소규모 개방경제 특성상 원/달러 절하 압력을 추가 반영"
      },
      {
        id: "fs",
        name: "금융안정(가계부채) 준칙",
        short: "금융안정",
        formula: "Taylor + 0.12 × (ΔHD−3.0)",
        rate: fsTaylor,
        note: "가계부채 증가 속도가 임계치를 넘을 때 추가 긴축 시그널"
      },
      {
        id: "inertial",
        name: "관성·평활화 준칙",
        short: "관성평활",
        formula: `ρ·iₜ₋₁ + (1−ρ)·평균(FX,FS)`,
        rate: inertial,
        note: "급격한 금리 변동으로 인한 시장 충격을 줄이는 점진 조정"
      }
    ];
  }

  let sim = null;
  let store = loadStore();

  function newState(presetKey = "base") {
    const p = PRESETS[presetKey] || PRESETS.base;
    const s = {
      preset: presetKey,
      quarter: 1,
      score: 0,
      finished: false,
      ending: null,
      rate: p.rate,
      tone: p.tone,
      fxStance: p.fxStance,
      fiscal: p.fiscal,
      fiscalNote: "",
      dsr: p.dsr,
      pfStance: p.pfStance,
      cpi: p.cpi,
      cpiE: p.cpiE,
      gdp: p.gdp,
      gPot: p.gPot,
      unemp: p.unemp,
      rStar: p.rStar,
      fx: p.fx,
      fxBase: p.fxBase,
      hhDebt: p.hhDebt,
      hhGrowth: p.hhGrowth,
      govDebt: p.govDebt,
      fiscalBal: p.fiscalBal,
      ktbYield: p.ktbYield,
      pfRisk: p.pfRisk,
      cred: p.cred,
      rel: { bokHawk: 58, moef: 58, fsc: 58, market: 58, household: 58 },
      history: [{ q: 0, rate: p.rate, cpi: p.cpi, fx: p.fx, debt: p.govDebt, cred: p.cred }],
      logs: [],
      lastFeedback: "",
      deck: buildEventDeck()
    };
    return s;
  }

  function buildEventDeck() {
    // 16 quarters cycling through EVENTS in deterministic varied order
    const deck = [];
    for (let i = 0; i < MAX_QUARTERS; i += 1) {
      deck.push(EVENTS[(i * 3 + Math.floor(i / 4)) % EVENTS.length]);
    }
    return deck;
  }

  function currentRulesFromSim() {
    const fxGap = ((sim.fx - sim.fxBase) / sim.fxBase) * 100;
    return computeRules({
      pi: sim.cpi,
      yGap: sim.gdp - sim.gPot,
      fxGap,
      hdGrowth: sim.hhGrowth,
      rStar: sim.rStar,
      prevRate: sim.rate,
      rho: 0.75
    });
  }

  function nominalGrowthFromSim() {
    return round2(sim.gdp + sim.cpi);
  }

  function renderKPIs() {
    const rMinusG = round2(sim.ktbYield - nominalGrowthFromSim());
    const cpiCls = Math.abs(sim.cpi - 2.0) <= 0.6 ? "good" : sim.cpi >= 3.2 ? "bad" : "warn";
    const fxCls = sim.fx <= 1370 ? "good" : sim.fx >= 1450 ? "bad" : "warn";
    const hhCls = sim.hhDebt <= 95 ? "good" : sim.hhDebt >= 101 ? "bad" : "warn";
    const pfCls = sim.pfRisk <= 50 ? "good" : sim.pfRisk >= 72 ? "bad" : "warn";
    const debtCls = sim.govDebt <= 55 ? "good" : sim.govDebt >= 61 ? "bad" : "warn";
    const rgCls = rMinusG <= 0 ? "good" : rMinusG >= 1.0 ? "bad" : "warn";
    const credCls = sim.cred >= 65 ? "good" : sim.cred < 45 ? "bad" : "warn";

    const items = [
      { label: "CPI 물가 (목표 2.0%)", val: `${sim.cpi.toFixed(2)}%`, sub: `기대 ${sim.cpiE.toFixed(2)}%`, cls: cpiCls },
      { label: "GDP 성장률 / 실업률", val: `${sim.gdp.toFixed(2)}%`, sub: `실업률 ${sim.unemp.toFixed(1)}% · 잠재 ${sim.gPot.toFixed(1)}%`, cls: sim.gdp >= 1.8 ? "good" : sim.gdp < 1.2 ? "bad" : "warn" },
      { label: "원/달러 환율", val: `${Math.round(sim.fx).toLocaleString("ko-KR")}원`, sub: `기준 대비 ${(((sim.fx - sim.fxBase) / sim.fxBase) * 100).toFixed(1)}%`, cls: fxCls },
      { label: "가계부채비율 (GDP)", val: `${sim.hhDebt.toFixed(1)}%`, sub: `증가율 ${sim.hhGrowth.toFixed(1)}%`, cls: hhCls },
      { label: "국가채무비율 (GDP)", val: `${sim.govDebt.toFixed(1)}%`, sub: `국고채 ${sim.ktbYield.toFixed(2)}%`, cls: debtCls },
      { label: "관리재정수지 / r−g", val: `${sim.fiscalBal >= 0 ? "+" : ""}${sim.fiscalBal.toFixed(2)}%`, sub: `r−g = ${rMinusG >= 0 ? "+" : ""}${rMinusG.toFixed(2)}%p`, cls: rgCls },
      { label: "부동산·PF 위험지수", val: `${Math.round(sim.pfRisk)}`, sub: "0 안전 ~ 100 위기", cls: pfCls },
      { label: "정책·시장 신뢰도", val: `${Math.round(sim.cred)}`, sub: "0 붕괴 ~ 100 최고", cls: credCls }
    ];

    el("kpi-grid").innerHTML = items.map((k) => `
      <div class="kpi">
        <span class="kpi-label">${esc(k.label)}</span>
        <strong class="kpi-val">${esc(k.val)}</strong>
        <span class="kpi-sub"><span class="badge ${k.cls}">${esc(k.sub)}</span></span>
      </div>
    `).join("");
  }

  function renderControls() {
    el("quarter-badge").textContent = `${Math.min(sim.quarter, MAX_QUARTERS)}Q / ${MAX_QUARTERS}Q`;
    el("score-badge").textContent = `점수 ${Math.round(sim.score)}`;
    el("v-rate").textContent = `${sim.rate.toFixed(2)}%`;
    el("in-rate").value = String(sim.rate);
    el("fiscal-note").value = sim.fiscalNote;

    // Segmented groups
    document.querySelectorAll("#tone-group .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.tone === sim.tone));
    document.querySelectorAll("#fx-group .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.fx === sim.fxStance));
    document.querySelectorAll("#fiscal-group .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.fiscal === sim.fiscal));
    document.querySelectorAll("#dsr-group .seg-btn").forEach((b) => b.classList.toggle("active", Number(b.dataset.dsr) === sim.dsr));
    document.querySelectorAll("#pf-group .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.pf === sim.pfStance));
    document.querySelectorAll("#preset-buttons .chip-btn").forEach((b) => b.classList.toggle("active", b.dataset.preset === sim.preset));

    // Rules mini view
    const rules = currentRulesFromSim();
    const avgRef = roundQ(rules.reduce((a, r) => a + r.rate, 0) / rules.length);
    el("v-rule-ref").textContent = `${avgRef.toFixed(2)}%`;

    const pct = (v) => clamp(((v - 0.5) / 7.0) * 100, 0, 100);
    el("marker-ref").style.left = `${pct(avgRef)}%`;
    el("marker-rate").style.left = `${pct(sim.rate)}%`;

    el("mini-rules-grid").innerHTML = rules.map((r) => `
      <div class="mini-rule" title="${esc(r.name)}">
        <span>${esc(r.short)}</span>
        <strong>${r.rate.toFixed(2)}%</strong>
      </div>
    `).join("");

    const diff = sim.rate - avgRef;
    const statusBadge = el("rule-status-badge");
    if (Math.abs(diff) <= 0.35) {
      statusBadge.textContent = "적정 구간";
      statusBadge.className = "badge good";
      el("rule-note").textContent = "현재 기준금리가 4대 정책 준칙 평균과 잘 맞습니다.";
    } else if (diff > 0.35) {
      statusBadge.textContent = "긴축 우위";
      statusBadge.className = "badge warn";
      el("rule-note").textContent = `준칙 평균 대비 +${diff.toFixed(2)}%p 높습니다 (물가·환율 방어 우위, 성장 둔화 유의).`;
    } else {
      statusBadge.textContent = "완화 우위";
      statusBadge.className = "badge bad";
      el("rule-note").textContent = `준칙 평균 대비 ${diff.toFixed(2)}%p 낮습니다 (내수 지지 우위, 환율·부채 자극 유의).`;
    }

    // Domar mini tracker
    const gNom = nominalGrowthFromSim();
    const rg = round2(sim.ktbYield - gNom);
    el("domar-mini").innerHTML = `
      <div class="domar-chip"><span>명목 g (g+π)</span><strong>${gNom.toFixed(2)}%</strong></div>
      <div class="domar-chip"><span>r − g</span><strong style="color:${rg > 0 ? "var(--bad)" : "var(--good)"}">${rg >= 0 ? "+" : ""}${rg.toFixed(2)}%p</strong></div>
      <div class="domar-chip"><span>국가채무</span><strong>${sim.govDebt.toFixed(1)}%</strong></div>
    `;

    // Archetype approval bars
    el("cast-bars").innerHTML = Object.entries(CAST).map(([id, c]) => {
      const v = Math.round(clamp(sim.rel[id], 0, 100));
      const cls = v >= 65 ? "good" : v < 40 ? "bad" : "warn";
      return `
        <div class="cast-row">
          <span class="cast-name">${esc(c.short)}</span>
          <div class="bar-track"><div class="bar-fill ${cls}" style="width:${v}%"></div></div>
          <span class="cast-val">${v}</span>
        </div>
      `;
    }).join("");

    el("best-score-text").textContent = store.bestScore !== null ? `최고 기록: ${Math.round(store.bestScore)}점` : "최고 기록: -";
  }

  function renderEvent() {
    if (sim.finished && sim.ending) {
      el("vn-active-view").hidden = true;
      el("vn-ending-view").hidden = false;
      el("ending-tier").textContent = sim.ending.tier;
      el("ending-title").textContent = sim.ending.title;
      el("ending-desc").textContent = sim.ending.desc;
      el("ending-stats").innerHTML = [
        { k: "최종 점수", v: `${Math.round(sim.score)}점` },
        { k: "CPI 물가", v: `${sim.cpi.toFixed(2)}%` },
        { k: "원/달러", v: `${Math.round(sim.fx).toLocaleString("ko-KR")}원` },
        { k: "가계부채", v: `${sim.hhDebt.toFixed(1)}%` },
        { k: "국가채무", v: `${sim.govDebt.toFixed(1)}%` },
        { k: "신뢰도", v: `${Math.round(sim.cred)}` }
      ].map((x) => `<div class="ending-stat"><span>${esc(x.k)}</span><strong>${esc(x.v)}</strong></div>`).join("");
      return;
    }

    el("vn-active-view").hidden = false;
    el("vn-ending-view").hidden = true;

    const ev = sim.deck[sim.quarter - 1] || EVENTS[0];
    const sp = CAST[ev.speaker] || CAST.bokHawk;
    const yr = 2026 + Math.floor((sim.quarter - 1) / 4);
    const q = ((sim.quarter - 1) % 4) + 1;

    el("event-tag").textContent = ev.tag;
    el("event-quarter-label").textContent = `${yr} Q${q} · 임기 ${sim.quarter}분기`;
    el("vn-portrait").innerHTML = portraitSvg(ev.speaker);
    el("vn-speaker-name").textContent = sp.name;
    el("vn-speaker-role").textContent = sp.role;
    el("vn-headline").textContent = ev.headline;
    el("vn-dialogue").textContent = ev.dialogue;

    el("vn-choices").innerHTML = ev.choices.map((ch, idx) => `
      <button type="button" class="choice-btn" data-choice-idx="${idx}">
        <span class="choice-title">${esc(ch.label)}</span>
        <span class="choice-meta">${esc(ch.hint)}</span>
      </button>
    `).join("");

    const fb = el("vn-feedback");
    if (sim.lastFeedback) {
      fb.hidden = false;
      fb.innerHTML = sim.lastFeedback;
    } else {
      fb.hidden = true;
    }
  }

  function stepQuarter(choiceIdx) {
    if (sim.finished) return;
    const ev = sim.deck[sim.quarter - 1] || EVENTS[0];
    const choice = ev.choices[choiceIdx];
    if (!choice) return;

    const rules = currentRulesFromSim();
    const ruleAvg = rules.reduce((a, r) => a + r.rate, 0) / rules.length;
    const rateGap = sim.rate - ruleAvg; // positive = tighter than rule

    // 1. Monetary Policy + Tone + FX Stance impacts
    const toneBias = sim.tone === "hawk" ? 0.35 : sim.tone === "dove" ? -0.35 : 0;
    const effTight = rateGap + toneBias;

    let dCpi = -0.18 * effTight + 0.08 * (sim.cpiE - 2.0) * -0.4;
    let dCpiE = -0.16 * effTight - 0.12 * (sim.cpiE - sim.cpi);
    let dGdp = -0.16 * effTight;
    let dUnemp = 0.08 * effTight;
    let dFx = -22 * effTight;
    let dHh = -0.45 * effTight;
    let dHhG = -0.35 * effTight;
    let dPf = 1.6 * Math.max(0, sim.rate - 3.5) - 0.6 * Math.max(0, 3.0 - sim.rate);
    let dCred = Math.abs(effTight) <= 0.6 ? 2.5 : -1.5;

    if (sim.fxStance === "verbal") dFx -= 10;
    if (sim.fxStance === "smooth") {
      dFx -= 22;
      dCred += 1.0;
    }

    // 2. Fiscal Policy impacts (MOEF)
    if (sim.fiscal === "tight") {
      sim.fiscalBal = clamp(sim.fiscalBal + 0.35, -6.0, 2.5);
      dGdp -= 0.18;
      dCpi -= 0.08;
      sim.ktbYield = clamp(sim.ktbYield - 0.08, 1.5, 7.5);
      dCred += 1.5;
    } else if (sim.fiscal === "expand") {
      sim.fiscalBal = clamp(sim.fiscalBal - 0.65, -6.5, 2.5);
      dGdp += 0.3;
      dCpi += 0.16;
      dFx += 8;
      sim.ktbYield = clamp(sim.ktbYield + 0.16, 1.5, 7.5);
      dCred -= 1.2;
    } else {
      sim.fiscalBal = clamp(sim.fiscalBal + (sim.gdp - 2.0) * 0.15, -6.0, 2.5);
    }

    // 3. Financial Stability impacts (FSC)
    if (sim.dsr === 3) {
      dHh -= 0.9;
      dHhG -= 0.7;
      dPf -= 2.2;
      dGdp -= 0.1;
      sim.rel.fsc += 2;
      sim.rel.household -= 2;
    } else if (sim.dsr === 1) {
      dHh += 1.0;
      dHhG += 0.8;
      dPf += 1.8;
      dGdp += 0.12;
      sim.rel.fsc -= 2;
      sim.rel.household += 2;
    }

    if (sim.pfStance === "tight") {
      dPf -= 3.5;
      dCred += 1.2;
    } else if (sim.pfStance === "ease") {
      dPf += 3.0;
      dCred -= 1.2;
    }

    // 4. Choice effect
    const ef = choice.effect || {};
    dCpi += ef.dcpi || 0;
    dCpiE += ef.dcpiE || 0;
    dGdp += ef.dgdp || 0;
    dUnemp += ef.dunemp || 0;
    dFx += ef.dfx || 0;
    dHh += ef.dhh || 0;
    dHhG += ef.dhhg || 0;
    dPf += ef.dpf || 0;
    dCred += ef.cred || 0;
    sim.govDebt = clamp(sim.govDebt + (ef.ddebt || 0), 35, 95);
    sim.fiscalBal = clamp(sim.fiscalBal + (ef.dfbal || 0), -7.0, 3.0);
    sim.ktbYield = clamp(sim.ktbYield + (ef.dyield || 0) + (sim.rate - sim.ktbYield) * 0.25, 1.5, 7.8);

    if (ef.rel) {
      Object.entries(ef.rel).forEach(([k, v]) => {
        if (k in sim.rel) sim.rel[k] = clamp(sim.rel[k] + v, 0, 100);
      });
    }

    // Mean reversion + Domar debt update
    sim.cpi = clamp(round2(sim.cpi + dCpi), 0.2, 8.0);
    sim.cpiE = clamp(round2(sim.cpiE + dCpiE), 0.5, 7.5);
    sim.gdp = clamp(round2(sim.gdp + dGdp + (sim.gPot - sim.gdp) * 0.08), -1.5, 5.0);
    sim.unemp = clamp(round2(sim.unemp + dUnemp), 2.0, 7.5);
    sim.fx = clamp(round1(sim.fx + dFx), 1120, 1650);
    sim.hhDebt = clamp(round1(sim.hhDebt + dHh), 75, 120);
    sim.hhGrowth = clamp(round1(sim.hhGrowth + dHhG), -2.0, 12.0);
    sim.pfRisk = clamp(round1(sim.pfRisk + dPf), 10, 100);
    sim.cred = clamp(round1(sim.cred + dCred), 5, 100);

    // Quarterly Domar equation (scaled by 0.25 per quarter)
    const gNom = nominalGrowthFromSim();
    const rgQuarter = (sim.ktbYield - gNom) / 100 / 4;
    const pbQuarter = -sim.fiscalBal / 4; // negative fiscalBal adds debt
    sim.govDebt = clamp(round2(sim.govDebt + rgQuarter * sim.govDebt + pbQuarter), 35, 95);

    // Scoring
    const qScore =
      Math.max(0, 12 - Math.abs(sim.cpi - 2.0) * 6) +
      Math.max(0, 10 - Math.abs(sim.fx - 1340) / 18) +
      Math.max(0, 10 - Math.max(0, sim.pfRisk - 45) * 0.25) +
      Math.max(0, 10 - Math.max(0, sim.hhDebt - 94) * 1.1) +
      sim.cred * 0.12;
    sim.score += qScore;

    const noteTxt = el("fiscal-note").value.trim();
    const fiscalLabel = sim.fiscal === "tight" ? "긴축" : sim.fiscal === "expand" ? "확장/추경" : "중립";
    const fxLabel = sim.fxStance === "verbal" ? "구두개입" : sim.fxStance === "smooth" ? "시장안정" : "무개입";
    const pfLabel = sim.pfStance === "tight" ? "강화" : sim.pfStance === "ease" ? "완화" : "관리";
    const toneLabel = sim.tone === "hawk" ? "매파" : sim.tone === "dove" ? "비둘기" : "중립";

    sim.logs.unshift({
      q: `${sim.quarter}Q`,
      bok: `${sim.rate.toFixed(2)}% / ${toneLabel} / ${fxLabel}`,
      mf: `${fiscalLabel} · DSR ${sim.dsr}단 · PF ${pfLabel}${noteTxt ? ` (${noteTxt})` : ""}`,
      choice: `${CAST[ev.speaker].short}: ${choice.label.slice(0, 20)}`,
      cpi: `${sim.cpi.toFixed(2)}%`,
      fx: `${Math.round(sim.fx)}`,
      debt: `${sim.govDebt.toFixed(1)}%`,
      cred: `${Math.round(sim.cred)}`
    });

    sim.history.push({
      q: sim.quarter,
      rate: sim.rate,
      cpi: sim.cpi,
      fx: sim.fx,
      debt: sim.govDebt,
      cred: sim.cred
    });

    sim.lastFeedback = `<strong>${esc(ev.tag)} 결과:</strong> ${esc(choice.reply)}`;
    sim.fiscalNote = "";

    // Check ending
    const earlyFail = sim.pfRisk >= 90 || sim.hhDebt >= 110 || sim.cred <= 12;
    if (sim.quarter >= MAX_QUARTERS || earlyFail) {
      sim.finished = true;
      sim.ending = ENDINGS.find((e) => e.check(sim)) || ENDINGS[ENDINGS.length - 1];
      store.runs += 1;
      store.unlocked[sim.ending.id] = (store.unlocked[sim.ending.id] || 0) + 1;
      if (store.bestScore === null || sim.score > store.bestScore) {
        store.bestScore = Math.round(sim.score);
      }
      saveStore(store);
    } else {
      sim.quarter += 1;
    }

    renderAll();
  }

  function renderLog() {
    el("log-count").textContent = `${sim.logs.length}건`;
    if (!sim.logs.length) {
      el("log-tbody").innerHTML = `<tr><td colspan="8" class="muted">아직 진행된 분기가 없습니다. 오른쪽 브리핑 카드에서 선택지를 골라 시작하세요.</td></tr>`;
      return;
    }
    el("log-tbody").innerHTML = sim.logs.map((r) => `
      <tr>
        <td>${esc(r.q)}</td>
        <td>${esc(r.bok)}</td>
        <td class="wrap">${esc(r.mf)}</td>
        <td class="wrap">${esc(r.choice)}</td>
        <td class="num">${esc(r.cpi)}</td>
        <td class="num">${esc(r.fx)}</td>
        <td class="num">${esc(r.debt)}</td>
        <td class="num">${esc(r.cred)}</td>
      </tr>
    `).join("");
  }

  function renderMacroChart() {
    const W = 560, H = 205, P = { l: 34, r: 14, t: 14, b: 26 };
    const pw = W - P.l - P.r, ph = H - P.t - P.b;
    const pts = sim.history;
    const maxQ = Math.max(MAX_QUARTERS, pts.length);
    const xOf = (q) => P.l + (q / maxQ) * pw;
    const yOf = (v) => P.t + ph - (clamp(v, 0, 10) / 10) * ph;

    const poly = (fn, color) => {
      if (pts.length < 2) {
        const p = pts[0];
        return `<circle cx="${xOf(p.q).toFixed(1)}" cy="${yOf(fn(p)).toFixed(1)}" r="3.5" fill="${color}"/>`;
      }
      const d = pts.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(p.q).toFixed(1)},${yOf(fn(p)).toFixed(1)}`).join(" ");
      return `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/>`;
    };

    const gridY = [0, 2, 4, 6, 8, 10].map((v) => `
      <line x1="${P.l}" y1="${yOf(v).toFixed(1)}" x2="${W - P.r}" y2="${yOf(v).toFixed(1)}" stroke="var(--border)" stroke-width="1"/>
      <text x="${P.l - 6}" y="${(yOf(v) + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--text-soft)">${v}</text>
    `).join("");

    const gridX = [0, 4, 8, 12, 16].map((q) => `
      <text x="${xOf(q).toFixed(1)}" y="${H - 7}" text-anchor="middle" font-size="10" fill="var(--text-soft)">${q}Q</text>
    `).join("");

    const targetY = yOf(2.0).toFixed(1);

    el("macro-chart").innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="거시 지표 추이 차트">
        ${gridY}
        ${gridX}
        <line x1="${P.l}" y1="${targetY}" x2="${W - P.r}" y2="${targetY}" stroke="#dc2626" stroke-width="1.1" stroke-dasharray="4 3" opacity="0.7"/>
        ${poly((p) => p.rate, "#1d4ed8")}
        ${poly((p) => p.cpi, "#dc2626")}
        ${poly((p) => (p.fx - 1000) / 100, "#d97706")}
        ${poly((p) => p.debt / 10, "#7c3aed")}
        ${poly((p) => p.cred / 10, "#16a34a")}
      </svg>
    `;
  }

  // Tab 2: Korean Policy Rules
  function renderRulesTab() {
    const inp = {
      pi: Number(el("r-pi").value),
      yGap: Number(el("r-gap").value),
      fxGap: Number(el("r-fx").value),
      hdGrowth: Number(el("r-hd").value),
      rStar: Number(el("r-rstar").value),
      prevRate: Number(el("r-prev").value),
      rho: Number(el("r-rho").value)
    };
    el("rv-pi").textContent = `${inp.pi.toFixed(2)}%`;
    el("rv-gap").textContent = `${inp.yGap >= 0 ? "+" : ""}${inp.yGap.toFixed(2)}%p`;
    el("rv-fx").textContent = `${inp.fxGap >= 0 ? "+" : ""}${inp.fxGap.toFixed(1)}%`;
    el("rv-hd").textContent = `${inp.hdGrowth.toFixed(1)}%`;
    el("rv-rstar").textContent = `${inp.rStar.toFixed(2)}%`;
    el("rv-prev").textContent = `${inp.prevRate.toFixed(2)}%`;
    el("rv-rho").textContent = inp.rho.toFixed(2);

    const rules = computeRules(inp);
    const W = 680, H = 220, P = { l: 42, r: 20, t: 22, b: 36 };
    const pw = W - P.l - P.r, ph = H - P.t - P.b;
    const maxV = 8.0;
    const yOf = (v) => P.t + ph - (clamp(v, 0, maxV) / maxV) * ph;

    const bars = rules.map((r, i) => {
      const slot = pw / rules.length;
      const bw = Math.min(82, slot * 0.56);
      const x = P.l + slot * i + (slot - bw) / 2;
      const y = yOf(r.rate);
      const bh = P.t + ph - y;
      const colors = ["#1d4ed8", "#d97706", "#0f766e", "#7c3aed"];
      return `
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="6" fill="${colors[i]}" opacity="0.88"/>
        <text x="${(x + bw / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--text)">${r.rate.toFixed(2)}%</text>
        <text x="${(x + bw / 2).toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="11" fill="var(--text-muted)">${esc(r.short)}</text>
      `;
    }).join("");

    const curY = yOf(sim.rate).toFixed(1);
    el("rules-chart").innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="한국형 정책 준칙 비교 막대 차트">
        ${[0, 2, 4, 6, 8].map((v) => `
          <line x1="${P.l}" y1="${yOf(v).toFixed(1)}" x2="${W - P.r}" y2="${yOf(v).toFixed(1)}" stroke="var(--border)" stroke-width="1"/>
          <text x="${P.l - 6}" y="${(yOf(v) + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--text-soft)">${v}%</text>
        `).join("")}
        ${bars}
        <line x1="${P.l}" y1="${curY}" x2="${W - P.r}" y2="${curY}" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="5 3"/>
        <text x="${W - P.r}" y="${(Number(curY) - 5).toFixed(1)}" text-anchor="end" font-size="10.5" font-weight="700" fill="#dc2626">현재 결정 ${sim.rate.toFixed(2)}%</text>
      </svg>
    `;

    el("rules-tbody").innerHTML = rules.map((r) => {
      const gap = sim.rate - r.rate;
      return `
        <tr>
          <td><strong>${esc(r.name)}</strong></td>
          <td class="mono">${esc(r.formula)}</td>
          <td class="num"><strong>${r.rate.toFixed(2)}%</strong></td>
          <td class="num" style="color:${Math.abs(gap) <= 0.35 ? "var(--good)" : "var(--warn)"}">${gap >= 0 ? "+" : ""}${gap.toFixed(2)}%p</td>
          <td class="wrap">${esc(r.note)}</td>
        </tr>
      `;
    }).join("");
  }

  function syncRulesFromSim() {
    el("r-pi").value = String(clamp(sim.cpi, -0.5, 7.5));
    el("r-gap").value = String(clamp(round1(sim.gdp - sim.gPot), -3.0, 3.0));
    el("r-fx").value = String(clamp(round1(((sim.fx - sim.fxBase) / sim.fxBase) * 100), -10, 20));
    el("r-hd").value = String(clamp(sim.hhGrowth, -2.0, 12.0));
    el("r-rstar").value = String(clamp(sim.rStar, -0.5, 2.5));
    el("r-prev").value = String(clamp(sim.rate, 0.5, 7.5));
    renderRulesTab();
  }

  // Tab 3: Domar Fiscal Dynamics
  function renderDomarTab() {
    const d0 = Number(el("f-d0").value);
    const r = Number(el("f-r").value);
    const g = Number(el("f-g").value);
    const pb = Number(el("f-pb").value);

    el("fv-d0").textContent = `${d0.toFixed(1)}%`;
    el("fv-r").textContent = `${r.toFixed(2)}%`;
    el("fv-g").textContent = `${g.toFixed(2)}%`;
    el("fv-pb").textContent = `${pb >= 0 ? "+" : ""}${pb.toFixed(1)}%`;

    const rg = r - g;
    const pbStar = ((r - g) / (100 + g)) * d0;
    const series = [d0];
    let cur = d0;
    for (let t = 1; t <= 5; t += 1) {
      cur = cur + ((r - g) / (100 + g)) * cur - pb;
      series.push(round2(cur));
    }
    const endD = series[series.length - 1];

    el("domar-summary").innerHTML = `
      <div class="domar-chip"><span>r − g 격차</span><strong style="color:${rg > 0 ? "var(--bad)" : "var(--good)"}">${rg >= 0 ? "+" : ""}${rg.toFixed(2)}%p</strong></div>
      <div class="domar-chip"><span>안정화 pb*</span><strong>${pbStar >= 0 ? "+" : ""}${pbStar.toFixed(2)}% GDP</strong></div>
      <div class="domar-chip"><span>5년 후 채무비율</span><strong style="color:${endD > d0 ? "var(--warn)" : "var(--good)"}">${endD.toFixed(1)}%</strong></div>
    `;

    const W = 520, H = 190, P = { l: 42, r: 16, t: 18, b: 28 };
    const pw = W - P.l - P.r, ph = H - P.t - P.b;
    const minV = Math.floor((Math.min(...series) - 3) / 5) * 5;
    const maxV = Math.ceil((Math.max(...series) + 3) / 5) * 5;
    const span = Math.max(5, maxV - minV);
    const xOf = (i) => P.l + (i / 5) * pw;
    const yOf = (v) => P.t + ph - ((v - minV) / span) * ph;

    const dPath = series.map((v, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(" ");
    const dots = series.map((v, i) => `
      <circle cx="${xOf(i).toFixed(1)}" cy="${yOf(v).toFixed(1)}" r="3.8" fill="var(--accent)"/>
      <text x="${xOf(i).toFixed(1)}" y="${(yOf(v) - 8).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--text)">${v.toFixed(1)}%</text>
      <text x="${xOf(i).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10" fill="var(--text-soft)">${i === 0 ? "현재" : `+${i}년`}</text>
    `).join("");

    el("domar-chart").innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Domar 5년 국가채무 투영 차트">
        <line x1="${P.l}" y1="${yOf(minV)}" x2="${W - P.r}" y2="${yOf(minV)}" stroke="var(--border)"/>
        <line x1="${P.l}" y1="${yOf(maxV)}" x2="${W - P.r}" y2="${yOf(maxV)}" stroke="var(--border)"/>
        <path d="${dPath}" fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linejoin="round"/>
        ${dots}
      </svg>
    `;
  }

  function syncFiscalFromSim() {
    el("f-d0").value = String(clamp(sim.govDebt, 30, 120));
    el("f-r").value = String(clamp(sim.ktbYield, 1.0, 7.5));
    el("f-g").value = String(clamp(nominalGrowthFromSim(), -1.0, 8.0));
    el("f-pb").value = String(clamp(sim.fiscalBal, -6.0, 4.0));
    renderDomarTab();
  }

  // OpenFiscal BYOK Logic
  const PYTHON_SNIPPET = `import os
import json
import urllib.request
import urllib.parse

# API 키는 절대 코드에 넣지 말고 환경변수로 설정하세요:
# export OPENFISCAL_API_KEY="YOUR_KEY_HERE"
api_key = os.environ.get("OPENFISCAL_API_KEY")
if not api_key:
    raise RuntimeError("환경변수 OPENFISCAL_API_KEY를 먼저 설정하세요.")

service_code = "QWGZK476252002533"  # 예시: 통합/관리재정수지 등 열린재정 서비스 코드
params = urllib.parse.urlencode({
    "Key": api_key,
    "Type": "json",
    "pIndex": 1,
    "pSize": 10,
    "FSCL_YY": "2024",
})
url = f"https://openapi.openfiscaldata.go.kr/{service_code}?{params}"

with urllib.request.urlopen(url, timeout=15) as resp:
    data = json.loads(resp.read().decode("utf-8"))

print(json.dumps(data, ensure_ascii=False, indent=2)[:2000])`;


  async function loadStaticSnapshot() {
    const badge = el("snapshot-badge");
    const meta = el("snapshot-meta");
    const liveBox = el("snapshot-live-rows");
    if (!badge || !meta) return;
    try {
      const res = await fetch("./data/fiscal-latest.json", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const dt = data.updatedAt ? String(data.updatedAt).slice(0, 10) : "-";
      if (data.mode === "live") {
        badge.textContent = `실시간 스냅샷 (${dt})`;
        badge.className = "badge good";
        meta.textContent = `출처: ${data.source || "openapi.openfiscaldata.go.kr"} · ${data.note || "정적 스냅샷 반영"}`;
      } else {
        badge.textContent = `기준선 스냅샷 (${dt})`;
        badge.className = "badge warn";
        meta.textContent = data.note || "내장 기준선 데이터로 동작 중입니다.";
      }

      if (Array.isArray(data.baseline) && data.baseline.length) {
        el("baseline-tbody").innerHTML = data.baseline.map((row) => `
          <tr>
            <td>${esc(row.metric)}</td>
            <td class="num"><strong>${esc(row.value)}</strong></td>
            <td class="wrap">${esc(row.note)}</td>
          </tr>
        `).join("");
      }

      if (liveBox && Array.isArray(data.endpoints)) {
        const okEps = data.endpoints.filter((ep) => ep && ep.status === "ok" && Array.isArray(ep.sampleRows) && ep.sampleRows.length > 0);
        if (okEps.length > 0) {
          liveBox.hidden = false;
          liveBox.innerHTML = okEps.map((ep) => {
            const keys = Object.keys(ep.sampleRows[0]).slice(0, 4);
            const thead = keys.map((k) => `<th>${esc(k)}</th>`).join("");
            const tbody = ep.sampleRows.slice(0, 5).map((row) =>
              `<tr>${keys.map((k) => `<td class="wrap">${esc(row[k] ?? "")}</td>`).join("")}</tr>`
            ).join("");
            return `
              <p class="muted" style="margin:8px 0 4px;"><strong>${esc(ep.label)}</strong> (${esc(ep.id)}, ${ep.rowCount}건 중 상위 5건)</p>
              <div class="table-wrap" style="margin-bottom:8px;">
                <table><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table>
              </div>
            `;
          }).join("");
        } else {
          liveBox.hidden = true;
          liveBox.innerHTML = "";
        }
      }
    } catch {
      badge.textContent = "오프라인 기준선";
      badge.className = "badge warn";
      meta.textContent = "정적 스냅샷(./data/fiscal-latest.json)을 불러오지 못해 내장 기준선 데이터로 동작합니다.";
    }
  }

  function initOpenFiscalPanel() {
    el("baseline-tbody").innerHTML = BASELINE_FISCAL.map((row) => `
      <tr>
        <td>${esc(row.metric)}</td>
        <td class="num"><strong>${esc(row.value)}</strong></td>
        <td class="wrap">${esc(row.note)}</td>
      </tr>
    `).join("");

    el("python-snippet").textContent = PYTHON_SNIPPET;

    const saved = loadSessionKey();
    if (saved) {
      runtimeApiKey = saved;
      el("openfiscal-key").value = saved;
      el("chk-session-store").checked = true;
      el("api-status-badge").textContent = "키 입력됨 (sessionStorage)";
      el("api-status-badge").className = "badge";
    }
  }

  async function fetchOpenFiscal() {
    const keyInput = el("openfiscal-key").value.trim();
    runtimeApiKey = keyInput;
    if (el("chk-session-store").checked && keyInput) {
      saveSessionKey(keyInput);
    }

    const badge = el("api-status-badge");
    const out = el("api-result");

    if (!keyInput) {
      badge.textContent = "오프라인 기준선";
      badge.className = "badge warn";
      out.innerHTML = `<strong>API 키가 입력되지 않았습니다.</strong><p class="muted mb-0 mt-8">내장 기준선 데이터로 계속 시뮬레이션할 수 있습니다. 실시간 조회를 원하면 본인의 열린재정 인증키를 입력하세요.</p>`;
      return;
    }

    const service = el("openfiscal-service").value;
    const url = `https://openapi.openfiscaldata.go.kr/${encodeURIComponent(service)}?Key=${encodeURIComponent(keyInput)}&Type=json&pIndex=1&pSize=5`;

    badge.textContent = "조회 중…";
    badge.className = "badge";
    out.innerHTML = `<p class="muted mb-0">열린재정 Open API 응답을 확인하고 있습니다 (키 내용은 로그·화면에 노출되지 않습니다)…</p>`;

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      const res = await fetch(safeUrl(url), { method: "GET", signal: controller.signal, mode: "cors", credentials: "omit" });
      clearTimeout(timer);

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = await res.json();
      const preview = JSON.stringify(json, null, 2).slice(0, 700);
      badge.textContent = "실시간 응답 수신";
      badge.className = "badge good";
      out.innerHTML = `
        <strong>열린재정 Open API 연결 성공</strong>
        <p class="muted mt-8 mb-0">응답 일부 미리보기 (개인 키 미포함):</p>
        <pre class="code-box mt-8">${esc(preview)}</pre>
      `;
    } catch (err) {
      badge.textContent = "CORS/네트워크 차단 → 기준선 대체";
      badge.className = "badge warn";
      out.innerHTML = `
        <strong>브라우저 직접 호출이 차단되었습니다 (${esc(err && err.name === "AbortError" ? "시간 초과" : err.message || "CORS/네트워크 오류")}).</strong>
        <p class="muted mt-8 mb-0">
          열린재정 서버가 브라우저 CORS 요청을 허용하지 않거나 네트워크가 제한된 환경입니다.
          시뮬레이터는 <strong>내장 기준선 데이터</strong>로 계속 정상 동작하며, 아래 로컬 Python 스니펫(<code>OPENFISCAL_API_KEY</code> 환경변수 사용)으로 실시간 데이터를 받을 수 있습니다.
        </p>
      `;
    }
  }

  function clearOpenFiscalKey() {
    runtimeApiKey = "";
    el("openfiscal-key").value = "";
    el("chk-session-store").checked = false;
    saveSessionKey("");
    el("api-status-badge").textContent = "오프라인 기준선";
    el("api-status-badge").className = "badge warn";
    el("api-result").innerHTML = `<strong>인증키가 메모리와 sessionStorage에서 즉시 삭제되었습니다.</strong><p class="muted mb-0 mt-8">현재 내장 기준선 데이터 모드로 동작 중입니다.</p>`;
    showToast("API 키를 지웠습니다.");
  }

  // Archive Modal
  function openArchive() {
    const unlockedCount = Object.keys(store.unlocked).length;
    el("archive-summary").textContent = `누적 완주 ${store.runs}회 · 해금 엔딩 ${unlockedCount} / ${ENDINGS.length}종 · 최고 점수 ${store.bestScore ?? "-"}`;
    el("archive-grid").innerHTML = ENDINGS.map((e) => {
      const n = store.unlocked[e.id] || 0;
      return `
        <div class="archive-item ${n > 0 ? "unlocked" : ""}">
          <h3>${n > 0 ? esc(e.title) : "??? (미해금)"} ${n > 0 ? `<span class="badge good">${n}회</span>` : ""}</h3>
          <p>${n > 0 ? esc(e.desc) : "조건을 달성하면 엔딩이 해금됩니다."}</p>
        </div>
      `;
    }).join("");
    el("archive-modal").hidden = false;
  }

  function renderAll() {
    renderKPIs();
    renderControls();
    renderEvent();
    renderLog();
    renderMacroChart();
    renderRulesTab();
    renderDomarTab();
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    el("theme-btn").textContent = theme === "dark" ? "라이트" : "다크";
    try {
      window.localStorage.setItem("kr-policy-sim-theme", theme);
    } catch {}
  }

  function initTheme() {
    let saved = null;
    try {
      saved = window.localStorage.getItem("kr-policy-sim-theme");
    } catch {}
    if (saved === "dark" || saved === "light") applyTheme(saved);
    else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) applyTheme("dark");
    else applyTheme("light");
  }

  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.tab;
        document.querySelectorAll(".tab-btn").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("active", active);
          b.setAttribute("aria-selected", String(active));
        });
        document.querySelectorAll(".panel").forEach((p) => {
          p.hidden = p.id !== `panel-${target}`;
        });
      });
    });

    // Theme
    el("theme-btn").addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      applyTheme(cur === "dark" ? "light" : "dark");
    });

    // Presets & Reset
    document.querySelectorAll("#preset-buttons .chip-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        sim = newState(btn.dataset.preset);
        syncRulesFromSim();
        syncFiscalFromSim();
        renderAll();
      });
    });

    el("btn-reset").addEventListener("click", () => {
      sim = newState(sim.preset);
      renderAll();
      showToast("새 임기를 시작했습니다.");
    });

    el("btn-replay").addEventListener("click", () => {
      sim = newState(sim.preset);
      renderAll();
    });

    // Rate controls
    el("in-rate").addEventListener("input", (e) => {
      sim.rate = clamp(roundQ(Number(e.target.value)), 0.5, 7.5);
      renderControls();
      renderRulesTab();
    });

    document.querySelectorAll("[data-rate-delta]").forEach((btn) => {
      btn.addEventListener("click", () => {
        sim.rate = clamp(roundQ(sim.rate + Number(btn.dataset.rateDelta)), 0.5, 7.5);
        renderControls();
        renderRulesTab();
      });
    });

    el("btn-snap-taylor").addEventListener("click", () => {
      const t = currentRulesFromSim()[0];
      sim.rate = clamp(roundQ(t.rate), 0.5, 7.5);
      renderControls();
      renderRulesTab();
      showToast(`한국형 테일러 룰(${sim.rate.toFixed(2)}%)에 맞췄습니다.`);
    });

    // Stance toggles
    document.querySelectorAll("#tone-group .seg-btn").forEach((b) => {
      b.addEventListener("click", () => { sim.tone = b.dataset.tone; renderControls(); });
    });
    document.querySelectorAll("#fx-group .seg-btn").forEach((b) => {
      b.addEventListener("click", () => { sim.fxStance = b.dataset.fx; renderControls(); });
    });
    document.querySelectorAll("#fiscal-group .seg-btn").forEach((b) => {
      b.addEventListener("click", () => { sim.fiscal = b.dataset.fiscal; renderControls(); });
    });
    document.querySelectorAll("#dsr-group .seg-btn").forEach((b) => {
      b.addEventListener("click", () => { sim.dsr = Number(b.dataset.dsr); renderControls(); });
    });
    document.querySelectorAll("#pf-group .seg-btn").forEach((b) => {
      b.addEventListener("click", () => { sim.pfStance = b.dataset.pf; renderControls(); });
    });
    el("fiscal-note").addEventListener("input", (e) => { sim.fiscalNote = e.target.value; });

    // Choices delegation
    el("vn-choices").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-choice-idx]");
      if (!btn) return;
      stepQuarter(Number(btn.dataset.choiceIdx));
    });

    // Archive modal
    el("btn-archive").addEventListener("click", openArchive);
    el("btn-ending-archive").addEventListener("click", openArchive);
    el("btn-close-archive").addEventListener("click", () => { el("archive-modal").hidden = true; });
    el("archive-modal").addEventListener("click", (e) => {
      if (e.target === el("archive-modal")) el("archive-modal").hidden = true;
    });
    el("btn-clear-archive").addEventListener("click", () => {
      store = { bestScore: null, unlocked: {}, runs: 0 };
      saveStore(store);
      openArchive();
      renderControls();
      showToast("엔딩 기록을 초기화했습니다.");
    });

    // Rules sliders
    ["r-pi", "r-gap", "r-fx", "r-hd", "r-rstar", "r-prev", "r-rho"].forEach((id) => {
      el(id).addEventListener("input", renderRulesTab);
    });
    el("btn-sync-rules").addEventListener("click", () => {
      syncRulesFromSim();
      showToast("현재 시뮬레이션 상태를 반영했습니다.");
    });

    // Domar sliders
    ["f-d0", "f-r", "f-g", "f-pb"].forEach((id) => {
      el(id).addEventListener("input", renderDomarTab);
    });
    el("btn-sync-fiscal").addEventListener("click", () => {
      syncFiscalFromSim();
      showToast("현재 시뮬레이션 재정 지표를 반영했습니다.");
    });

    // OpenFiscal BYOK
    el("openfiscal-key").addEventListener("input", (e) => {
      runtimeApiKey = e.target.value.trim();
      if (el("chk-session-store").checked) saveSessionKey(runtimeApiKey);
    });
    el("chk-session-store").addEventListener("change", (e) => {
      if (e.target.checked) saveSessionKey(runtimeApiKey || el("openfiscal-key").value.trim());
      else saveSessionKey("");
    });
    el("btn-fetch-openfiscal").addEventListener("click", fetchOpenFiscal);
    el("btn-clear-key").addEventListener("click", clearOpenFiscalKey);
    el("btn-copy-python").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(PYTHON_SNIPPET);
        showToast("Python 스니펫을 복사했습니다.");
      } catch {
        showToast("복사에 실패했습니다. 직접 선택해 복사하세요.");
      }
    });
  }

  function init() {
    initTheme();
    sim = newState("base");
    initOpenFiscalPanel();
    loadStaticSnapshot();
    bindEvents();
    syncRulesFromSim();
    syncFiscalFromSim();
    renderAll();
  }

  init();
})();
