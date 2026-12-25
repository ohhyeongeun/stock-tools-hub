const TOOLS = [
  {
    name: "Stock Community Toolkit",
    repoName: "stock-community-toolkit",
    category: "계산기·툴킷",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/stock-community-toolkit/",
    repoUrl: "https://github.com/ohhyeongeun/stock-community-toolkit",
    license: "MIT",
    language: "HTML/JS",
    summary: "개인투자자·커뮤니티를 위한 100% 브라우저 계산 유틸리티 (물타기·세금·환율 민감도·손익비·수익 인증 카드 생성기).",
    communityTip: "주식 채널 글·댓글 작성 전 평단가 물타기, 거래세/양도세, 환율 손익 민감도, 손익비를 로그인 없이 즉시 계산하고 인증 카드 이미지까지 제작할 수 있습니다.",
    tags: ["물타기", "세금", "환율", "손익비", "인증카드", "계산기"]
  },
  {
    name: "QuantScholar",
    repoName: "quantscholar",
    category: "대시보드·시황",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/quantscholar/",
    repoUrl: "https://github.com/ohhyeongeun/quantscholar",
    license: "Apache-2.0",
    language: "JavaScript",
    summary: "공개 데이터 기반 증시 대시보드와 교과서 금융 모형 엔진 (정적 웹, 외부 의존성 없음).",
    communityTip: "별도 설치 없이 브라우저에서 증시 대시보드와 핵심 금융 모형을 바로 열어 시황 점검과 이론 학습을 함께 할 수 있습니다.",
    tags: ["증시", "대시보드", "금융모형", "정적웹"]
  },
  {
    name: "Open Life Wealth OS",
    repoName: "open-life-wealth-os",
    category: "대시보드·시황",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/open-life-wealth-os/",
    repoUrl: "https://github.com/ohhyeongeun/open-life-wealth-os",
    license: "MIT",
    language: "HTML/JS",
    summary: "로컬 우선 자산·비금융 생애자본 대시보드 (ETF 실부담비용 점검, 5/25 리밸런싱, 런웨이 계산기, 데모 데이터 전용).",
    communityTip: "실제 계좌를 서버에 올리지 않고도 ETF 실부담비용 구조와 5/25 리밸런싱 밴드, 현금 런웨이를 점검하는 참고용 템플릿입니다.",
    tags: ["ETF", "리밸런싱", "자산배분", "로컬우선", "데모데이터"]
  },
  {
    name: "Life Observatory KR",
    repoName: "life-observatory-kr",
    category: "대시보드·시황",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/life-observatory-kr/",
    repoUrl: "https://github.com/ohhyeongeun/life-observatory-kr",
    license: "MIT",
    language: "JavaScript",
    summary: "거시경제, 자산, 시간·계리, 건강·관계를 한눈에 보는 한국 거주자용 오픈소스 대시보드.",
    communityTip: "한국 거주 투자자 관점에서 거시 지표와 장기 자산·시간 관리를 한 화면으로 엮어 보기 좋습니다.",
    tags: ["거시경제", "한국", "대시보드", "장기투자"]
  },
  {
    name: "openquant-ai",
    repoName: "openquant-ai",
    category: "퀀트·백테스트",
    status: "저장소",
    liveUrl: "",
    repoUrl: "https://github.com/ohhyeongeun/openquant-ai",
    license: "MIT",
    language: "Python",
    summary: "팩터·ML/RL 알파·리스크 패리티/HRP/MVO/블랙-리터만·백테스트·HMM 국면·VaR/CVaR 통합 AI 퀀트 툴킷.",
    communityTip: "직접 전략을 검증하려는 퀀트 유저에게 포트폴리오 최적화, 국면 탐지, 드리프트 모니터링 코드를 바로 제공합니다.",
    tags: ["퀀트", "백테스트", "HRP", "블랙리터만", "VaR", "Python"]
  },
  {
    name: "quantfactor-ai",
    repoName: "quantfactor-ai",
    category: "퀀트·백테스트",
    status: "저장소",
    liveUrl: "",
    repoUrl: "https://github.com/ohhyeongeun/quantfactor-ai",
    license: "MIT",
    language: "Python",
    summary: "10개 팩터 스타일, 리스크 패리티, AI 로테이션, 리스크 및 성과 귀속 분석을 지원하는 멀티팩터 포트폴리오 엔진.",
    communityTip: "스마트베타·멀티팩터 투자에서 어떤 팩터가 수익과 리스크에 기여했는지 분해해 보는 스튜디오입니다.",
    tags: ["멀티팩터", "스마트베타", "리스크패리티", "FastAPI", "Python"]
  },
  {
    name: "quant-portfolio-audit",
    repoName: "quant-portfolio-audit",
    category: "퀀트·백테스트",
    status: "저장소",
    liveUrl: "",
    repoUrl: "https://github.com/ohhyeongeun/quant-portfolio-audit",
    license: "Apache-2.0",
    language: "Python",
    summary: "NumPy만으로 동작하는 포트폴리오 검수 CLI (CAGR·Sharpe·Sortino·MDD·VaR/CVaR·최적화·walk-forward 백테스트·HTML/MD 리포트).",
    communityTip: "보유 비중 표류, 거래비용, 회전율, 집중도(HHI)를 반영해 내 포트폴리오 건강검진 리포트를 뽑을 수 있습니다.",
    tags: ["포트폴리오", "MDD", "Sharpe", "백테스트", "NumPy"]
  },
  {
    name: "Calibration Trainer OSS",
    repoName: "calibration-trainer-oss",
    category: "계산기·툴킷",
    status: "Pages 설정 필요",
    liveUrl: "",
    repoUrl: "https://github.com/ohhyeongeun/calibration-trainer-oss",
    license: "MIT",
    language: "Python / HTML",
    summary: "로컬 우선 예측 확률 보정(Calibration) 훈련 HTML SPA 및 Murphy Brier 분해·ECE/MCE·log-loss 분석 CLI.",
    communityTip: "\"상승 확률 80%\" 같은 과신을 수치로 교정해 매매 판단과 확률 베팅 감각을 객관적으로 훈련합니다.",
    tags: ["확률", "캘리브레이션", "Brier", "예측훈련", "SPA"]
  },
  {
    name: "Spatial Econ Lab",
    repoName: "spatial-econ-lab",
    category: "리서치",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/spatial-econ-lab/",
    repoUrl: "https://github.com/ohhyeongeun/spatial-econ-lab",
    license: "MIT",
    language: "HTML/JS",
    summary: "순수 JS 오프라인 계량경제학·공간통계 실험실 (OLS HC1 강건SE, 이중차분법 DiD, Sharp RDD, Global Moran's I & LISA).",
    communityTip: "정책·규제·이벤트 전후의 인과효과나 지역별 지표 군집성을 브라우저에서 바로 추정·시각화할 수 있습니다.",
    tags: ["계량경제", "OLS", "DiD", "RDD", "공간통계"]
  },
  {
    name: "Land Fiscal Sim",
    repoName: "land-fiscal-sim",
    category: "리서치",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/land-fiscal-sim/",
    repoUrl: "https://github.com/ohhyeongeun/land-fiscal-sim",
    license: "MIT",
    language: "HTML/JS",
    summary: "조세귀착·Harberger 초과부담·Henry George 토지보유세·지방재정자립도·KDI 예타 CBA 시뮬레이터.",
    communityTip: "세제 개편이나 보유세·사회기반시설 예타 이슈가 시장·부동산에 미치는 영향을 수식으로 직접 확인해 볼 수 있습니다.",
    tags: ["재정학", "조세귀착", "토지보유세", "CBA", "시뮬레이터"]
  },
  {
    name: "ACH Warning Desk",
    repoName: "ach-warning-desk",
    category: "리서치",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/ach-warning-desk/",
    repoUrl: "https://github.com/ohhyeongeun/ach-warning-desk",
    license: "MIT",
    language: "HTML/JS",
    summary: "경쟁가설분석(ACH)·Admiralty 6×6·조기경보(I&W)·ICD 203 베이지안 정보분석 오프라인 웹앱.",
    communityTip: "실적 발표·지정학·테마 이슈를 볼 때 확증편향을 줄이고 반증 근거 중심으로 매수/매도 가설을 검증하는 도구입니다.",
    tags: ["ACH", "베이지안", "조기경보", "가설검증", "지정학"]
  },
  {
    name: "Horizon CLA Studio",
    repoName: "horizon-cla-studio",
    category: "리서치",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/horizon-cla-studio/",
    repoUrl: "https://github.com/ohhyeongeun/horizon-cla-studio",
    license: "MIT",
    language: "HTML/JS",
    summary: "STEEP-G 호라이즌 스캐닝·CLA 인과계층분석·Schwartz 2×2 시나리오·교차영향 몬테카를로 전략예측 스튜디오.",
    communityTip: "금리·AI·에너지 같은 중장기 테마의 낙관/기준/비관 2×2 시나리오를 구조화해 대응 전략을 정리하기 좋습니다.",
    tags: ["시나리오", "몬테카를로", "미래예측", "전략"]
  },
  {
    name: "ecos-fiscal-research",
    repoName: "ecos-fiscal-research",
    category: "리서치",
    status: "저장소",
    liveUrl: "",
    repoUrl: "https://github.com/ohhyeongeun/ecos-fiscal-research",
    license: "MIT",
    language: "Python",
    summary: "한국은행 ECOS Open API 기반 금리-성장률(r-g) 동학, 안정화 기초재정수지(pb*), AR(1) 몬테카를로 국가채무 시뮬레이터.",
    communityTip: "국채 금리·성장률·재정건전성 등 매크로 투자의 핵심 지표를 한국은행 공식 API 기준으로 재현할 수 있습니다.",
    tags: ["한국은행", "ECOS", "금리", "매크로", "국가채무"]
  },
  {
    name: "korea-fiscal-model",
    repoName: "korea-fiscal-model",
    category: "리서치",
    status: "저장소",
    liveUrl: "",
    repoUrl: "https://github.com/ohhyeongeun/korea-fiscal-model",
    license: "Apache-2.0",
    language: "Python / Lean 4",
    summary: "대한민국 재정준칙·국민연금·저출생 정책 수치 근거와 핵심 동학식을 Lean 4 + Mathlib로 형식 검증한 연구 저장소.",
    communityTip: "국민연금·재정준칙 논쟁의 수리적 근거를 확인하고 장기 거시 리스크 배경지식을 쌓는 데 유용합니다.",
    tags: ["재정준칙", "국민연금", "Lean4", "거시경제"]
  },
  {
    name: "K-FAIR",
    repoName: "kfair",
    category: "보안·인프라",
    status: "저장소",
    liveUrl: "",
    repoUrl: "https://github.com/ohhyeongeun/kfair",
    license: "MIT",
    language: "Python",
    summary: "금융 AI 리스크 관리·거버넌스·Crosswalk·AI/ML-BOM·감사 및 이사회 KRI 오픈소스 플랫폼.",
    communityTip: "AI 트레이딩·금융 모델 도입 시 규제 대응과 모델 리스크 관리 체계를 살필 수 있는 레퍼런스입니다.",
    tags: ["금융AI", "리스크관리", "거버넌스", "RegTech"]
  },
  {
    name: "OpenCKKS Matrix Lab",
    repoName: "openckks-matrix-lab",
    category: "보안·인프라",
    status: "저장소",
    liveUrl: "",
    repoUrl: "https://github.com/ohhyeongeun/openckks-matrix-lab",
    license: "MIT",
    language: "Python / Lean 4",
    summary: "4세대 동형암호 CKKS 및 대각 SIMD 암호화 행렬곱 교육용 실습실 (Lean 4 대수 불변량 검증).",
    communityTip: "민감한 포트폴리오·금융 행렬 데이터를 복호화 없이 연산하는 프라이버시 보존 컴퓨팅 원리를 학습할 수 있습니다.",
    tags: ["CKKS", "동형암호", "보안", "행렬연산", "Lean4"]
  },
  {
    name: "DevNinja Services Dashboard",
    repoName: "devninja-services-dashboard",
    category: "외부 큐레이션",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/devninja-services-dashboard/",
    repoUrl: "https://github.com/ohhyeongeun/devninja-services-dashboard",
    license: "MIT",
    language: "JavaScript",
    summary: "외부 프로젝트(DevNinja) 공개 저장소 메타데이터 및 라이선스 현황 큐레이션 대시보드 (직접 개발 서비스 아님).",
    communityTip: "외부 공개 저장소 생태계의 라이선스·메타데이터 분포를 한눈에 훑어보는 큐레이션 보드입니다.",
    tags: ["외부큐레이션", "메타데이터", "라이선스", "대시보드"]
  },
  {
    name: "FinanceDataReader (Fork)",
    repoName: "FinanceDataReader",
    category: "외부 큐레이션",
    status: "저장소",
    liveUrl: "",
    repoUrl: "https://github.com/ohhyeongeun/FinanceDataReader",
    license: "MIT",
    language: "Python",
    summary: "국내외 금융·주가 데이터를 손쉽게 수집하는 인기 오픈소스 라이브러리 포크 (원작: FinanceData).",
    communityTip: "한국·미국 주식/지수/환율 시계열 수집에 가장 널리 쓰이는 파이썬 도구 포크입니다.",
    tags: ["외부포크", "데이터수집", "KRX", "Python"]
  },
  {
    name: "pykrx (Fork)",
    repoName: "pykrx",
    category: "외부 큐레이션",
    status: "저장소",
    liveUrl: "",
    repoUrl: "https://github.com/ohhyeongeun/pykrx",
    license: "원저작자 기준",
    language: "Python",
    summary: "KRX 한국거래소 주식·ETF·수급 정보 스크래핑 오픈소스 라이브러리 포크.",
    communityTip: "코스피·코스닥 종목별 OHLCV, 투자자별 수급, 펀더멘털 지표 수집 학습·기여용 포크입니다.",
    tags: ["외부포크", "KRX", "수급", "Python"]
  },
  {
    name: "yfinance (Fork)",
    repoName: "yfinance",
    category: "외부 큐레이션",
    status: "저장소",
    liveUrl: "",
    repoUrl: "https://github.com/ohhyeongeun/yfinance",
    license: "Apache-2.0",
    language: "Python",
    summary: "Yahoo Finance API 기반 글로벌 주가·재무 데이터 다운로드 라이브러리 포크.",
    communityTip: "미국·글로벌 종목 백테스트 데이터 로더로 많이 쓰이는 표준 오픈소스 포크입니다.",
    tags: ["외부포크", "미국주식", "YahooFinance", "Python"]
  },
  {
    name: "skfolio (Fork)",
    repoName: "skfolio",
    category: "외부 큐레이션",
    status: "저장소",
    liveUrl: "",
    repoUrl: "https://github.com/ohhyeongeun/skfolio",
    license: "BSD-3-Clause",
    language: "Python",
    summary: "scikit-learn 호환 포트폴리오 최적화 및 리스크 모델링 오픈소스 라이브러리 포크.",
    communityTip: "파이썬으로 체계적인 자산배분·교차검증 모델을 실험할 때 참고하기 좋은 라이브러리 포크입니다.",
    tags: ["외부포크", "자산배분", "최적화", "scikit-learn"]
  }
];

