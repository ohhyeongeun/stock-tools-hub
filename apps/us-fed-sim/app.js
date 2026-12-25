(() => {
  "use strict";

  const STORAGE_KEY = "us_fed_sim_v1";
  const MAX_QUARTERS = 16;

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
      // Ignore storage quota or sandbox errors
    }
  }

  const PRESETS = {
    base: { label: "기본 국면", ffr: 4.5, bs: "QT", tone: "neutral", pi: 2.8, piE: 2.6, u: 4.1, prevU: 4.0, g: 2.2, gPot: 2.1, rStar: 0.75, y10: 4.35, stress: 42, cred: 68, mkt: 62 },
    oil: { label: "오일 쇼크", ffr: 3.5, bs: "Hold", tone: "hawk", pi: 4.9, piE: 4.2, u: 4.3, prevU: 4.1, g: 1.2, gPot: 1.9, rStar: 0.75, y10: 4.85, stress: 55, cred: 58, mkt: 46 },
    ai: { label: "AI 생산성 붐", ffr: 4.75, bs: "QT", tone: "neutral", pi: 2.6, piE: 2.5, u: 3.6, prevU: 3.7, g: 3.6, gPot: 2.8, rStar: 1.25, y10: 4.45, stress: 38, cred: 74, mkt: 78 },
    fiscal: { label: "재정 확대", ffr: 4.25, bs: "QT", tone: "hawk", pi: 3.4, piE: 3.1, u: 3.9, prevU: 4.0, g: 2.9, gPot: 2.2, rStar: 1.0, y10: 5.15, stress: 68, cred: 60, mkt: 65 }
  };

  const CAST = {
    hawk: { name: "매파 이사 · 빅토리아", short: "매파 이사", role: "물가 안정 파수꾼", color: "#dc2626", bg: "#fee2e2", accent: "#991b1b" },
    dove: { name: "비둘기파 이사 · 샘", short: "비둘기파", role: "고용·서민경제 대변인", color: "#2563eb", bg: "#dbeafe", accent: "#1e40af" },
    treasury: { name: "재무부 장관 · 아서", short: "재무부", role: "국채 발행·재정 지속성", color: "#d97706", bg: "#fef3c7", accent: "#92400e" },
    wallst: { name: "월가 전략가 · 클로이", short: "월가", role: "유동성·증시 밸류에이션", color: "#7c3aed", bg: "#ede9fe", accent: "#5b21b6" },
    congress: { name: "의회 위원장 · 레오", short: "의회", role: "청문회·연준 독립성", color: "#0f766e", bg: "#ccfbf1", accent: "#115e59" }
  };

  function portraitSvg(id) {
    const c = CAST[id] || CAST.hawk;
    const shapes = {
      hawk: `<path d="M26 98c4-24 18-32 28-32s24 8 28 32" fill="${c.accent}"/><circle cx="54" cy="44" r="19" fill="#fde6d2"/><path d="M35 40c2-18 36-20 38 0-6-8-14-10-19-10s-13 2-19 10z" fill="#334155"/><rect x="41" y="42" width="10" height="6" rx="2" fill="none" stroke="#1e293b" stroke-width="2"/><rect x="57" y="42" width="10" height="6" rx="2" fill="none" stroke="#1e293b" stroke-width="2"/><line x1="51" y1="45" x2="57" y2="45" stroke="#1e293b" stroke-width="2"/><path d="M47 54c4-2 10-2 14 0" stroke="#7f1d1d" stroke-width="2" fill="none" stroke-linecap="round"/>`,
      dove: `<path d="M24 98c6-25 19-33 30-33s24 8 30 33" fill="${c.accent}"/><circle cx="54" cy="44" r="19" fill="#f9dec9"/><path d="M35 42c1-19 37-20 38 0-4-6-11-9-19-9s-15 3-19 9z" fill="#78350f"/><circle cx="47" cy="45" r="2.2" fill="#1e293b"/><circle cx="61" cy="45" r="2.2" fill="#1e293b"/><path d="M46 53c4 4 12 4 16 0" stroke="#92400e" stroke-width="2" fill="none" stroke-linecap="round"/>`,
      treasury: `<path d="M22 98c6-26 20-34 32-34s26 8 32 34" fill="#334155"/><polygon points="54,64 48,88 54,96 60,88" fill="${c.color}"/><circle cx="54" cy="44" r="19" fill="#f5d5be"/><path d="M34 40c2-16 38-18 40 0-8-8-32-8-40 0z" fill="#94a3b8"/><circle cx="47" cy="45" r="2.1" fill="#1e293b"/><circle cx="61" cy="45" r="2.1" fill="#1e293b"/><line x1="47" y1="54" x2="61" y2="54" stroke="#78350f" stroke-width="2" stroke-linecap="round"/>`,
      wallst: `<path d="M26 98c4-24 18-32 28-32s24 8 28 32" fill="${c.accent}"/><circle cx="54" cy="44" r="19" fill="#fde8d7"/><path d="M34 48c0-20 8-26 20-26s20 6 20 26c-4-12-10-18-20-18s-16 6-20 18z" fill="#1f2937"/><circle cx="47" cy="45" r="2.2" fill="#1e293b"/><circle cx="61" cy="45" r="2.2" fill="#1e293b"/><path d="M47 53c5 3 11 2 14-2" stroke="#6d28d9" stroke-width="2" fill="none" stroke-linecap="round"/>`,
      congress: `<path d="M22 98c6-26 20-34 32-34s26 8 32 34" fill="${c.accent}"/><circle cx="54" cy="44" r="19" fill="#f7d8c2"/><path d="M35 38c3-16 35-16 38 0-6-7-32-7-38 0z" fill="#475569"/><path d="M41 40l9 2M67 40l-9 2" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/><circle cx="47" cy="46" r="2.1" fill="#1e293b"/><circle cx="61" cy="46" r="2.1" fill="#1e293b"/><path d="M47 55h14" stroke="#134e4a" stroke-width="2" stroke-linecap="round"/>`
    };
    return `<svg viewBox="0 0 108 108" xmlns="http://www.w3.org/2000/svg"><rect width="108" height="108" fill="${c.bg}"/><circle cx="54" cy="54" r="44" fill="#ffffff" fill-opacity="0.38"/>${shapes[id] || shapes.hawk}</svg>`;
  }

  const EVENTS = [
    {
      id: "sticky-services",
      speaker: "hawk",
      tag: "물가 지표",
      headline: "서비스 물가가 또 예상치를 0.2%p 웃돌았습니다!",
      dialogue: "의장님, 임대료와 외식비가 꿈쩍도 안 해요. Taylor (1993)와 First-difference 준칙 모두 경계 신호를 켜고 있습니다.",
      choices: [
        { label: "매파적 신호를 분명히 보내고 기대인플레를 누른다", hint: "물가↓ · 신뢰↑ · 성장 소폭↓ · 매파 호감↑", effect: { dpi: -0.22, dpiE: -0.28, dg: -0.15, du: 0.08, cred: 5, rel: { hawk: 10, dove: -5, wallst: -4 } }, reply: "빅토리아: \"좋아요. 역시 원칙을 아시는 의장님이시네요.\"" },
        { label: "지표 의존(Data-dependent) 입장으로 균형을 유지한다", hint: "변동 최소 · 신뢰 소폭↑ · 중립 호감", effect: { dpi: -0.05, dpiE: -0.08, cred: 2, rel: { hawk: 2, dove: 2, wallst: 2 } }, reply: "빅토리아: \"무난하지만, 다음 분기엔 더 단호하셔야 해요.\"" },
        { label: "일시적 변동으로 치부하며 시장 불안을 달랜다", hint: "시장↑ · 물가↑ · 기대인플레↑ · 신뢰↓", effect: { dpi: 0.18, dpiE: 0.3, mkt: 6, cred: -6, rel: { hawk: -12, dove: 6, wallst: 8 } }, reply: "빅토리아: \"'일시적'이라는 단어, 다시 쓰시면 곤란한데요…\"" }
      ]
    },
    {
      id: "payroll-miss",
      speaker: "dove",
      tag: "고용 보고서",
      headline: "비농업 신규 고용이 컨센서스의 절반에도 못 미쳤습니다.",
      dialogue: "의장님, Balanced-approach (shortfalls) 준칙 관점에서도 고용 냉각에 더 가중치를 둬야 할 때예요.",
      choices: [
        { label: "노동시장 냉각을 인정하고 완화 여력을 시사한다", hint: "실업↓ · 성장↑ · 물가 소폭↑ · 비둘기파 호감↑", effect: { dg: 0.25, du: -0.16, dpi: 0.12, mkt: 4, cred: 1, rel: { dove: 12, hawk: -7, wallst: 6 } }, reply: "샘: \"고마워요, 의장님. 이 한마디가 숨통을 틔워주네요.\"" },
        { label: "추세를 더 지켜봐야 한다며 신중론을 유지한다", hint: "신뢰↑ · 고용 변동 소폭", effect: { du: 0.05, cred: 3, rel: { dove: -3, hawk: 5, treasury: 2 } }, reply: "샘: \"알겠어요. 하지만 너무 늦으면 되돌리기 어려워집니다.\"" },
        { label: "완전고용 수준이라며 물가 안정이 최우선임을 강조한다", hint: "물가↓ · 실업↑ · 의회·비둘기파 반발", effect: { dpi: -0.18, du: 0.18, dg: -0.2, cred: 2, rel: { dove: -12, congress: -6, hawk: 8 } }, reply: "샘: \"차가운 숫자 뒤에 있는 사람들도 잊지 말아 주세요…\"" }
      ]
    },
    {
      id: "treasury-auction",
      speaker: "treasury",
      tag: "국채 입찰",
      headline: "30년물 국채 입찰에서 꼬리(Tail)가 길게 달렸습니다!",
      dialogue: "의장님, 이자 비용이 부담스러울 수준입니다. 연준이 너무 세게 죄면 국채 시장 유동성이 말라붙어요.",
      choices: [
        { label: "국채 시장은 재무부 몫이라며 통화정책 독립을 고수한다", hint: "신뢰↑↑ · 재정압박↑ · 재무부 호감↓", effect: { cred: 6, stress: 5, y10: 0.15, rel: { treasury: -10, hawk: 8, congress: -3 } }, reply: "아서: \"원칙론은 알겠습니다만, 이자 청구서는 모두의 몫입니다.\"" },
        { label: "필요시 시장안정 유동성 기구를 가동할 수 있다고 언급한다", hint: "국채금리↓ · 재정압박↓ · 기대인플레 소폭↑", effect: { y10: -0.22, stress: -5, dpiE: 0.12, mkt: 4, cred: -2, rel: { treasury: 10, wallst: 7, hawk: -6 } }, reply: "아서: \"역시 말이 통하시는군요. 숨 돌릴 틈이 생겼습니다.\"" },
        { label: "QT 속도를 완만하게 조절하는 기술적 테이퍼링을 제안한다", hint: "금리 안정 · 신뢰 유지 · 무난한 타협", effect: { y10: -0.1, stress: -2, cred: 2, rel: { treasury: 5, wallst: 4, hawk: -1 } }, reply: "아서: \"현실적인 절충안이네요. 시장도 안심할 겁니다.\"" }
      ]
    },
    {
      id: "wallst-tantrum",
      speaker: "wallst",
      tag: "증시 급락",
      headline: "나스닥이 하루 만에 -4.2% 급락했습니다! '연준 풋'은 없나요?",
      dialogue: "의장님~ NY Fed DSGE 모형에서도 포워드 가이던스 한 줄이면 금융여건이 확 풀린다면서요. 한 번만 웃어주시면 안 돼요?",
      choices: [
        { label: "주가 변동은 정책 목표가 아니라며 단호하게 선을 긋는다", hint: "신뢰↑↑ · 시장↓↓ · 물가↓ · 월가 호감↓", effect: { cred: 6, mkt: -10, dpiE: -0.15, dpi: -0.08, rel: { wallst: -12, hawk: 10 } }, reply: "클로이: \"앗, 차가워라… 오늘 밤 트레이더들 잠 못 자겠네요.\"" },
        { label: "금융여건을 면밀히 모니터링 중이라고 부드럽게 표현한다", hint: "시장↑ · 신뢰 유지 · 월가 호감↑", effect: { mkt: 5, y10: -0.08, rel: { wallst: 7, dove: 3 } }, reply: "클로이: \"딱 이 정도의 뉘앙스! 선물시장이 바로 반등하네요.\"" },
        { label: "과도한 긴축 부작용을 언급하며 조기 인하 기대를 열어둔다", hint: "시장↑↑ · 물가↑ · 기대인플레↑ · 신뢰↓", effect: { mkt: 9, dpi: 0.16, dpiE: 0.28, cred: -5, rel: { wallst: 12, dove: 6, hawk: -10 } }, reply: "클로이: \"역시 의장님! 오늘 월가는 축제 분위기예요.\"" }
      ]
    },
    {
      id: "congress-hearing",
      speaker: "congress",
      tag: "의회 청문회",
      headline: "청문회에서 '당장 금리를 100bp 내리라'는 압박이 쏟아집니다.",
      dialogue: "의장님, 지역구 주민들 주담대 이자 보셨습니까? 다음 분기에 성의 표시가 없으면 청문회가 길어질 겁니다.",
      choices: [
        { label: "연준의 독립성은 물가 안정의 마지막 보루라고 맞선다", hint: "신뢰↑↑ · 의회 호감↓ · 매파 호감↑", effect: { cred: 8, dpiE: -0.12, rel: { congress: -12, hawk: 8, treasury: -3 } }, reply: "레오: \"당당하시군요. 다음 청문회에서도 그 패기를 기억하죠.\"" },
        { label: "고금리 부담에 공감하면서도 데이터 기반 결정을 설명한다", hint: "신뢰↑ · 의회 호감 소폭↑ · 균형", effect: { cred: 3, rel: { congress: 4, dove: 2 } }, reply: "레오: \"적어도 듣는 척은 하시는군요. 지켜보겠습니다.\"" },
        { label: "정치권의 우려를 정책에 적극 반영하겠다고 시사한다", hint: "신뢰↓↓ · 기대인플레↑↑ · 의회 호감↑", effect: { cred: -12, dpiE: 0.35, dpi: 0.2, y10: 0.25, rel: { congress: 12, hawk: -14, wallst: -5 } }, reply: "레오: \"좋습니다! 의장님과 함께라면 경제는 걱정 없겠군요.\"" }
      ]
    },
    {
      id: "energy-spike",
      speaker: "hawk",
      tag: "공급 충격",
      headline: "국제유가가 지정학 긴장으로 하루에 14% 급등했습니다.",
      dialogue: "댈러스(11)·캔자스시티(10) 지구의 에너지 지표가 들썩입니다. 2차 파급효과가 핵심 물가로 번지기 전에 막아야 합니다.",
      choices: [
        { label: "장기 기대인플레 고정을 위해 경계 태세를 높인다", hint: "물가↓ · 성장↓ · 신뢰↑", effect: { dpi: 0.15, dpiE: -0.1, dg: -0.25, du: 0.12, cred: 4, rel: { hawk: 9, dove: -6 } }, reply: "빅토리아: \"아프더라도 2차 인플레를 막는 게 더 싸게 먹힙니다.\"" },
        { label: "공급 충격은 중앙은행이 일일이 대응할 수 없다고 선을 긋는다", hint: "성장 방어 · 물가 상승 압력 잔존", effect: { dpi: 0.32, dpiE: 0.18, dg: -0.08, cred: 0, rel: { dove: 6, hawk: -5 } }, reply: "빅토리아: \"기대인플레가 흔들리면 그때는 정말 늦습니다…\"" }
      ]
    },
    {
      id: "ai-surge",
      speaker: "wallst",
      tag: "생산성 혁신",
      headline: "AI 도입으로 분기 생산성이 예상을 크게 웃돌았습니다!",
      dialogue: "샌프란시스코(12) 지구 HLW 연구팀도 r* 상승 가능성을 점검 중이에요! 새 시대의 중립금리를 높게 잡아야 할까요?",
      choices: [
        { label: "중립금리(r*) 상승 가능성을 열어두고 신중하게 지켜본다", hint: "물가 안정 · 신뢰↑ · 잠재성장↑", effect: { dpi: -0.18, gPot: 0.15, drStar: 0.1, dg: 0.25, cred: 4, rel: { hawk: 6, wallst: 2 } }, reply: "클로이: \"현명하네요. 거품과 혁신을 구분하는 게 실력이죠.\"" },
        { label: "생산성 붐을 믿고 고용·성장 친화적 기조로 전환한다", hint: "성장↑↑ · 시장↑↑ · 물가 소폭↑", effect: { dpi: 0.14, gPot: 0.15, dg: 0.4, du: -0.14, mkt: 8, cred: -1, rel: { wallst: 10, dove: 8, hawk: -6 } }, reply: "클로이: \"좋아요! 골디락스 장세가 돌아오는 기분이에요.\"" }
      ]
    },
    {
      id: "cre-stress",
      speaker: "treasury",
      tag: "금융 안정",
      headline: "일부 지역은행의 상업용 부동산(CRE) 부실 우려가 커집니다.",
      dialogue: "고금리가 길어지니 담보 가치가 떨어집니다. 뉴욕(2) 데스크의 금융안정 점검 결과를 토대로 판단해 주세요.",
      choices: [
        { label: "타깃형 긴급 유동성 창구로 불만 끄고 금리는 유지한다", hint: "시장 안정 · 신뢰↑ · 재정압박 소폭↑", effect: { mkt: 5, stress: 4, cred: 4, rel: { treasury: 8, wallst: 6, hawk: 2 } }, reply: "아서: \"통화정책과 금융안정을 잘 분리하셨습니다.\"" },
        { label: "전면적인 금리 인하 시그널로 은행권 숨통을 틔운다", hint: "재정압박↓ · 시장↑ · 기대인플레↑ · 신뢰↓", effect: { mkt: 7, stress: -4, dpiE: 0.22, dpi: 0.14, cred: -4, rel: { dove: 8, wallst: 8, hawk: -8 } }, reply: "아서: \"효과는 빠르겠지만, 물가 쪽 불씨가 걱정되네요.\"" }
      ]
    }
  ];

  const ENDINGS = [
    { id: "soft-landing", tier: "진엔딩 · TRUE ENDING", title: "연착륙 성공 (Soft Landing)", condText: "16Q 완주 · PCE 1.5~2.6% · 실업률 3.4~4.7% · 신뢰도 65+", desc: "경기 침체 없이 물가를 2% 안팎으로 되돌렸습니다! 매파도 비둘기파도 박수를 보냈고, 당신의 임기는 교과서 첫 장에 실립니다." },
    { id: "volcker", tier: "명예 엔딩 · LEGEND", title: "볼커의 계승자 (Volcker's Heir)", condText: "임기 중 PCE 4.0%+ 돌파 후 최종 PCE 2.5% 이하·신뢰 60+ 달성", desc: "거센 비난과 청문회 압박에도 굴하지 않고 인플레이션의 등뼈를 꺾었습니다. 훗날 역사가 당신의 결단을 칭송합니다." },
    { id: "labor-champ", tier: "스페셜 엔딩 · SPECIAL", title: "고용의 수호자 (Champion of Labor)", condText: "16Q 완주 · 실업률 4.0% 이하 · 성장률 2.0%+ · PCE 3.3% 이하", desc: "노동시장을 끝까지 뜨겁게 지켜냈습니다. 약간의 물가 잔불은 남았지만, 서민 경제와 비둘기파는 당신을 최고의 의장으로 기억합니다." },
    { id: "muddle-through", tier: "노멀 엔딩 · NORMAL", title: "아슬아슬한 줄타기 (Muddle Through)", condText: "16분기 임기 완주 (특수 조건 미달)", desc: "완벽하진 않았지만 큰 파국 없이 4년 임기를 마쳤습니다. 시장은 '나쁘지 않았다'고 평가하며 회고록 계약을 제안했습니다." },
    { id: "stagflation", tier: "배드 엔딩 · CRISIS", title: "스태그플레이션 (Stagflation)", condText: "PCE 5.0%+ & 실업률 6.0%+ 동시 돌파 (또는 임기 말 고물가·고실업)", desc: "물가는 치솟는데 일자리는 사라졌습니다. 어떤 금리를 골라도 욕을 먹는 중앙은행 최악의 악몽이 현실이 되었습니다." },
    { id: "deflation", tier: "배드 엔딩 · CRISIS", title: "디플레이션 함정 (Deflation Trap)", condText: "PCE 물가 -0.5% 이하 추락", desc: "과도한 긴축으로 수요가 얼어붙으며 물가가 마이너스로 추락했습니다. 제로금리로도 깨어나지 않는 침체의 문이 열렸습니다." },
    { id: "independence-lost", tier: "배드 엔딩 · DISMISSAL", title: "연준 독립성 상실 (Loss of Independence)", condText: "시장·FOMC 신뢰도 15 이하 추락", desc: "말과 행동의 불일치와 정치적 타협이 쌓이며 시장이 더 이상 연준을 믿지 않게 되었습니다. 결국 조기 사퇴를 선언했습니다." },
    { id: "fiscal-dominance", tier: "배드 엔딩 · CRISIS", title: "재정지배의 늪 (Fiscal Dominance)", condText: "재정압박 92+ & 미국 10년물 금리 6.8%+", desc: "폭발하는 이자 비용과 국채 시장 경색으로 연준이 물가 대신 국채 수익률을 지켜야만 하는 재정지배 국면에 갇혔습니다." }
  ];

  // 12 Federal Reserve Districts with geographic schematic SVG layout (viewBox 640x360)
  const DISTRICTS = [
    { id: 12, name: "San Francisco", ko: "샌프란시스코", zone: "서부 · 태평양 연안 (CA, WA, OR 등)", x: 40, y: 120, w: 96, h: 96, color: "#6366f1", rotation: "순환 D", leaning: "비둘기~중립", rule: "Balanced-approach (shortfalls)", tool: "HLW 자연이자율(r*) 연구", exposure: "기술/AI 투자, 태평양 무역, 주택", sens: (s) => (s.preset === "ai" || s.gPot > 2.4 ? "AI·생산성 붐 민감도 높음 (r* 상방 점검)" : "빅테크 고용·주거비 변동 주시") },
    { id: 9, name: "Minneapolis", ko: "미니애폴리스", zone: "북중부 (MN, MT, ND, SD 등)", x: 158, y: 50, w: 100, h: 66, color: "#0ea5e9", rotation: "순환 D", leaning: "중립~매파", rule: "Taylor (1993)", tool: "인플레이션·노동·원주민 경제 연구", exposure: "농업, 광업, 에너지, 소매 금융", sens: (s) => (s.pi > 3.5 ? "기대인플레 고착 경고 강도↑" : "농축산·원자재 가격 안정 모니터링") },
    { id: 10, name: "Kansas City", ko: "캔자스시티", zone: "중서부 평원 (CO, KS, MO 서부 등)", x: 158, y: 132, w: 100, h: 72, color: "#f59e0b", rotation: "순환 D", leaning: "매파~중립", rule: "Inertial / smoothing", tool: "잭슨홀(Jackson Hole) 경제 심포지엄", exposure: "에너지, 농업, 항공·제조", sens: (s) => (s.preset === "oil" || s.pi > 4.0 ? "유가·농산물 비용 충격 직격권" : "고금리 농가·중소기업 차입 부담") },
    { id: 11, name: "Dallas", ko: "댈러스", zone: "남서부 (TX, NM 남부, LA 북부)", x: 158, y: 222, w: 104, h: 78, color: "#ef4444", rotation: "순환 C", leaning: "매파~중립", rule: "First-difference (Orphanides)", tool: "Trimmed Mean PCE 인플레이션", exposure: "원유·셰일 에너지, 멕시코 무역, 인구 유입", sens: (s) => (s.preset === "oil" ? "오일 쇼크 시 가장 민감한 에너지 허브" : "텍사스 고용 확장·임금 압력 주시") },
    { id: 7, name: "Chicago", ko: "시카고", zone: "중서부 오대호 (IL 북부, MI, IN 북부 등)", x: 280, y: 74, w: 94, h: 72, color: "#3b82f6", rotation: "순환 B", leaning: "비둘기~중립", rule: "Balanced-approach", tool: "NFCI 금융여건지수 · CFNAI", exposure: "자동차, 제조업, 곡물·선물시장", sens: (s) => (s.u > 4.5 || s.g < 1.5 ? "제조업·자동차 둔화로 실업 위험↑" : "금융여건지수(NFCI) 완화 여부 점검") },
    { id: 8, name: "St. Louis", ko: "세인트루이스", zone: "중남부 미시시피 (MO 동부, TN 서부 등)", x: 280, y: 162, w: 94, h: 66, color: "#14b8a6", rotation: "순환 C", leaning: "매파~중립", rule: "Taylor (1993) / 실증 규칙", tool: "FRED 데이터베이스 생태계", exposure: "물류, 농업, 헬스케어, 제조", sens: (s) => (s.pi > 3.2 ? "FRED 고빈도 물가·실질금리 경계" : "물류·소비자 신용 추세 확인") },
    { id: 6, name: "Atlanta", ko: "애틀랜타", zone: "동남부 (GA, FL, AL, TN 동부 등)", x: 280, y: 244, w: 100, h: 74, color: "#8b5cf6", rotation: "순환 C", leaning: "중립", rule: "Inertial / smoothing", tool: "GDPNow 실시간 성장률 나우캐스팅", exposure: "서비스업, 물류·항만, 관광, 부동산", sens: (s) => (s.g > 2.8 ? "GDPNow 상방 서프라이즈 가능성↑" : "남부 서비스업·주거 임대료 추적") },
    { id: 4, name: "Cleveland", ko: "클리블랜드", zone: "오하이오 밸리 (OH, PA 서부, KY 동부)", x: 394, y: 86, w: 92, h: 68, color: "#f97316", rotation: "순환 B", leaning: "매파 성향", rule: "Taylor (1993)", tool: "Inflation Nowcasting (실시간 CPI/PCE)", exposure: "철강·중공업, 제조, 은행", sens: (s) => (s.pi > 3.0 ? "Inflation Nowcasting 상방 경고" : "제조업 원가·기대인플레 안정 확인") },
    { id: 5, name: "Richmond", ko: "리치먼드", zone: "중대서양 남부 (VA, NC, SC, MD, DC)", x: 394, y: 170, w: 96, h: 72, color: "#06b6d4", rotation: "순환 A", leaning: "매파~중립", rule: "First-difference (Orphanides)", tool: "Lubik-Matthes r* 추정 (TVP-VAR)", exposure: "서비스업, 정부·국방, 항만", sens: (s) => (s.stress > 65 ? "재정 지출 확대와 r* 불확실성 점검" : "서비스 기업 가격 전가력 모니터링") },
    { id: 3, name: "Philadelphia", ko: "필라델피아", zone: "중대서양 (PA 동부, NJ 남부, DE)", x: 504, y: 120, w: 96, h: 64, color: "#a855f7", rotation: "순환 A", leaning: "비둘기~중립", rule: "Balanced-approach (shortfalls)", tool: "SPF 전문가 전망 조사 · 제조업 지수", exposure: "제약, 금융, 교육·헬스케어, 제조", sens: (s) => (s.u > 4.4 ? "지역 고용·신규수주 둔화 주시" : "SPF 인플레 기대 고정 확인") },
    { id: 1, name: "Boston", ko: "보스턴", zone: "뉴잉글랜드 (MA, CT, RI, NH, VT, ME)", x: 504, y: 40, w: 96, h: 64, color: "#2563eb", rotation: "순환 A", leaning: "비둘기~중립", rule: "Balanced-approach", tool: "고용·거시·금융안정 연구", exposure: "바이오, 교육, 금융, 첨단 기술", sens: (s) => (s.mkt < 45 ? "금융안정·자산가격 변동성 경계" : "고숙련 노동시장 임금 상승률 점검") },
    { id: 2, name: "New York", ko: "뉴욕 (상임)", zone: "NY 주·NJ 북부·CT 페어필드 (공개시장 데스크)", x: 504, y: 202, w: 96, h: 78, color: "#1d4ed8", rotation: "상임 투표권", leaning: "중립 (중심축)", rule: "Inertial / smoothing", tool: "SOMA 공개시장운영 데스크 · NY Fed DSGE", exposure: "월가·글로벌 달러 유동성·금융안정", sens: (s) => (s.y10 > 5.0 || s.mkt < 45 ? "국채 유동성·신용 스프레드 경계 1순위" : "단기자금시장(SOFR)·대차대조표 관리") }
  ];

  // MPR 5 Policy Rules calculation helper
  function computeMprRules({ pi, u, rStar, uStar, prevFfr, prevU, rho }) {
    const piStar = 2.0;
    const uGap = uStar - u; // positive when labor market is tight (u < u*)
    const shortfallGap = Math.min(0, uGap); // asymmetric: only responds when u > u*
    const duGap = (uStar - u) - (uStar - prevU);

    const taylor93 = clamp(rStar + pi + 0.5 * (pi - piStar) + 1.0 * uGap, 0, 10);
    const balanced = clamp(rStar + pi + 0.5 * (pi - piStar) + 2.0 * uGap, 0, 10);
    const shortfalls = clamp(rStar + pi + 0.5 * (pi - piStar) + 2.0 * shortfallGap, 0, 10);
    const inertial = clamp(rho * prevFfr + (1 - rho) * balanced, 0, 10);
    const firstDiff = clamp(prevFfr + 0.5 * (pi - piStar) + 2.0 * duGap, 0, 10);

    return [
      { id: "taylor93", short: "Taylor93", name: "Taylor (1993)", rate: round2(taylor93), formula: "r* + π + 0.5(π−2) + (u*−u)", ref: "Taylor (1993), 균형 가중" },
      { id: "balanced", short: "Balanced", name: "Balanced-approach", rate: round2(balanced), formula: "r* + π + 0.5(π−2) + 2(u*−u)", ref: "Yellen (2012); Fed MPR (고용 가중 2배)" },
      { id: "shortfalls", short: "Shortfalls", name: "Balanced (shortfalls)", rate: round2(shortfalls), formula: "r* + π + 0.5(π−2) + 2·min(0, u*−u)", ref: "2020 Longer-Run Goals 비대칭" },
      { id: "inertial", short: "Inertial", name: "Inertial / smoothing", rate: round2(inertial), formula: "ρ·i_{t−1} + (1−ρ)·Balanced", ref: "Woodford (2003); Fed MPR 관성형" },
      { id: "firstDiff", short: "1st-Diff", name: "First-difference", rate: round2(firstDiff), formula: "i_{t−1} + 0.5(π−2) + 2Δ(u*−u)", ref: "Orphanides (2003), r*·u* 무의존" }
    ];
  }

  // Modeling Paradigms shock profiles (8-quarter Δbp FFR paths from baseline)
  const SHOCK_PROFILES = {
    demand: {
      label: "수요 과열 (+1.0%p)",
      frbus: [0, 35, 70, 95, 105, 95, 75, 55],
      dsge: [0, 55, 105, 120, 105, 75, 45, 25],
      hlw: [0, 40, 75, 90, 85, 70, 55, 40],
      svar: [0, 25, 60, 80, 70, 55, 40, 25],
      notes: {
        frbus: "모델 일관 기대 모드에선 선제적으로 약 +105bp까지 인상해 총수요를 완만히 흡수합니다.",
        dsge: "합리적 기대 덕분에 초반 가이던스가 강하게 먹혀 +120bp 피크 후 빠르게 정상화됩니다.",
        hlw: "r*는 그대로 두고 물가·산출 갭 상승에 따라 Taylor/Balanced 기준금리가 점진 상향됩니다.",
        svar: "실증 SVAR 반응은 데이터 확인 시차 때문에 초기 인상이 느리고 완만한 혹(hump)을 그립니다."
      }
    },
    oil: {
      label: "오일 공급충격 (+1.5%p)",
      frbus: [0, 25, 55, 65, 50, 30, 15, 5],
      dsge: [0, 45, 80, 75, 50, 25, 5, -5],
      hlw: [0, 35, 65, 60, 45, 30, 20, 10],
      svar: [0, 15, 40, 50, 35, 10, -10, -20],
      notes: {
        frbus: "기대인플레가 고정되어 있다면 1차 유가 충격은 상당 부분 통과(look-through)합니다.",
        dsge: "물가-임금 2차 파급 위험을 크게 평가해 단기에 +80bp까지 빠르고 강하게 반응합니다.",
        hlw: "공급충격이 잠재성장률(g)을 깎는다면 중장기 r*는 오히려 소폭 낮아질 수 있습니다.",
        svar: "경기 둔화 신호가 뒤따르면 6~7분기 이후 완화 전환(-20bp)이 나타납니다."
      }
    },
    ai: {
      label: "AI 생산성 붐 (r* 상승)",
      frbus: [0, 15, 35, 50, 55, 55, 50, 45],
      dsge: [0, 30, 55, 65, 60, 50, 45, 40],
      hlw: [0, 25, 50, 75, 85, 85, 80, 75],
      svar: [0, 10, 20, 30, 35, 35, 30, 25],
      notes: {
        frbus: "생산성이 공급을 늘리면서 물가는 낮추고 투자수요는 올려 완만한 +55bp 수준을 유지합니다.",
        dsge: "기대소득 상승에 따른 선제 소비·투자를 고려해 초반 중립금리 재평가가 빠릅니다.",
        hlw: "칼만 필터가 잠재성장률(g) 상승을 포착하면 r* 자체를 높여(+85bp) 영구적 레벨 시프트를 만듭니다.",
        svar: "GDPNow는 성장률 상방을 즉시 포착하지만, r* 구조 변화는 시간을 두고 확인합니다."
      }
    },
    credit: {
      label: "금융여건 경색 (신용스프레드)",
      frbus: [0, -45, -90, -110, -105, -85, -60, -40],
      dsge: [0, -70, -125, -135, -110, -75, -45, -20],
      hlw: [0, -35, -75, -95, -90, -75, -55, -35],
      svar: [0, -55, -100, -115, -95, -65, -40, -20],
      notes: {
        frbus: "신용 스프레드 확대가 금융여건을 스스로 죄므로 대규모 인하(-110bp)로 완충합니다.",
        dsge: "포워드 가이던스와 결합해 초반 -135bp까지 공격적으로 기대 금리를 낮춥니다.",
        hlw: "금융충격은 단기 수요 갭을 키우고, 지속 시 장기 r* 하방 압력으로 이어집니다.",
        svar: "NFCI와 스프레드 지표가 악화되는 즉시 빠른 완화 경로를 시사합니다."
      }
    }
  };

  const state = {
    preset: "base",
    quarter: 1,
    ffr: 4.5,
    bs: "QT",
    tone: "neutral",
    pi: 2.8,
    piE: 2.6,
    u: 4.1,
    prevU: 4.0,
    g: 2.2,
    gPot: 2.1,
    rStar: 0.75,
    y10: 4.35,
    stress: 42,
    cred: 68,
    mkt: 62,
    peakPi: 2.8,
    score: 0,
    rel: { hawk: 62, dove: 60, treasury: 58, wallst: 62, congress: 56 },
    history: [],
    logs: [],
    currentEvent: null,
    lastEventId: null,
    ending: null,
    selectedDistrict: 2,
    selectedShock: "demand"
  };

  let store = loadStore();

  function showToast(msg) {
    const t = el("toast");
    t.textContent = msg;
    t.hidden = false;
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(() => { t.hidden = true; }, 2400);
  }

  function currentRules() {
    const prevFfr = state.history.length ? state.history[state.history.length - 1].ffr : state.ffr;
    return computeMprRules({
      pi: state.pi,
      u: state.u,
      rStar: state.rStar,
      uStar: 4.0,
      prevFfr,
      prevU: state.prevU,
      rho: 0.85
    });
  }

  function calcTaylorRate() {
    return currentRules()[0].rate;
  }

  function pickNextEvent() {
    const pool = EVENTS.filter((e) => e.id !== state.lastEventId);
    let weighted = pool;
    if (state.pi >= 4.0) weighted = pool.concat(EVENTS.filter((e) => e.id === "sticky-services" || e.id === "energy-spike"));
    else if (state.u >= 5.2) weighted = pool.concat(EVENTS.filter((e) => e.id === "payroll-miss" || e.id === "congress-hearing"));
    else if (state.stress >= 70) weighted = pool.concat(EVENTS.filter((e) => e.id === "treasury-auction" || e.id === "cre-stress"));
    const chosen = weighted[Math.floor(Math.random() * weighted.length)];
    state.lastEventId = chosen.id;
    return chosen;
  }

  function initGame(presetKey = state.preset) {
    const p = PRESETS[presetKey] || PRESETS.base;
    Object.assign(state, {
      preset: presetKey,
      quarter: 1,
      ffr: p.ffr,
      bs: p.bs,
      tone: p.tone,
      pi: p.pi,
      piE: p.piE,
      u: p.u,
      prevU: p.prevU,
      g: p.g,
      gPot: p.gPot,
      rStar: p.rStar,
      y10: p.y10,
      stress: p.stress,
      cred: p.cred,
      mkt: p.mkt,
      peakPi: p.pi,
      score: 0,
      rel: { hawk: 62, dove: 60, treasury: 58, wallst: 62, congress: 56 },
      history: [{ q: 0, ffr: p.ffr, pi: p.pi, u: p.u, cred: p.cred }],
      logs: [],
      ending: null,
      lastEventId: null
    });
    state.currentEvent = pickNextEvent();
    el("vn-feedback").hidden = true;
    el("vn-active-view").hidden = false;
    el("vn-ending-view").hidden = true;
    document.querySelectorAll("#preset-buttons .chip-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.preset === presetKey);
    });
    syncRulesInputsFromState();
    renderAll();
  }

  function quarterLabel(q) {
    return `${2026 + Math.floor((q - 1) / 4)} Q${((q - 1) % 4) + 1}`;
  }

  const bsImpulse = (bs) => (bs === "QE" ? -0.55 : bs === "QT" ? 0.35 : 0);
  const toneImpulse = (tone) => (tone === "hawk" ? 0.2 : tone === "dove" ? -0.2 : 0);
  const toneLabel = (tone) => (tone === "hawk" ? "매파적" : tone === "dove" ? "비둘기파적" : "중립");

  function checkEnding(finished) {
    if (state.cred <= 15) return ENDINGS.find((e) => e.id === "independence-lost");
    if (state.pi <= -0.5) return ENDINGS.find((e) => e.id === "deflation");
    if (state.stress >= 92 && state.y10 >= 6.8) return ENDINGS.find((e) => e.id === "fiscal-dominance");
    if (state.pi >= 5.0 && state.u >= 6.0) return ENDINGS.find((e) => e.id === "stagflation");
    if (!finished) return null;
    if (state.pi >= 4.2 && state.u >= 5.5) return ENDINGS.find((e) => e.id === "stagflation");
    if (state.peakPi >= 4.0 && state.pi <= 2.5 && state.cred >= 60) return ENDINGS.find((e) => e.id === "volcker");
    if (state.pi >= 1.5 && state.pi <= 2.6 && state.u >= 3.4 && state.u <= 4.7 && state.cred >= 65) return ENDINGS.find((e) => e.id === "soft-landing");
    if (state.u <= 4.0 && state.g >= 2.0 && state.pi <= 3.3) return ENDINGS.find((e) => e.id === "labor-champ");
    return ENDINGS.find((e) => e.id === "muddle-through");
  }

  function stepQuarter(choiceIndex) {
    if (state.ending || !state.currentEvent) return;
    const ev = state.currentEvent;
    const choice = ev.choices[choiceIndex];
    if (!choice) return;

    const prevFfr = state.history[state.history.length - 1].ffr;
    const deltaFfr = state.ffr - prevFfr;
    const eff = choice.effect || {};
    state.prevU = state.u;

    let consistencyNote = "";
    let dCred = eff.cred || 0;
    if (state.tone === "hawk" && deltaFfr <= -0.5) { dCred -= 5; consistencyNote = " (매파적 가이던스 직후 큰 폭 인하 → 신뢰도 -5)"; }
    else if (state.tone === "dove" && deltaFfr >= 0.5) { dCred -= 5; consistencyNote = " (비둘기파적 가이던스 직후 큰 폭 인상 → 신뢰도 -5)"; }
    else if (Math.abs(state.ffr - calcTaylorRate()) <= 0.5) { dCred += 2; }

    const rReal = state.ffr - state.piE;
    const stance = rReal - state.rStar + bsImpulse(state.bs) + toneImpulse(state.tone);
    const fiscalPush = (state.stress - 50) * 0.008;

    state.gPot = clamp(state.gPot + (eff.gPot || 0), 1.4, 3.4);
    state.rStar = round2(clamp(state.rStar + (eff.drStar || 0), 0.25, 2.5));
    state.g = round2(clamp(state.gPot + 0.35 * (state.g - state.gPot) - 0.42 * stance + fiscalPush + (eff.dg || 0), -3.5, 6.0));
    state.u = round2(clamp(state.u - 0.35 * (state.g - state.gPot) + (eff.du || 0), 2.2, 12.0));

    const anchorWeight = clamp(state.cred / 120, 0.2, 0.8);
    const targetAnchor = anchorWeight * 2.0 + (1 - anchorWeight) * state.pi;
    state.piE = round2(clamp(state.piE + 0.28 * (targetAnchor - state.piE) - 0.25 * toneImpulse(state.tone) + (eff.dpiE || 0), -1.0, 12.0));
    state.pi = round2(clamp(state.pi + 0.22 * (4.0 - state.u) - 0.14 * stance + 0.18 * (state.piE - state.pi) + (eff.dpi || 0), -2.0, 14.0));
    state.peakPi = Math.max(state.peakPi, state.pi);

    const bsY10 = state.bs === "QE" ? -0.35 : state.bs === "QT" ? 0.2 : 0;
    const termPrem = (state.stress - 40) * 0.025;
    const targetY10 = 0.55 * state.ffr + 0.45 * (state.piE + state.rStar) + termPrem + bsY10 + (eff.y10 || 0);
    state.y10 = round2(clamp(state.y10 + 0.55 * (targetY10 - state.y10), 0.5, 10.5));
    state.stress = Math.round(clamp(state.stress + (state.y10 - 3.8) * 1.4 - (state.g - 1.5) * 1.1 + (eff.stress || 0), 10, 100));

    if (state.pi > 4.5) dCred -= 3;
    if (state.pi < 0.2) dCred -= 3;
    if (state.u > 6.5) dCred -= 2;
    state.cred = Math.round(clamp(state.cred + dCred, 0, 100));
    state.mkt = Math.round(clamp(state.mkt - 2.2 * deltaFfr + (state.g - 1.8) * 3.0 + (state.bs === "QE" ? 4 : state.bs === "QT" ? -2 : 0) + (eff.mkt || 0), 5, 100));

    if (eff.rel) {
      Object.entries(eff.rel).forEach(([k, v]) => { if (k in state.rel) state.rel[k] = Math.round(clamp(state.rel[k] + v, 0, 100)); });
    }
    state.rel.hawk = Math.round(clamp(state.rel.hawk + (state.ffr >= calcTaylorRate() ? 2 : -2) + (state.tone === "hawk" ? 2 : state.tone === "dove" ? -1 : 0), 0, 100));
    state.rel.dove = Math.round(clamp(state.rel.dove + (state.u <= 4.3 ? 2 : -3) + (state.tone === "dove" ? 2 : state.tone === "hawk" ? -1 : 0), 0, 100));
    state.rel.treasury = Math.round(clamp(state.rel.treasury + (state.y10 >= 5.2 ? -3 : 1), 0, 100));
    state.rel.wallst = Math.round(clamp(state.rel.wallst + (state.mkt >= 60 ? 2 : -2), 0, 100));
    state.rel.congress = Math.round(clamp(state.rel.congress + (state.pi <= 3.0 && state.u <= 4.8 ? 2 : -2), 0, 100));

    const qScore = Math.max(0, Math.round(120 - Math.abs(state.pi - 2.0) * 28 - Math.abs(state.u - 4.0) * 24 + state.cred * 0.6));
    state.score += qScore;

    const doneQ = state.quarter;
    state.history.push({ q: doneQ, ffr: state.ffr, pi: state.pi, u: state.u, cred: state.cred });
    state.logs.unshift({
      qLabel: quarterLabel(doneQ),
      policy: `${state.ffr.toFixed(2)}% / ${state.bs} / ${toneLabel(state.tone)}`,
      event: `${CAST[ev.speaker].short}: ${choice.label.slice(0, 18)}${choice.label.length > 18 ? "…" : ""}`,
      pi: `${state.pi.toFixed(2)}%`,
      u: `${state.u.toFixed(2)}%`,
      cred: `${state.cred}`
    });

    const fb = el("vn-feedback");
    fb.innerHTML = `<strong>${esc(quarterLabel(doneQ))} 결과:</strong> ${esc(choice.reply)}${esc(consistencyNote)} <span class="muted">(분기 +${qScore}점)</span>`;
    fb.hidden = false;

    const end = checkEnding(state.quarter >= MAX_QUARTERS);
    if (end) {
      finishGame(end);
    } else {
      state.quarter += 1;
      state.currentEvent = pickNextEvent();
      renderAll();
    }
  }

  function finishGame(end) {
    state.ending = end;
    store.runs = (store.runs || 0) + 1;
    store.unlocked[end.id] = { title: end.title, best: Math.max(store.unlocked[end.id]?.best || 0, state.score) };
    if (store.bestScore === null || state.score > store.bestScore) store.bestScore = state.score;
    saveStore(store);

    el("vn-active-view").hidden = true;
    el("vn-ending-view").hidden = false;
    el("ending-tier").textContent = end.tier;
    el("ending-title").textContent = end.title;
    el("ending-desc").textContent = end.desc;
    el("ending-stats").innerHTML = `
      <div class="ending-stat"><span>최종 점수</span><strong>${state.score.toLocaleString("ko-KR")}</strong></div>
      <div class="ending-stat"><span>종료 분기</span><strong>${state.quarter}Q / ${MAX_QUARTERS}Q</strong></div>
      <div class="ending-stat"><span>Core PCE 물가</span><strong>${state.pi.toFixed(2)}%</strong></div>
      <div class="ending-stat"><span>실업률</span><strong>${state.u.toFixed(2)}%</strong></div>
      <div class="ending-stat"><span>최종 신뢰도</span><strong>${state.cred} / 100</strong></div>
      <div class="ending-stat"><span>미국 10년물</span><strong>${state.y10.toFixed(2)}%</strong></div>
    `;
    renderAll();
    showToast(`엔딩 달성: ${end.title}`);
  }

  function renderHeader() {
    el("quarter-badge").textContent = state.ending ? "임기 종료" : `${state.quarter}Q / ${MAX_QUARTERS}Q`;
    el("score-badge").textContent = `점수 ${state.score.toLocaleString("ko-KR")}`;
    el("best-score-text").textContent = `최고 기록: ${store.bestScore !== null ? store.bestScore.toLocaleString("ko-KR") + "점" : "-"}`;
  }

  function renderKpis() {
    const piCls = Math.abs(state.pi - 2.0) <= 0.6 ? "good" : state.pi >= 4.0 || state.pi <= 0.3 ? "bad" : "warn";
    const uCls = state.u <= 4.6 ? "good" : state.u >= 6.0 ? "bad" : "warn";
    const cCls = state.cred >= 65 ? "good" : state.cred <= 35 ? "bad" : "warn";
    const sCls = state.stress <= 55 ? "good" : state.stress >= 80 ? "bad" : "warn";
    el("kpi-grid").innerHTML = `
      <div class="kpi"><span class="kpi-label">Core PCE 물가 (목표 2.0%)</span><strong class="kpi-val">${state.pi.toFixed(2)}%</strong><span class="kpi-sub"><span class="badge ${piCls}">기대 ${state.piE.toFixed(2)}%</span></span></div>
      <div class="kpi"><span class="kpi-label">실업률 (자연실업 ~4.0%)</span><strong class="kpi-val">${state.u.toFixed(2)}%</strong><span class="kpi-sub"><span class="badge ${uCls}">GDP ${state.g >= 0 ? "+" : ""}${state.g.toFixed(2)}%</span></span></div>
      <div class="kpi"><span class="kpi-label">미국 10년물 국채금리</span><strong class="kpi-val">${state.y10.toFixed(2)}%</strong><span class="kpi-sub"><span class="badge ${sCls}">재정압박 ${state.stress}</span></span></div>
      <div class="kpi"><span class="kpi-label">연준 신뢰도 (호감도 평균)</span><strong class="kpi-val">${state.cred}</strong><span class="kpi-sub"><span class="badge ${cCls}">r* ${state.rStar.toFixed(2)}% · 심리 ${state.mkt}</span></span></div>
    `;
  }

  function renderControls() {
    el("v-ffr").textContent = `${state.ffr.toFixed(2)}%`;
    el("in-ffr").value = String(state.ffr);

    const rules = currentRules();
    const taylor = rules[0].rate;
    const gap = state.ffr - taylor;
    el("v-taylor").textContent = `Taylor ${taylor.toFixed(2)}%`;
    el("marker-taylor").style.left = `${(taylor / 10) * 100}%`;
    el("marker-ffr").style.left = `${(state.ffr / 10) * 100}%`;
    el("mini-rules-grid").innerHTML = rules.map((r) => `<div class="mini-rule"><span>${esc(r.short)}</span><strong>${r.rate.toFixed(2)}%</strong></div>`).join("");

    const badge = el("taylor-status-badge");
    const note = el("taylor-note");
    if (gap < -0.5) { badge.className = "badge warn"; badge.textContent = "뒤처짐 (완화적)"; note.textContent = `Taylor(1993) 대비 ${Math.abs(gap).toFixed(2)}%p 낮습니다. 물가 재점화 위험에 유의하세요.`; }
    else if (gap > 0.5) { badge.className = "badge bad"; badge.textContent = "과잉 긴축"; note.textContent = `Taylor(1993) 대비 ${gap.toFixed(2)}%p 높습니다. 고용 냉각과 국채 부담이 커질 수 있습니다.`; }
    else { badge.className = "badge good"; badge.textContent = "적정 구간"; note.textContent = `Taylor(1993)와 ${gap >= 0 ? "+" : ""}${gap.toFixed(2)}%p 차이로 균형 구간입니다.`; }

    document.querySelectorAll("#bs-group .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.bs === state.bs));
    document.querySelectorAll("#tone-group .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.tone === state.tone));

    el("cast-bars").innerHTML = Object.entries(CAST).map(([id, c]) => {
      const val = state.rel[id];
      const cls = val >= 65 ? "good" : val <= 35 ? "bad" : "warn";
      return `<div class="cast-row"><span class="cast-name" title="${esc(c.name)}">${esc(c.short)}</span><div class="bar-track"><div class="bar-fill ${cls}" style="width:${val}%"></div></div><span class="cast-val">${val}</span></div>`;
    }).join("");
  }

  function renderEvent() {
    if (state.ending || !state.currentEvent) return;
    const ev = state.currentEvent;
    const c = CAST[ev.speaker] || CAST.hawk;
    el("event-tag").textContent = ev.tag;
    el("event-quarter-label").textContent = `${quarterLabel(state.quarter)} · 임기 ${state.quarter} / ${MAX_QUARTERS}분기`;
    el("vn-portrait").innerHTML = portraitSvg(ev.speaker);
    el("vn-speaker-name").textContent = c.name;
    el("vn-speaker-role").textContent = c.role;
    el("vn-headline").textContent = ev.headline;
    el("vn-dialogue").textContent = ev.dialogue;
    el("vn-choices").innerHTML = ev.choices.map((ch, i) => `<button type="button" class="choice-btn" data-choice="${i}"><span class="choice-title">${i + 1}. ${esc(ch.label)}</span><span class="choice-meta">${esc(ch.hint)}</span></button>`).join("");
  }

  function renderChart() {
    const W = 520, H = 230, pad = { l: 38, r: 16, t: 16, b: 28 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    const pts = state.history;
    const maxY = Math.max(8, Math.ceil(Math.max(...pts.map((d) => Math.max(d.ffr, d.pi, d.u, d.cred / 10))) + 1));
    const sx = (q) => pad.l + (q / MAX_QUARTERS) * pw;
    const sy = (v) => pad.t + (1 - clamp(v, 0, maxY) / maxY) * ph;

    let grid = "";
    for (let k = 0; k <= 4; k++) {
      const val = (maxY * k) / 4;
      grid += `<line x1="${pad.l}" y1="${sy(val)}" x2="${W - pad.r}" y2="${sy(val)}" stroke="var(--border)" stroke-dasharray="3,3" /><text x="${pad.l - 6}" y="${sy(val) + 3}" font-size="10" text-anchor="end" fill="var(--text-soft)">${val.toFixed(0)}%</text>`;
    }
    [0, 4, 8, 12, 16].forEach((q) => { grid += `<text x="${sx(q)}" y="${H - 8}" font-size="10" text-anchor="middle" fill="var(--text-soft)">${q}Q</text>`; });
    grid += `<line x1="${pad.l}" y1="${sy(2.0)}" x2="${W - pad.r}" y2="${sy(2.0)}" stroke="#dc2626" stroke-opacity="0.45" stroke-dasharray="5,4" />`;

    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const colors = { ffr: isDark ? "#60a5fa" : "#1d4ed8", pi: isDark ? "#f87171" : "#dc2626", u: isDark ? "#fbbf24" : "#d97706", cred: isDark ? "#4ade80" : "#16a34a" };
    const line = (key, scale = 1) => {
      const d = pts.map((p, i) => `${i === 0 ? "M" : "L"}${sx(p.q).toFixed(1)},${sy(p[key] * scale).toFixed(1)}`).join(" ");
      const last = pts[pts.length - 1];
      return `<path d="${d}" fill="none" stroke="${colors[key]}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" /><circle cx="${sx(last.q).toFixed(1)}" cy="${sy(last[key] * scale).toFixed(1)}" r="3.4" fill="${colors[key]}" />`;
    };
    el("macro-chart").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="분기별 거시 지표 추이 차트">${grid}${line("ffr")}${line("pi")}${line("u")}${line("cred", 0.1)}</svg>`;
  }

  function renderLogs() {
    el("log-count").textContent = `${state.logs.length}건`;
    if (!state.logs.length) {
      el("log-tbody").innerHTML = `<tr><td colspan="6" class="muted">아직 진행된 분기가 없습니다. 오른쪽 대화 카드에서 선택지를 골라 시작하세요.</td></tr>`;
      return;
    }
    el("log-tbody").innerHTML = state.logs.map((r) => `<tr><td>${esc(r.qLabel)}</td><td class="mono">${esc(r.policy)}</td><td class="wrap">${esc(r.event)}</td><td class="num">${esc(r.pi)}</td><td class="num">${esc(r.u)}</td><td class="num">${esc(r.cred)}</td></tr>`).join("");
  }

  function syncRulesInputsFromState() {
    el("r-pi").value = String(clamp(state.pi, -1, 8));
    el("r-u").value = String(clamp(state.u, 2.5, 9));
    el("r-rstar").value = String(clamp(state.rStar, -0.5, 3));
    el("r-ustar").value = "4.0";
    el("r-prev").value = String(clamp(state.history.length ? state.history[state.history.length - 1].ffr : state.ffr, 0, 9));
    el("r-rho").value = "0.85";
  }

  function renderRulesTab() {
    const pi = Number(el("r-pi").value);
    const u = Number(el("r-u").value);
    const rStar = Number(el("r-rstar").value);
    const uStar = Number(el("r-ustar").value);
    const prevFfr = Number(el("r-prev").value);
    const rho = Number(el("r-rho").value);

    el("rv-pi").textContent = `${pi.toFixed(2)}%`;
    el("rv-u").textContent = `${u.toFixed(2)}%`;
    el("rv-rstar").textContent = `${rStar.toFixed(2)}%`;
    el("rv-ustar").textContent = `${uStar.toFixed(2)}%`;
    el("rv-prev").textContent = `${prevFfr.toFixed(2)}%`;
    el("rv-rho").textContent = rho.toFixed(2);

    const rules = computeMprRules({ pi, u, rStar, uStar, prevFfr, prevU: state.prevU, rho });
    el("rules-tbody").innerHTML = rules.map((r) => {
      const diff = state.ffr - r.rate;
      const cls = Math.abs(diff) <= 0.5 ? "good" : Math.abs(diff) <= 1.0 ? "warn" : "bad";
      return `<tr>
        <td><strong>${esc(r.name)}</strong></td>
        <td class="mono wrap">${esc(r.formula)}</td>
        <td class="num"><strong>${r.rate.toFixed(2)}%</strong></td>
        <td class="num"><span class="badge ${cls}">${diff >= 0 ? "+" : ""}${diff.toFixed(2)}%p</span></td>
        <td class="wrap muted">${esc(r.ref)}</td>
      </tr>`;
    }).join("");

    // Horizontal SVG bar chart comparing 5 rules + player FFR
    const W = 680, H = 215, padL = 160, padR = 54, barH = 18, gap = 12;
    const rows = rules.map((r) => ({ label: r.name, val: r.rate, color: "var(--accent)" }));
    rows.push({ label: "현재 내 결정 FFR", val: state.ffr, color: "#dc2626" });
    const maxV = Math.max(8, Math.ceil(Math.max(...rows.map((r) => r.val)) + 1));
    const pw = W - padL - padR;

    const bars = rows.map((r, i) => {
      const y = 16 + i * (barH + gap);
      const bw = Math.max(2, (r.val / maxV) * pw);
      return `<text x="${padL - 8}" y="${y + 13}" font-size="11.5" text-anchor="end" fill="var(--text)">${esc(r.label)}</text>
        <rect x="${padL}" y="${y}" width="${pw}" height="${barH}" rx="4" fill="var(--surface-subtle)" />
        <rect x="${padL}" y="${y}" width="${bw.toFixed(1)}" height="${barH}" rx="4" fill="${r.color}" />
        <text x="${(padL + bw + 6).toFixed(1)}" y="${y + 13}" font-size="11.5" font-weight="700" fill="var(--text)">${r.val.toFixed(2)}%</text>`;
    }).join("");
    el("rules-chart").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="연준 MPR 5대 정책 준칙 제안 금리 비교">${bars}</svg>`;
  }

  function renderModelsTab() {
    const prof = SHOCK_PROFILES[state.selectedShock] || SHOCK_PROFILES.demand;
    const W = 680, H = 230, pad = { l: 50, r: 20, t: 18, b: 30 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    const all = [...prof.frbus, ...prof.dsge, ...prof.hlw, ...prof.svar];
    const minY = Math.min(-40, Math.floor((Math.min(...all) - 15) / 25) * 25);
    const maxY = Math.max(60, Math.ceil((Math.max(...all) + 15) / 25) * 25);
    const sx = (i) => pad.l + (i / 7) * pw;
    const sy = (v) => pad.t + (1 - (v - minY) / (maxY - minY || 1)) * ph;

    let grid = "";
    for (let k = 0; k <= 4; k++) {
      const val = minY + ((maxY - minY) * k) / 4;
      grid += `<line x1="${pad.l}" y1="${sy(val)}" x2="${W - pad.r}" y2="${sy(val)}" stroke="var(--border)" stroke-dasharray="3,3" /><text x="${pad.l - 6}" y="${sy(val) + 3}" font-size="10" text-anchor="end" fill="var(--text-soft)">${val >= 0 ? "+" : ""}${val.toFixed(0)}bp</text>`;
    }
    grid += `<line x1="${pad.l}" y1="${sy(0)}" x2="${W - pad.r}" y2="${sy(0)}" stroke="var(--text-soft)" stroke-opacity="0.6" />`;
    for (let i = 0; i < 8; i++) grid += `<text x="${sx(i)}" y="${H - 8}" font-size="10" text-anchor="middle" fill="var(--text-soft)">${i}Q</text>`;

    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const cols = { frbus: isDark ? "#60a5fa" : "#1d4ed8", dsge: isDark ? "#f87171" : "#dc2626", hlw: isDark ? "#fbbf24" : "#d97706", svar: isDark ? "#4ade80" : "#16a34a" };
    const draw = (k) => {
      const d = prof[k].map((v, i) => `${i === 0 ? "M" : "L"}${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join(" ");
      return `<path d="${d}" fill="none" stroke="${cols[k]}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" />`;
    };
    el("models-chart").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="충격 대비 4대 모형 FFR 반응 경로">${grid}${draw("frbus")}${draw("dsge")}${draw("hlw")}${draw("svar")}</svg>`;

    el("takeaway-frbus").textContent = `FRB/US 반응: ${prof.notes.frbus}`;
    el("takeaway-dsge").textContent = `NY Fed DSGE 반응: ${prof.notes.dsge}`;
    el("takeaway-hlw").textContent = `HLW / r* 반응: ${prof.notes.hlw}`;
    el("takeaway-emp").textContent = `SVAR/실증 반응: ${prof.notes.svar}`;
  }

  function renderDistrictsTab() {
    const W = 620, H = 336;
    const nodes = DISTRICTS.map((d) => {
      const isSel = d.id === state.selectedDistrict;
      return `<g class="dist-node ${isSel ? "selected" : ""}" data-dist="${d.id}" role="button" tabindex="0" aria-label="${d.id}지구 ${esc(d.ko)} 연방준비은행">
        <rect x="${d.x}" y="${d.y}" width="${d.w}" height="${d.h}" rx="10" fill="${d.color}" fill-opacity="${isSel ? "0.95" : "0.18"}" stroke="${d.color}" stroke-width="${isSel ? "2.6" : "1.5"}" />
        <text x="${d.x + d.w / 2}" y="${d.y + 22}" font-size="13" font-weight="800" text-anchor="middle" fill="${isSel ? "#ffffff" : "var(--text)"}">${d.id}</text>
        <text x="${d.x + d.w / 2}" y="${d.y + 39}" font-size="11" font-weight="700" text-anchor="middle" fill="${isSel ? "#ffffff" : "var(--text)"}">${esc(d.ko)}</text>
        <text x="${d.x + d.w / 2}" y="${d.y + 54}" font-size="9.2" text-anchor="middle" fill="${isSel ? "#e2e8f0" : "var(--text-soft)"}">${esc(d.rotation)}</text>
      </g>`;
    }).join("");

    el("district-map").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="미국 12개 연방준비은행 지리적 배치도">
      <text x="20" y="22" font-size="11" font-weight="700" fill="var(--text-soft)">서부 (West)</text>
      <text x="165" y="22" font-size="11" font-weight="700" fill="var(--text-soft)">평원·남서부</text>
      <text x="290" y="22" font-size="11" font-weight="700" fill="var(--text-soft)">중서부·동남부</text>
      <text x="410" y="22" font-size="11" font-weight="700" fill="var(--text-soft)">중대서양</text>
      <text x="518" y="22" font-size="11" font-weight="700" fill="var(--text-soft)">북동부·NY</text>
      ${nodes}
    </svg>`;

    const d = DISTRICTS.find((x) => x.id === state.selectedDistrict) || DISTRICTS[0];
    el("district-detail").innerHTML = `
      <div class="card-head">
        <h3>제${d.id}지구 · ${esc(d.ko)} (${esc(d.name)})</h3>
        <span class="badge">${esc(d.rotation)}</span>
      </div>
      <dl class="d-kv">
        <dt>관할 지역</dt><dd>${esc(d.zone)}</dd>
        <dt>산업 노출도</dt><dd>${esc(d.exposure)}</dd>
        <dt>대표 도구/연구</dt><dd><strong>${esc(d.tool)}</strong></dd>
        <dt>제도적 성향</dt><dd>${esc(d.leaning)}</dd>
        <dt>선호 준칙</dt><dd class="mono">${esc(d.rule)}</dd>
        <dt>현 국면 민감도</dt><dd>${esc(d.sens(state))}</dd>
      </dl>
    `;
  }

  function renderArchive() {
    const unlockedCount = Object.keys(store.unlocked).length;
    el("archive-summary").textContent = `해금한 엔딩 ${unlockedCount} / ${ENDINGS.length}개 · 총 플레이 ${store.runs || 0}회 · 최고 점수 ${store.bestScore !== null ? store.bestScore.toLocaleString("ko-KR") : "-"}`;
    el("archive-grid").innerHTML = ENDINGS.map((end) => {
      const rec = store.unlocked[end.id];
      return `<div class="archive-item ${rec ? "unlocked" : ""}"><h3>${rec ? esc(end.title) : `??? (${esc(end.tier.split("·")[0].trim())})`}</h3><p>${rec ? `최고 ${rec.best.toLocaleString("ko-KR")}점 · ${esc(end.desc)}` : esc(end.condText)}</p></div>`;
    }).join("");
  }

  function renderAll() {
    renderHeader();
    renderKpis();
    renderControls();
    renderEvent();
    renderChart();
    renderLogs();
    renderRulesTab();
    renderModelsTab();
    renderDistrictsTab();
  }

  // Tab switching
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll(".tab-btn").forEach((b) => {
        const active = b.dataset.tab === tab;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      ["sim", "rules", "models", "districts"].forEach((t) => {
        el(`panel-${t}`).hidden = t !== tab;
      });
      if (tab === "rules") renderRulesTab();
      if (tab === "models") renderModelsTab();
      if (tab === "districts") renderDistrictsTab();
    });
  });

  // Simulation controls
  el("in-ffr").addEventListener("input", (e) => { state.ffr = roundQ(Number(e.target.value)); renderControls(); renderRulesTab(); });
  document.querySelectorAll("[data-rate-delta]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.ffr = roundQ(clamp(state.ffr + Number(btn.dataset.rateDelta), 0, 10));
      renderControls();
      renderRulesTab();
    });
  });
  el("btn-snap-taylor").addEventListener("click", () => {
    state.ffr = roundQ(calcTaylorRate());
    renderControls();
    renderRulesTab();
    showToast(`Taylor(1993) 참고금리(${state.ffr.toFixed(2)}%)에 맞췄습니다.`);
  });
  el("bs-group").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-bs]");
    if (!btn) return;
    state.bs = btn.dataset.bs;
    renderControls();
  });
  el("tone-group").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tone]");
    if (!btn) return;
    state.tone = btn.dataset.tone;
    renderControls();
  });
  el("vn-choices").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-choice]");
    if (!btn) return;
    stepQuarter(Number(btn.dataset.choice));
  });
  el("preset-buttons").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-preset]");
    if (!btn) return;
    initGame(btn.dataset.preset);
    showToast(`'${PRESETS[btn.dataset.preset].label}' 시나리오로 시작했습니다.`);
  });

  // Rules sliders
  ["r-pi", "r-u", "r-rstar", "r-ustar", "r-prev", "r-rho"].forEach((id) => {
    el(id).addEventListener("input", renderRulesTab);
  });
  el("btn-sync-rules-state").addEventListener("click", () => {
    syncRulesInputsFromState();
    renderRulesTab();
    showToast("현재 시뮬레이션 거시 지표를 반영했습니다.");
  });

  // Shock buttons (Models tab)
  el("shock-buttons").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-shock]");
    if (!btn) return;
    state.selectedShock = btn.dataset.shock;
    document.querySelectorAll("#shock-buttons .chip-btn").forEach((b) => b.classList.toggle("active", b.dataset.shock === state.selectedShock));
    renderModelsTab();
  });

  // District SVG click/keyboard
  el("district-map").addEventListener("click", (e) => {
    const node = e.target.closest("[data-dist]");
    if (!node) return;
    state.selectedDistrict = Number(node.dataset.dist);
    renderDistrictsTab();
  });
  el("district-map").addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const node = e.target.closest("[data-dist]");
    if (!node) return;
    e.preventDefault();
    state.selectedDistrict = Number(node.dataset.dist);
    renderDistrictsTab();
  });

  // Reset / Archive / Theme
  el("btn-reset").addEventListener("click", () => { initGame(state.preset); showToast("새 임기를 시작했습니다."); });
  el("btn-replay").addEventListener("click", () => initGame(state.preset));
  el("btn-archive").addEventListener("click", () => { renderArchive(); el("archive-modal").hidden = false; });
  el("btn-ending-archive").addEventListener("click", () => { renderArchive(); el("archive-modal").hidden = false; });
  el("btn-close-archive").addEventListener("click", () => { el("archive-modal").hidden = true; });
  el("archive-modal").addEventListener("click", (e) => { if (e.target === el("archive-modal")) el("archive-modal").hidden = true; });
  el("btn-clear-archive").addEventListener("click", () => {
    store = { bestScore: null, unlocked: {}, runs: 0 };
    saveStore(store);
    renderArchive();
    renderHeader();
    showToast("엔딩 도감 기록을 초기화했습니다.");
  });
  el("theme-btn").addEventListener("click", (e) => {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    document.documentElement.setAttribute("data-theme", dark ? "light" : "dark");
    e.target.textContent = dark ? "다크" : "라이트";
    renderChart();
    renderModelsTab();
  });

  // Validate hrefs via safeUrl
  document.querySelectorAll("a[href]").forEach((a) => a.setAttribute("href", safeUrl(a.getAttribute("href"))));

  initGame("base");
})();