const state = {
  category: "전체",
  query: ""
};

const cardGrid = document.getElementById("card-grid");
const emptyState = document.getElementById("empty-state");
const visibleCount = document.getElementById("visible-count");
const searchInput = document.getElementById("search-input");
const filterBar = document.getElementById("filter-bar");
const resetBtn = document.getElementById("reset-filters");
const emptyResetBtn = document.getElementById("empty-reset");
const themeToggle = document.getElementById("theme-toggle");
const themeIcon = document.getElementById("theme-icon");
const toastEl = document.getElementById("toast");

let toastTimer = null;

function showToast(message) {
  toastEl.textContent = message;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 2200);
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getStatusClass(status) {
  if (status === "라이브") return "status-live";
  if (status === "Pages 설정 필요") return "status-pages";
  return "status-repo";
}

function updateStats() {
  const total = TOOLS.length;
  const live = TOOLS.filter((t) => t.status === "라이브").length;
  const repo = TOOLS.filter((t) => t.status !== "라이브").length;
  const curated = TOOLS.filter((t) => t.category === "외부 큐레이션").length;

  document.getElementById("stat-total").textContent = String(total);
  document.getElementById("stat-live").textContent = String(live);
  document.getElementById("stat-repo").textContent = String(repo);
  document.getElementById("stat-curated").textContent = String(curated);
}

function filterTools() {
  const q = state.query.trim().toLowerCase();
  return TOOLS.filter((tool) => {
    const matchCategory = state.category === "전체" || tool.category === state.category;
    if (!matchCategory) return false;
    if (!q) return true;
    const hay = [
      tool.name,
      tool.repoName,
      tool.category,
      tool.status,
      tool.license,
      tool.language,
      tool.summary,
      tool.communityTip,
      ...tool.tags
    ].join(" ").toLowerCase();
    return hay.includes(q);
  });
}

function renderCards() {
  const items = filterTools();
  visibleCount.textContent = String(items.length);

  if (items.length === 0) {
    cardGrid.innerHTML = "";
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;
  cardGrid.innerHTML = items.map((tool) => {
    const shareUrl = tool.liveUrl || tool.repoUrl;
    const liveButton = tool.liveUrl
      ? `<a class="primary-btn" href="${escapeHtml(tool.liveUrl)}" target="_blank" rel="noopener noreferrer">라이브 열기</a>`
      : "";
    const repoBtnClass = tool.liveUrl ? "secondary-btn" : "primary-btn";

    return `
      <article class="tool-card">
        <div class="card-head">
          <div class="card-title-wrap">
            <span class="card-category">${escapeHtml(tool.category)}</span>
            <h2 class="card-title">${escapeHtml(tool.name)}</h2>
          </div>
          <span class="status-badge ${getStatusClass(tool.status)}">${escapeHtml(tool.status)}</span>
        </div>

        <p class="card-summary">${escapeHtml(tool.summary)}</p>

        <p class="card-tip"><strong>주식 채널 활용:</strong> ${escapeHtml(tool.communityTip)}</p>

        <div class="card-meta">
          <span class="meta-pill">${escapeHtml(tool.license)}</span>
          <span class="meta-pill">${escapeHtml(tool.language)}</span>
        </div>

        <div class="card-actions">
          ${liveButton}
          <a class="${repoBtnClass}" href="${escapeHtml(tool.repoUrl)}" target="_blank" rel="noopener noreferrer">GitHub</a>
          <button class="copy-btn" type="button" data-copy="${escapeHtml(shareUrl)}" aria-label="${escapeHtml(tool.name)} 링크 복사">복사</button>
        </div>
      </article>
    `;
  }).join("");
}

function setCategory(category) {
  state.category = category;
  filterBar.querySelectorAll(".chip").forEach((chip) => {
    const active = chip.dataset.category === category;
    chip.classList.toggle("active", active);
    chip.setAttribute("aria-selected", active ? "true" : "false");
  });
  renderCards();
}

function resetFilters() {
  state.category = "전체";
  state.query = "";
  searchInput.value = "";
  setCategory("전체");
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeIcon.textContent = theme === "dark" ? "라이트" : "다크";
  try {
    localStorage.setItem("stock-tools-hub-theme", theme);
  } catch (_) {}
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem("stock-tools-hub-theme");
  } catch (_) {}
  if (saved === "dark" || saved === "light") {
    applyTheme(saved);
  } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    applyTheme("dark");
  } else {
    applyTheme("light");
  }
}

filterBar.addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  setCategory(chip.dataset.category);
});

searchInput.addEventListener("input", (e) => {
  state.query = e.target.value;
  renderCards();
});

resetBtn.addEventListener("click", resetFilters);
emptyResetBtn.addEventListener("click", resetFilters);

themeToggle.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
});

cardGrid.addEventListener("click", async (e) => {
  const btn = e.target.closest(".copy-btn");
  if (!btn) return;
  const url = btn.dataset.copy;
  try {
    await navigator.clipboard.writeText(url);
    showToast("링크를 복사했습니다.");
  } catch (_) {
    showToast("복사에 실패했습니다. 직접 주소를 열어주세요.");
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "/" && document.activeElement !== searchInput && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    searchInput.focus();
  }
});

initTheme();
updateStats();
renderCards();
