const TOOLS = [
  {
    slug: "equity-research-workbench",
    name: "기업 리서치 워크벤치 (산업·기업·PER·SOTP)",
    shortName: "기업 리서치 워크벤치",
    category: "리서치",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/stock-tools-hub/apps/equity-research-workbench/",
    repoUrl: "https://github.com/ohhyeongeun/stock-tools-hub/tree/main/apps/equity-research-workbench",
    license: "MIT",
    language: "HTML/JS",
    summary: "기업 분석 근거와 사업부 매출·손익 추정, PER·SOTP 및 세 가지 시나리오 비교.",
    tip: "공시와 가정의 출처를 직접 작성하고 계산 결과를 JSON/CSV로 저장합니다. 기본값은 가상입니다.",
    tags: ["기업분석", "PER", "SOTP", "민감도", "리서치"]
  },
  {
    slug: "open-terminal",
    name: "OPEN TERMINAL (오픈소스 금융 터미널)",
    shortName: "OPEN TERMINAL",
    category: "대시보드·시황",
    type: "live",
    status: "실시간",
    liveUrl: "https://ohhyeongeun.github.io/stock-tools-hub/apps/terminal/",
    repoUrl: "https://github.com/ohhyeongeun/stock-tools-hub/tree/main/apps/terminal",
    license: "MIT",
    language: "HTML/JS",
    summary: "블룸버그·로이터 터미널에서 영감을 받은 개인용 오픈소스 금융 터미널. 커맨드 바(>), 무료 실시간 API(ECB·Bybit·World Bank·심리지수), TradingView 차트·기술적 신호·기업개요, BIS 리서치 통합.",
    tip: "상단 커맨드 바(단축키 /)에 NVDA, 삼성전자, KRX:KOSPI, TVC:US10Y 또는 DCF/BOND/LEV 명령을 입력해 터미널처럼 조작하세요.",
    tags: ["블룸버그대체", "금융터미널", "실시간", "WorldBank", "BIS", "TradingView", "커맨드바"]
  },
  {
    slug: "bis-open-stack",
    name: "BIS · IMF · ECB · 국제결제 오픈 워크벤치",
    shortName: "BIS·IMF·국제결제",
    category: "리서치",
    type: "live",
    status: "실시간",
    liveUrl: "https://ohhyeongeun.github.io/stock-tools-hub/apps/bis-open-stack/",
    repoUrl: "https://github.com/ohhyeongeun/stock-tools-hub/tree/main/apps/bis-open-stack",
    license: "MIT (BIS/Apache-2.0/CC0/CC-BY)",
    language: "HTML/JS",
    summary: "BIS 오픈스택(gingado·BISTRO·Multisector·Pyxtrial·Nexus·pysdmx), ECB·World Bank 실시간 API, IMF DSA·SDR 바스켓 가치평가, ISO 20022(pacs.008)·IBAN·BIC·LEI 보안 로컬 검증기 통합 웹앱.",
    tip: "ECB·World Bank 공식 API를 프록시 없이 직접 호출하며, ISO 20022 XML 및 IBAN/BIC/LEI 검증은 외부 전송 없이 브라우저 메모리에서 안전하게 수행됩니다.",
    tags: ["BIS", "IMF", "ECB", "WorldBank", "ISO20022", "IBAN", "SWIFT", "SDR", "Pyxtrial", "Nexus", "gingado", "BISTRO"]
  },
  {
    slug: "live-market-desk",
    name: "글로벌 라이브 마켓 데스크 (실시간 시세·차트)",
    shortName: "글로벌 라이브 데스크",
    category: "대시보드·시황",
    type: "live",
    status: "실시간",
    liveUrl: "https://ohhyeongeun.github.io/stock-tools-hub/apps/live-market-desk/",
    repoUrl: "https://github.com/ohhyeongeun/stock-tools-hub/tree/main/apps/live-market-desk",
    license: "MIT",
    language: "HTML/JS",
    summary: "아시아(KRX·JPX·HKEX·SSE·TWSE·ASX·NZX)·유럽(STOXX·DAX·CAC·FTSE)·미국 지수 및 24h 무기한 선물(Bybit EWY·Toobit), ECB 실시간 환율, 거래소 개장 상태판 통합 데스크.",
    tip: "Bybit·ECB 공개 API 실시간 시세와 TradingView 인터랙티브 차트, 글로벌 중앙은행·거래소 원문 허브를 한 화면에서 즉시 확인합니다.",
    tags: ["실시간", "KOSPI", "니케이", "DAX", "EWY", "환율", "TradingView", "글로벌시황"]
  },
  {
    slug: "sql-screener",
    name: "SQL 금융 스크리너 · 데이터 무결성 검증",
    shortName: "SQL 스크리너",
    category: "퀀트·백테스트",
    type: "live",
    status: "라이브",
    liveUrl: "https://nasdaq100-lab.github.io/apps/sql-screener/",
    repoUrl: "https://github.com/Nasdaq100-lab/nasdaq100-lab.github.io/tree/main/apps/sql-screener",
    license: "MIT",
    language: "HTML/JS",
    summary: "eval 없는 브라우저 안전 SQL 엔진(SELECT/WHERE/ORDER BY/AVG)으로 한·미 멀티플과 내 CSV를 질의하고 결측·중복·극단치를 사전 감사합니다.",
    tip: "Quadratic·Koyfin·TIKR 스타일의 스크리닝을 브라우저 로컬에서 안전하게 실행하고 정제 CSV/JSON으로 저장합니다.",
    tags: ["SQL", "스크리너", "Quadratic", "Koyfin", "TIKR", "무결성", "CSV"]
  },
  {
    slug: "damodaran-dcf",
    name: "다모다란 DCF · WACC 밸류에이션",
    shortName: "다모다란 DCF",
    category: "계산기·툴킷",
    type: "live",
    status: "라이브",
    liveUrl: "https://nasdaq100-lab.github.io/apps/damodaran/",
    repoUrl: "https://github.com/Nasdaq100-lab/nasdaq100-lab.github.io/tree/main/apps/damodaran",
    license: "MIT",
    language: "HTML/JS",
    summary: "NYU Stern 다모다란 2단계 FCFF 적정주가, CRP 기반 WACC, 5×5 민감도 히트맵, Reverse DCF 시장 기대성장률 역산.",
    tip: "유료 AI 리서치의 밸류에이션 체크를 무료 오픈소스 DCF 모델로 직접 검증하고 Markdown 리포트로 저장합니다.",
    tags: ["다모다란", "DCF", "WACC", "밸류에이션", "ReverseDCF", "FCFF"]
  },
  {
    slug: "bond-curve-lab",
    name: "채권·금리 커브·듀레이션 랩",
    shortName: "채권·금리 커브",
    category: "퀀트·백테스트",
    type: "live",
    status: "라이브",
    liveUrl: "https://nasdaq100-lab.github.io/apps/bond-curve/",
    repoUrl: "https://github.com/Nasdaq100-lab/nasdaq100-lab.github.io/tree/main/apps/bond-curve",
    license: "MIT",
    language: "HTML/JS",
    summary: "QuantLib 스타일 채권 이론가, 수정 듀레이션·볼록성(Convexity)·DV01, 장단기 금리차(10Y-2Y) 수익률 곡선 시뮬레이터.",
    tip: "미국채 10년·TLT 초장기채·국고채 3년의 금리 충격(-200bp~+200bp) 가격 변화를 볼록성 곡선으로 확인합니다.",
    tags: ["채권", "QuantLib", "듀레이션", "볼록성", "금리커브", "TLT"]
  },
  {
    slug: "plaintext-ledger",
    name: "복식부기 플레인텍스트 원장",
    shortName: "복식부기 원장",
    category: "계산기·툴킷",
    type: "live",
    status: "라이브",
    liveUrl: "https://nasdaq100-lab.github.io/apps/ledger/",
    repoUrl: "https://github.com/Nasdaq100-lab/nasdaq100-lab.github.io/tree/main/apps/ledger",
    license: "MIT",
    language: "HTML/JS",
    summary: "GnuCash·Beancount 방식의 100% 브라우저 로컬 복식부기 자산관리·가계부(.beancount 표준 원장 내보내기 지원).",
    tip: "자산−부채=순자산과 저축률을 복식부기로 기록하고 Git 버전 관리 가능한 Beancount 텍스트 파일로 저장합니다.",
    tags: ["복식부기", "Beancount", "Ledger", "GnuCash", "가계부", "순자산"]
  },
  {
    slug: "nasdaq100-lab",
    name: "주식 실험실 (NASDAQ100 Lab · 16종)",
    shortName: "주식 실험실 (16종)",
    category: "퀀트·백테스트",
    type: "live",
    status: "라이브",
    liveUrl: "https://nasdaq100-lab.github.io/",
    repoUrl: "https://github.com/Nasdaq100-lab/nasdaq100-lab.github.io",
    license: "MIT",
    language: "HTML/JS",
    summary: "실제 지수(NASDAQ-100·S&P 500·KOSPI 200·SOX) 레버리지 ETF 백테스트, 2027 세법 조문 기반 절세 계좌 최적화, 옵션·거시 시뮬레이션 16종 무광고 통합 실험실.",
    tip: "별도 로그인·광고 없이 브라우저 로컬에서 실제 지수 백테스트와 2027 세법 기준 ISA·연금저축·IRP 최적 배분을 즉시 실험합니다.",
    tags: ["주식실험실", "레버리지", "백테스트", "절세", "ISA", "2027세법", "옵션", "16종"]
  },
  {
    slug: "financial-empire",
    name: "금융제국 (Financial Empire)",
    shortName: "금융제국 게임",
    category: "계산기·툴킷",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/apps/financial-empire/",
    repoUrl: "https://github.com/ohhyeongeun/ohhyeongeun.github.io/tree/main/apps/financial-empire",
    license: "MIT",
    language: "HTML/JS",
    summary: "한강 너머 금융가에서 작은 투자사로 시작해 자산 배분·리스크 관리·경영 판단으로 금융 제국을 키우는 시뮬레이션 게임.",
    tip: "시황 뉴스와 자산 배분, 레버리지·경영 의사결정을 게임 형태로 빠르게 체감합니다.",
    tags: ["금융제국", "경영게임", "자산배분", "시뮬레이션"]
  },
  {
    slug: "spx-0dte-quant-bot",
    name: "SPX 0DTE Quant Bot Lab",
    shortName: "SPX 0DTE 옵션 봇",
    category: "퀀트·백테스트",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/stock-tools-hub/apps/spx-0dte-quant-bot/",
    repoUrl: "https://github.com/ohhyeongeun/spx-0dte-quant-bot",
    license: "MIT",
    language: "Python / JS",
    summary: "비대칭 Student-t 팻테일·U자형 분산 시계·3단계 캐스케이드·이산 켈리·Calmar 튜너 기반 SPX/XSP/SPYM/BTC 0DTE 크레딧 스프레드 봇 (원 사양: 아카라이브 최하영).",
    tip: "SPX·XSP·개별주식(강제청산/배당락 차단)·BTC 프리셋으로 백테스트, 실시간 스프레드 가치평가·켈리 사이징, Calmar/Sharpe 파라미터 튜닝을 즉시 실행합니다.",
    cmd: "git clone https://github.com/ohhyeongeun/spx-0dte-quant-bot.git && cd spx-0dte-quant-bot && PYTHONPATH=src python -m spx_0dte_bot.cli demo",
    tags: ["옵션", "0DTE", "SPX", "XSP", "켈리", "크레딧스프레드", "Calmar", "최하영"]
  },
  {
    slug: "market12",
    name: "시장 12 (Market 12)",
    shortName: "시장 12 시뮬레이션",
    category: "계산기·툴킷",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/apps/market12/",
    repoUrl: "https://github.com/ohhyeongeun/cognitive-resource-project/tree/main/14-market12",
    license: "Apache-2.0",
    language: "JavaScript",
    summary: "가상의 1,000만 원으로 12개월 동안 자산 비중을 배분하며 분산과 위험을 체감하는 오프라인 투자 교육 시뮬레이터.",
    tip: "합성 시나리오 기반 자산 배분과 위험 지표를 계좌·주문 없이 브라우저에서 안전하게 실습합니다.",
    tags: ["자산배분", "투자교육", "시뮬레이션", "분산투자"]
  },
  {
    slug: "evidence-workbench",
    name: "공개자료 분석 작업대",
    shortName: "공개자료 ACH 작업대",
    category: "리서치",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/apps/evidence-workbench/",
    repoUrl: "https://github.com/ohhyeongeun/ohhyeongeun.github.io/tree/main/apps/evidence-workbench",
    license: "MIT",
    language: "JavaScript",
    summary: "출처·신뢰도·원출처 묶음 집계와 대안가설분석(ACH), 비율 비교 계산기를 제공하는 공개자료 리서치 작업대.",
    tip: "실적·거시·정책 이슈에서 동일 원출처 재보도 중복을 걸러내고 반증 근거 중심으로 가설을 비교합니다.",
    tags: ["ACH", "정보분석", "출처검증", "리서치"]
  },
  {
    slug: "stock-community-toolkit",
    name: "Stock Community Toolkit",
    shortName: "물타기·세금 툴킷",
    category: "계산기·툴킷",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/stock-community-toolkit/",
    repoUrl: "https://github.com/ohhyeongeun/stock-community-toolkit",
    license: "MIT",
    language: "HTML/JS",
    summary: "물타기 평단가·거래세/양도세·환율 민감도·손익비·수익 인증 카드 생성기 (100% 브라우저 실행).",
    tip: "주식 채널 글·댓글 작성 전 평단가 물타기, 세금, 환율 손익, 손익비 계산과 수익 인증 카드 제작을 즉시 실행합니다.",
    tags: ["물타기", "세금", "환율", "손익비", "인증카드"]
  },
  {
    slug: "quantscholar",
    name: "QuantScholar",
    shortName: "QuantScholar",
    category: "대시보드·시황",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/quantscholar/",
    repoUrl: "https://github.com/ohhyeongeun/quantscholar",
    license: "Apache-2.0",
    language: "JavaScript",
    summary: "공개 데이터 증시 대시보드와 교과서 금융 모형 엔진 (정적 웹, 무의존성).",
    tip: "별도 설치 없이 시황 지표와 CAPM·옵션 가격 등 금융 모형을 한 화면에서 확인·실습합니다.",
    tags: ["증시", "대시보드", "금융모형", "정적웹"]
  },
  {
    slug: "open-life-wealth-os",
    name: "Open Life Wealth OS",
    shortName: "Open Life Wealth OS",
    category: "대시보드·시황",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/open-life-wealth-os/",
    repoUrl: "https://github.com/ohhyeongeun/open-life-wealth-os",
    license: "MIT",
    language: "HTML/JS",
    summary: "로컬 우선 자산·생애자본 대시보드 (ETF 실부담비용, 5/25 리밸런싱, 런웨이 계산기, 데모 데이터 전용).",
    tip: "외부 서버 전송 없이 ETF 실부담비용 구조와 5/25 리밸런싱 밴드를 점검하는 템플릿입니다.",
    tags: ["ETF", "리밸런싱", "자산배분", "데모데이터"]
  },
  {
    slug: "life-observatory-kr",
    name: "Life Observatory KR",
    shortName: "Life Observatory KR",
    category: "대시보드·시황",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/life-observatory-kr/",
    repoUrl: "https://github.com/ohhyeongeun/life-observatory-kr",
    license: "MIT",
    language: "JavaScript",
    summary: "거시경제·자산·시간/계리·건강 통합 한국 거주자용 오픈소스 대시보드.",
    tip: "한국 거주 투자자 관점에서 거시 지표와 장기 자산·시간 관리를 한눈에 조망합니다.",
    tags: ["거시경제", "한국", "대시보드", "장기투자"]
  },
  {
    slug: "spatial-econ-lab",
    name: "Spatial Econ Lab",
    shortName: "Spatial Econ Lab",
    category: "리서치",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/spatial-econ-lab/",
    repoUrl: "https://github.com/ohhyeongeun/spatial-econ-lab",
    license: "MIT",
    language: "HTML/JS",
    summary: "계량경제·공간통계 오프라인 실험실 (OLS HC1, DiD, Sharp RDD, Moran's I & LISA).",
    tip: "정책·규제·이벤트 전후의 인과효과나 지역 지표 군집성을 브라우저에서 바로 추정합니다.",
    tags: ["계량경제", "OLS", "DiD", "RDD", "공간통계"]
  },
  {
    slug: "land-fiscal-sim",
    name: "Land Fiscal Sim",
    shortName: "Land Fiscal Sim",
    category: "리서치",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/land-fiscal-sim/",
    repoUrl: "https://github.com/ohhyeongeun/land-fiscal-sim",
    license: "MIT",
    language: "HTML/JS",
    summary: "조세귀착·Harberger 초과부담·토지보유세·지방재정자립도·KDI 예타 CBA 시뮬레이터.",
    tip: "세제 개편·보유세·예타 이슈가 시장 균형과 초과부담에 미치는 영향을 수식으로 확인합니다.",
    tags: ["재정학", "조세귀착", "토지보유세", "CBA"]
  },
  {
    slug: "ach-warning-desk",
    name: "ACH Warning Desk",
    shortName: "ACH Warning Desk",
    category: "리서치",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/ach-warning-desk/",
    repoUrl: "https://github.com/ohhyeongeun/ach-warning-desk",
    license: "MIT",
    language: "HTML/JS",
    summary: "경쟁가설분석(ACH)·Admiralty 6×6·조기경보(I&W)·베이지안 정보분석 웹앱.",
    tip: "실적·지정학·테마 뉴스를 반증 근거 중심으로 점검해 확증편향을 줄입니다.",
    tags: ["ACH", "베이지안", "조기경보", "지정학"]
  },
  {
    slug: "horizon-cla-studio",
    name: "Horizon CLA Studio",
    shortName: "Horizon CLA Studio",
    category: "리서치",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/horizon-cla-studio/",
    repoUrl: "https://github.com/ohhyeongeun/horizon-cla-studio",
    license: "MIT",
    language: "HTML/JS",
    summary: "STEEP-G 호라이즌 스캐닝·CLA·2×2 시나리오·교차영향 몬테카를로 전략예측 스튜디오.",
    tip: "금리·AI·에너지 등 중장기 테마의 낙관/기준/비관 시나리오를 구조화합니다.",
    tags: ["시나리오", "몬테카를로", "미래예측", "전략"]
  },
  {
    slug: "devninja-services-dashboard",
    name: "DevNinja Services Dashboard",
    shortName: "DevNinja 큐레이션",
    category: "외부 큐레이션",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/devninja-services-dashboard/",
    repoUrl: "https://github.com/ohhyeongeun/devninja-services-dashboard",
    license: "MIT",
    language: "JavaScript",
    summary: "외부 프로젝트(DevNinja) 공개 저장소 메타데이터 및 라이선스 현황 큐레이션 (직접 개발 아님).",
    tip: "외부 공개 저장소 생태계의 라이선스·메타데이터 분포를 한눈에 파악합니다.",
    tags: ["외부큐레이션", "메타데이터", "라이선스"]
  },
  {
    slug: "calibration-trainer-oss",
    name: "Calibration Trainer OSS",
    shortName: "캘리브레이션 훈련기",
    category: "계산기·툴킷",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/stock-tools-hub/apps/calibration-trainer-oss/",
    repoUrl: "https://github.com/ohhyeongeun/calibration-trainer-oss",
    license: "MIT",
    language: "Python",
    summary: "예측 확률 보정(Calibration) Murphy Brier 분해·ECE/MCE·log-loss 분석 Python CLI (테스트 포함).",
    tip: "\"상승 확률 80%\" 같은 과신 편향을 수치로 교정하고 판단 승률 감각을 훈련합니다.",
    cmd: "git clone https://github.com/ohhyeongeun/calibration-trainer-oss.git && cd calibration-trainer-oss && python3 calibration_metrics.py --help",
    tags: ["확률", "Brier", "캘리브레이션", "Python"]
  },
  {
    slug: "openquant-ai",
    name: "OpenQuant AI Studio",
    shortName: "OpenQuant AI",
    category: "퀀트·백테스트",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/stock-tools-hub/apps/openquant-ai/",
    repoUrl: "https://github.com/ohhyeongeun/openquant-ai",
    license: "MIT",
    language: "Python",
    summary: "팩터·ML/RL 알파·HRP/MVO/블랙-리터만·백테스트·HMM 국면·VaR/CVaR 통합 AI 퀀트 툴킷.",
    tip: "포트폴리오 최적화, 국면 탐지, 드리프트 모니터링을 직접 코드로 실험할 수 있습니다.",
    cmd: "git clone https://github.com/ohhyeongeun/openquant-ai.git && cd openquant-ai",
    tags: ["퀀트", "백테스트", "HRP", "VaR", "Python"]
  },
  {
    slug: "quantfactor-ai",
    name: "QuantFactor AI Studio",
    shortName: "QuantFactor AI",
    category: "퀀트·백테스트",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/stock-tools-hub/apps/quantfactor-ai/",
    repoUrl: "https://github.com/ohhyeongeun/quantfactor-ai",
    license: "MIT",
    language: "Python",
    summary: "10개 팩터 스타일·리스크 패리티·AI 로테이션·성과 귀속 분석 멀티팩터 엔진.",
    tip: "가치·모멘텀·퀄리티 등 10종 팩터 조합의 수익·리스크 기여도를 분해합니다.",
    cmd: "git clone https://github.com/ohhyeongeun/quantfactor-ai.git && cd quantfactor-ai",
    tags: ["멀티팩터", "스마트베타", "리스크패리티", "Python"]
  },
  {
    slug: "quant-portfolio-audit",
    name: "Quant Portfolio Audit",
    shortName: "포트폴리오 검수기",
    category: "퀀트·백테스트",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/stock-tools-hub/apps/quant-portfolio-audit/",
    repoUrl: "https://github.com/ohhyeongeun/quant-portfolio-audit",
    license: "Apache-2.0",
    language: "Python",
    summary: "NumPy 기반 포트폴리오 검수 CLI (CAGR·Sharpe·Sortino·MDD·VaR·walk-forward 백테스트·HTML/MD 리포트).",
    tip: "거래비용·회전율·집중도(HHI)를 반영해 내 포트폴리오 건강검진 리포트를 생성합니다.",
    cmd: "git clone https://github.com/ohhyeongeun/quant-portfolio-audit.git && cd quant-portfolio-audit && pip install .",
    tags: ["포트폴리오", "MDD", "Sharpe", "NumPy"]
  },
  {
    slug: "ecos-fiscal-research",
    name: "ECOS Fiscal Research Lab",
    shortName: "ECOS r−g 시뮬레이터",
    category: "리서치",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/stock-tools-hub/apps/ecos-fiscal-research/",
    repoUrl: "https://github.com/ohhyeongeun/ecos-fiscal-research",
    license: "MIT",
    language: "Python",
    summary: "한국은행 ECOS Open API 기반 금리-성장률(r-g) 동학, 안정화 기초재정수지(pb*), 국가채무 몬테카를로 시뮬레이터.",
    tip: "국채 금리·성장률·재정건전성 등 매크로 투자 핵심 지표를 공식 API 기준으로 재현합니다.",
    cmd: "git clone https://github.com/ohhyeongeun/ecos-fiscal-research.git && cd ecos-fiscal-research",
    tags: ["한국은행", "ECOS", "금리", "국가채무"]
  },
  {
    slug: "korea-fiscal-model",
    name: "Korea Fiscal Model Lab",
    shortName: "한국 재정·연금 모델",
    category: "리서치",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/stock-tools-hub/apps/korea-fiscal-model/",
    repoUrl: "https://github.com/ohhyeongeun/korea-fiscal-model",
    license: "Apache-2.0",
    language: "Python / Lean 4",
    summary: "대한민국 재정준칙·국민연금·저출생 정책 수치 근거 및 Lean 4 + Mathlib 형식 검증 모델.",
    tip: "국민연금·재정준칙 논쟁을 수식과 형식 검증으로 정확히 파악합니다.",
    cmd: "git clone https://github.com/ohhyeongeun/korea-fiscal-model.git && cd korea-fiscal-model",
    tags: ["재정준칙", "국민연금", "Lean4"]
  },
  {
    slug: "kfair",
    name: "K-FAIR RegTech Workbench",
    shortName: "K-FAIR 리스크",
    category: "보안·인프라",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/stock-tools-hub/apps/kfair/",
    repoUrl: "https://github.com/ohhyeongeun/kfair",
    license: "MIT",
    language: "Python",
    summary: "금융 AI 리스크 관리·거버넌스·AI/ML-BOM·감사 및 이사회 KRI 오픈소스 플랫폼.",
    tip: "AI 트레이딩·금융 모델 도입 시 규제 대응과 모델 리스크 관리 체계를 살필 수 있습니다.",
    cmd: "git clone https://github.com/ohhyeongeun/kfair.git && cd kfair",
    tags: ["금융AI", "리스크관리", "RegTech"]
  },
  {
    slug: "openckks-matrix-lab",
    name: "OpenCKKS Matrix Lab",
    shortName: "OpenCKKS 동형암호",
    category: "보안·인프라",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/stock-tools-hub/apps/openckks-matrix-lab/",
    repoUrl: "https://github.com/ohhyeongeun/openckks-matrix-lab",
    license: "MIT",
    language: "Python / Lean 4",
    summary: "4세대 동형암호 CKKS 및 대각 SIMD 암호화 행렬곱 교육용 실습실 (Lean 4 검증).",
    tip: "민감한 금융·포트폴리오 행렬을 복호화 없이 연산하는 프라이버시 보존 원리를 학습합니다.",
    cmd: "git clone https://github.com/ohhyeongeun/openckks-matrix-lab.git && cd openckks-matrix-lab",
    tags: ["CKKS", "동형암호", "보안", "Lean4"]
  },
  {
    slug: "us-fed-sim",
    name: "미연시 · 미국 연방 시뮬레이션",
    shortName: "미연시 (연준 시뮬)",
    category: "리서치",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/stock-tools-hub/apps/us-fed-sim/",
    repoUrl: "https://github.com/ohhyeongeun/stock-tools-hub/tree/main/apps/us-fed-sim",
    license: "MIT",
    language: "HTML/JS",
    summary: "16분기 연준 의장 시뮬레이션(비주얼 노벨 선택지) · MPR 5대 정책 준칙 · FRB/US·DSGE·HLW 모형 비교 · 12개 지역연은 SVG 지도.",
    tip: "금리·QE/QT·가이던스로 듀얼 맨데이트와 신뢰도를 지키며 연착륙 진엔딩에 도전하고, 5대 정책 준칙과 12개 지역연은 성향을 실시간 비교합니다.",
    tags: ["미연시", "연준", "FOMC", "테일러룰", "거시경제"]
  },
  {
    slug: "kr-policy-sim",
    name: "한국 경제정책 시뮬레이션 (한은 · 재정 · 금융위)",
    shortName: "한국 경제정책 시뮬",
    category: "리서치",
    type: "live",
    status: "라이브",
    liveUrl: "https://ohhyeongeun.github.io/stock-tools-hub/apps/kr-policy-sim/",
    repoUrl: "https://github.com/ohhyeongeun/stock-tools-hub/tree/main/apps/kr-policy-sim",
    license: "MIT",
    language: "HTML/JS",
    summary: "16분기 한국은행·기재부(재정)·금융위 3대 정책축 시뮬레이션 · 한국형 4대 테일러 준칙 · Domar r−g 동학 · 열린재정 Open API BYOK.",
    tip: "기준금리·외환·재정·스트레스 DSR을 조율해 연착륙에 도전하고, 열린재정 Open API(BYOK) 또는 로컬 Python 스니펫으로 재정 데이터를 조회합니다.",
    tags: ["한국은행", "재정정책", "금융위", "DSR", "열린재정", "거시경제"]
  },
  {
    slug: "financedatareader",
    name: "FinanceDataReader (Fork)",
    category: "외부 큐레이션",
    type: "code",
    status: "외부 포크",
    liveUrl: "",
    repoUrl: "https://github.com/ohhyeongeun/FinanceDataReader",
    license: "MIT",
    language: "Python",
    summary: "국내외 금융·주가 데이터를 수집하는 오픈소스 라이브러리 포크 (원작: FinanceData).",
    tip: "한국·미국 주식/지수/환율 시계열 수집에 가장 널리 쓰이는 파이썬 도구입니다.",
    cmd: "pip install finance-datareader",
    tags: ["외부포크", "KRX", "데이터수집", "Python"]
  },
  {
    slug: "pykrx",
    name: "pykrx (Fork)",
    category: "외부 큐레이션",
    type: "code",
    status: "외부 포크",
    liveUrl: "",
    repoUrl: "https://github.com/ohhyeongeun/pykrx",
    license: "원저작자 기준",
    language: "Python",
    summary: "KRX 한국거래소 주식·ETF·수급 정보 스크래핑 오픈소스 포크.",
    tip: "코스피·코스닥 종목별 OHLCV, 투자자별 수급, 펀더멘털 지표 수집 학습용 포크입니다.",
    cmd: "pip install pykrx",
    tags: ["외부포크", "KRX", "수급", "Python"]
  },
  {
    slug: "yfinance",
    name: "yfinance (Fork)",
    category: "외부 큐레이션",
    type: "code",
    status: "외부 포크",
    liveUrl: "",
    repoUrl: "https://github.com/ohhyeongeun/yfinance",
    license: "Apache-2.0",
    language: "Python",
    summary: "Yahoo Finance API 기반 글로벌 주가·재무 데이터 다운로드 라이브러리 포크.",
    tip: "미국·글로벌 종목 백테스트 데이터 로더 표준 오픈소스 포크입니다.",
    cmd: "pip install yfinance",
    tags: ["외부포크", "미국주식", "YahooFinance", "Python"]
  },
  {
    slug: "skfolio",
    name: "skfolio (Fork)",
    category: "외부 큐레이션",
    type: "code",
    status: "외부 포크",
    liveUrl: "",
    repoUrl: "https://github.com/ohhyeongeun/skfolio",
    license: "BSD-3-Clause",
    language: "Python",
    summary: "scikit-learn 호환 포트폴리오 최적화 및 리스크 모델링 라이브러리 포크.",
    tip: "파이썬으로 자산배분·교차검증 모델을 실험할 때 참고하기 좋은 라이브러리입니다.",
    cmd: "pip install skfolio",
    tags: ["외부포크", "자산배분", "최적화", "scikit-learn"]
  },
  {
    slug: "openbb-platform",
    name: "OpenBB Platform (오픈소스 금융 터미널)",
    category: "외부 큐레이션",
    type: "code",
    status: "오픈소스",
    liveUrl: "",
    repoUrl: "https://github.com/OpenBB-finance/OpenBB",
    license: "AGPL-3.0",
    language: "Python",
    summary: "주식·매크로·ETF·옵션·재무 데이터를 통합 조회하고 AI 에이전트와 연동하는 대표 오픈소스 투자 리서치 플랫폼.",
    tip: "유료 AI 리서치 구독을 보완·대체해 자체 데이터 파이프라인과 리서치 대시보드를 구축할 때 표준으로 활용됩니다.",
    cmd: "pip install openbb",
    tags: ["OpenBB", "리서치터미널", "AI금융", "Python"]
  },
  {
    slug: "fincept-terminal",
    name: "FinceptTerminal (핀셉트 터미널)",
    category: "외부 큐레이션",
    type: "code",
    status: "오픈소스",
    liveUrl: "",
    repoUrl: "https://github.com/Fincept-Corporation/FinceptTerminal",
    license: "MIT",
    language: "Python",
    summary: "터미널 기반 멀티에셋 시황·재무 분석·포트폴리오·퀀트 도구를 통합 제공하는 오픈소스 금융 워크벤치.",
    tip: "로컬 PC에서 블룸버그 스타일의 금융 데이터 탐색과 스크리닝 환경을 무료로 구축할 수 있습니다.",
    cmd: "pip install fincept-terminal",
    tags: ["Fincept", "핀셉트", "금융터미널", "오픈소스"]
  },
  {
    slug: "damodaran-datasets",
    name: "Damodaran NYU Stern 밸류에이션 데이터셋",
    category: "외부 큐레이션",
    type: "code",
    status: "공개 자료",
    liveUrl: "",
    repoUrl: "https://pages.stern.nyu.edu/~adamodar/",
    license: "Academic Open",
    language: "Excel / Data",
    summary: "다모다란 교수가 매년 공개하는 글로벌·국가별 ERP/CRP, 업종별 베타, 자본비용(WACC), DCF 스프레드시트 원본.",
    tip: "본 허브의 '다모다란 DCF · WACC 밸류에이션' 웹앱에 최신 업종 베타와 국가위험프리미엄을 넣어 교차 검증하세요.",
    cmd: "# 브라우저에서 pages.stern.nyu.edu/~adamodar/ 데이터셋 확인",
    tags: ["다모다란", "DCF", "ERP", "CRP", "밸류에이션"]
  },
  {
    slug: "gnucash-firefly-beancount",
    name: "GnuCash · Firefly III · Beancount (복식부기 회계)",
    category: "외부 큐레이션",
    type: "code",
    status: "오픈소스",
    liveUrl: "",
    repoUrl: "https://github.com/beancount/beancount",
    license: "GPL / AGPL",
    language: "Python / PHP / C",
    summary: "데스크톱 복식부기(GnuCash·HomeBank), 셀프호스팅 웹 가계부(Firefly III), Git 연동 텍스트 회계(Beancount/Ledger).",
    tip: "허브의 '복식부기 플레인텍스트 원장'에서 .beancount로 내보낸 파일을 Fava/Beancount로 그대로 이어서 관리할 수 있습니다.",
    cmd: "pip install beancount fava && fava stocklab-ledger.beancount",
    tags: ["GnuCash", "FireflyIII", "Beancount", "Ledger", "복식부기"]
  },
  {
    slug: "quantlib-ecosystem",
    name: "QuantLib (채권·파생·금리 커브 엔진)",
    category: "외부 큐레이션",
    type: "code",
    status: "오픈소스",
    liveUrl: "",
    repoUrl: "https://github.com/lballabio/QuantLib",
    license: "BSD-3-Clause",
    language: "C++ / Python",
    summary: "기관급 채권 가격결정, 금리 커브 부트스트래핑, 이색 옵션·스왑·리스크 산출용 C++/Python 표준 라이브러리.",
    tip: "브라우저 '채권·금리 커브 랩'으로 직관을 익힌 뒤 Python QuantLib으로 정밀 커브·파생 프라이싱을 확장하세요.",
    cmd: "pip install QuantLib",
    tags: ["QuantLib", "채권", "금리커브", "파생상품", "C++"]
  },
  {
    slug: "quant-backtest-engines",
    name: "VectorBT · Backtrader · NautilusTrader · Freqtrade",
    category: "외부 큐레이션",
    type: "code",
    status: "오픈소스",
    liveUrl: "",
    repoUrl: "https://github.com/nautechsystems/nautilus_trader",
    license: "LGPL / GPL / Apache",
    language: "Python / Rust",
    summary: "고속 벡터 백테스팅(VectorBT), 전략 검증(Backtrader), Rust 이벤트 기반 실거래 엔진(NautilusTrader·Freqtrade).",
    tip: "브라우저 백테스트에서 검증한 아이디어를 대용량 틱 데이터와 자동매매 실행 엔진으로 확장할 때 사용합니다.",
    cmd: "pip install vectorbt nautilus_trader",
    tags: ["VectorBT", "Backtrader", "NautilusTrader", "Freqtrade", "백테스트"]
  },
  {
    slug: "apache-fineract",
    name: "Apache Fineract / Mifos (코어 뱅킹 원장)",
    category: "외부 큐레이션",
    type: "code",
    status: "오픈소스",
    liveUrl: "",
    repoUrl: "https://github.com/apache/fineract",
    license: "Apache-2.0",
    language: "Java",
    summary: "계좌·대출·이자 계산·회계 원장 처리를 지원하는 아파치 재단 오픈소스 코어 뱅킹 플랫폼.",
    tip: "금융 인프라·원장 아키텍처와 여수신 백엔드 설계를 학습하거나 자체 핀테크 프로토타입을 구축할 때 참고합니다.",
    cmd: "git clone https://github.com/apache/fineract.git",
    tags: ["Fineract", "Mifos", "코어뱅킹", "원장", "Apache"]
  },
  {
    slug: "bis-open-research",
    name: "BIS 국제결제은행 오픈소스 (gingado · bistro · BIS R)",
    category: "외부 큐레이션",
    type: "code",
    status: "오픈소스",
    liveUrl: "",
    repoUrl: "https://github.com/bis-med-it/gingado",
    license: "Apache-2.0 / MIT",
    language: "Python / R",
    summary: "국제결제은행(BIS)의 경제·금융 머신러닝 라이브러리(gingado), 거시 시계열 예측 모델(bistro), 다국가 멀티섹터 모델 및 R 통계 수집 패키지(expersso/BIS).",
    tip: "BIS Data Portal(data.bis.org)의 정책금리·신용/GDP 갭·실질실효환율 데이터를 Python(gingado)이나 R(BIS)로 바로 불러와 거시 분석에 결합합니다.",
    cmd: "pip install gingado",
    tags: ["BIS", "국제결제은행", "gingado", "bistro", "거시경제", "Python", "R"]
  },
  {
    slug: "quantconnect-lean",
    name: "QuantConnect (LEAN 알고리즘 트레이딩 엔진)",
    category: "외부 큐레이션",
    type: "code",
    status: "오픈소스",
    liveUrl: "",
    repoUrl: "https://github.com/QuantConnect/Lean",
    license: "Apache-2.0",
    language: "C# / Python",
    summary: "기관급 이벤트 기반 백테스팅·실거래 알고리즘 트레이딩 오픈소스 엔진(LEAN CLI 지원).",
    tip: "브라우저에서 프로토타이핑한 전략을 틱·분봉 대용량 과거 데이터와 엄격한 슬리피지 모델로 재검증할 때 사용합니다.",
    cmd: "pip install lean && lean init",
    tags: ["QuantConnect", "LEAN", "백테스팅", "알고리즘트레이딩", "Python", "C#"]
  },
  {
    slug: "web-research-platforms",
    name: "Quadratic · Koyfin · Godel Terminal · TIKR",
    category: "외부 큐레이션",
    type: "code",
    status: "웹 플랫폼",
    liveUrl: "",
    repoUrl: "https://www.quadratichq.com/",
    license: "Freemium / OSS",
    language: "Web / SQL / Python",
    summary: "브라우저 SQL·Python 시트(Quadratic), 기관급 대시보드(Koyfin), 블룸버그 CLI 웹 터미널(Godel), 글로벌 펀더멘털·컨센서스(TIKR).",
    tip: "본 허브의 OPEN TERMINAL 및 SQL 금융 스크리너와 병행해 무료 티어 범위 내에서 글로벌 펀더멘털을 교차 확인하세요.",
    cmd: "# 웹 브라우저 접속: quadratichq.com / app.koyfin.com / app.godelterminal.com / tikr.com",
    tags: ["Quadratic", "Koyfin", "Godel", "TIKR", "블룸버그대체"]
  }
];

// Purpose is independent of the existing subject filters and saved app routes.
const researchApps = new Set(['spatial-econ-lab','land-fiscal-sim','ach-warning-desk','horizon-cla-studio','evidence-workbench','ecos-fiscal-research','korea-fiscal-model','calibration-trainer-oss','bis-open-stack']);
function matchesPurpose(tool, category) {
  if (category === '웹앱만') return tool.type === 'live';
  if (category === '가이드만') return tool.type === 'code';
  if (category === '연구 실습') return tool.type === 'live' && researchApps.has(tool.slug);
  if (category === '모의 게임') return ['market12','financial-empire','kr-policy-sim','us-fed-sim'].includes(tool.slug);
  return tool.category === category;
}
const LIVE_APPS = TOOLS.filter((t) => t.type === "live");
const CODE_TOOLS = TOOLS.filter((t) => t.type === "code");

const state = {
  homeCategory: "전체",
  homeQuery: "",
  guideCategory: "전체",
  guideQuery: "",
  activeSlug: null,
  focusMode: false
};

const appShell = document.getElementById("app-shell");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");
const sidebarClose = document.getElementById("sidebar-close");
const menuToggle = document.getElementById("menu-toggle");
const sidebarLiveList = document.getElementById("sidebar-live-list");

const topbarTitle = document.getElementById("topbar-title");
const topbarBadge = document.getElementById("topbar-badge");
const appToolbar = document.getElementById("app-toolbar");
const defaultToolbar = document.getElementById("default-toolbar");
const btnReloadApp = document.getElementById("btn-reload-app");
const btnFocusToggle = document.getElementById("btn-focus-toggle");
const btnCopyApp = document.getElementById("btn-copy-app");
const btnOpenExternal = document.getElementById("btn-open-external");
const btnOpenGithub = document.getElementById("btn-open-github");

const viewHome = document.getElementById("view-home");
const viewApp = document.getElementById("view-app");
const viewGuide = document.getElementById("view-guide");

const appIframe = document.getElementById("app-iframe");
const frameLoading = document.getElementById("frame-loading");
const frameLoadingText = document.getElementById("frame-loading-text");
const frameFallback = document.getElementById("frame-fallback");
const fallbackRetry = document.getElementById("fallback-retry");
const fallbackOpen = document.getElementById("fallback-open");
const fallbackGithub = document.getElementById("fallback-github");

const homeSearch = document.getElementById("home-search");
const homeFilters = document.getElementById("home-filters");
const homeGrid = document.getElementById("home-grid");
const homeVisibleCount = document.getElementById("home-visible-count");
const homeReset = document.getElementById("home-reset");
const homeEmpty = document.getElementById("home-empty");
const homeEmptyReset = document.getElementById("home-empty-reset");

const recentSection = document.getElementById("recent-section");
const recentList = document.getElementById("recent-list");
const clearRecentBtn = document.getElementById("clear-recent");

const guideSearch = document.getElementById("guide-search");
const guideFilters = document.getElementById("guide-filters");
const guideGrid = document.getElementById("guide-grid");
const guideVisibleCount = document.getElementById("guide-visible-count");
const guideEmpty = document.getElementById("guide-empty");

const topbarThemeToggle = document.getElementById("topbar-theme-toggle");
const sidebarThemeToggle = document.getElementById("sidebar-theme-toggle");
const toastEl = document.getElementById("toast");

let toastTimer = null;
let loadTimer = null;

function esc(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function safeUrl(url) {
  try {
    const parsed = new URL(String(url || ""), location.href);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") return parsed.href;
  } catch (_) {}
  return "#";
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 2200);
}

async function copyText(text, okMsg = "복사했습니다.") {
  try {
    await navigator.clipboard.writeText(text);
    showToast(okMsg);
  } catch (_) {
    showToast("복사에 실패했습니다.");
  }
}

/* Theme */
function syncIframeTheme(theme) {
  try {
    if (appIframe && appIframe.contentWindow) {
      appIframe.contentWindow.postMessage({ type: "hub-theme", theme }, "*");
    }
  } catch (_) {}
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const label = theme === "dark" ? "라이트" : "다크";
  topbarThemeToggle.textContent = label;
  sidebarThemeToggle.textContent = label;
  syncIframeTheme(theme);
  try {
    localStorage.setItem("stock-hub-theme", theme);
  } catch (_) {}
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem("stock-hub-theme");
  } catch (_) {}
  if (saved === "dark" || saved === "light") {
    applyTheme(saved);
  } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    applyTheme("dark");
  } else {
    applyTheme("light");
  }
}

/* Recent Apps */
function getRecent() {
  try {
    const raw = JSON.parse(localStorage.getItem("stock-hub-recent") || "[]");
    return Array.isArray(raw) ? raw.filter((s) => LIVE_APPS.some((a) => a.slug === s)) : [];
  } catch (_) {
    return [];
  }
}

function pushRecent(slug) {
  const next = [slug, ...getRecent().filter((s) => s !== slug)].slice(0, 5);
  try {
    localStorage.setItem("stock-hub-recent", JSON.stringify(next));
  } catch (_) {}
  renderRecent();
}

function renderRecent() {
  const list = getRecent();
  if (!list.length) {
    recentSection.hidden = true;
    return;
  }
  recentSection.hidden = false;
  recentList.innerHTML = list.map((slug) => {
    const app = LIVE_APPS.find((a) => a.slug === slug);
    return `<button class="recent-chip" type="button" data-open-app="${esc(app.slug)}">${esc(app.shortName || app.name)}</button>`;
  }).join("");
}

/* Sidebar */
function buildSidebar() {
  document.getElementById("nav-live-count").textContent = String(LIVE_APPS.length);
  document.getElementById("nav-guide-count").textContent = String(CODE_TOOLS.length);

  sidebarLiveList.innerHTML = LIVE_APPS.map((app) => {
    const dotClass = app.category === "외부 큐레이션" ? "nav-dot curated-dot" : "nav-dot";
    return `
      <a href="#app/${esc(app.slug)}" class="nav-item" data-nav="app/${esc(app.slug)}">
        <span class="${dotClass}" aria-hidden="true"></span>
        <span class="nav-label">${esc(app.shortName || app.name)}</span>
      </a>
    `;
  }).join("");
}

function setActiveNav(key) {
  document.querySelectorAll(".sidebar .nav-item").forEach((el) => {
    el.classList.toggle("active", el.dataset.nav === key);
  });
}

function closeDrawer() {
  appShell.classList.remove("drawer-open");
  menuToggle.setAttribute("aria-expanded", "false");
  sidebarBackdrop.hidden = true;
}

function openDrawer() {
  appShell.classList.add("drawer-open");
  menuToggle.setAttribute("aria-expanded", "true");
  sidebarBackdrop.hidden = false;
}

/* Stats */
function updateStats() {
  document.getElementById("stat-total").textContent = String(TOOLS.length);
  document.getElementById("stat-live").textContent = String(LIVE_APPS.length);
  document.getElementById("stat-code").textContent = String(CODE_TOOLS.length);
  document.getElementById("stat-curated").textContent = String(TOOLS.filter((t) => t.category === "외부 큐레이션").length);
}

/* Favorites (Pinned) */
function getPinned() {
  try {
    const raw = JSON.parse(localStorage.getItem("stock-hub-pinned") || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch (_) {
    return [];
  }
}

function togglePin(slug) {
  const cur = getPinned();
  const exists = cur.includes(slug);
  const next = exists ? cur.filter((s) => s !== slug) : [slug, ...cur];
  try {
    localStorage.setItem("stock-hub-pinned", JSON.stringify(next));
  } catch (_) {}
  renderHome();
  showToast(exists ? "즐겨찾기에서 해제했습니다." : "즐겨찾기에 고정했습니다.");
}

/* Home Render */
function renderHome() {
  const q = state.homeQuery.trim().toLowerCase();
  const pinned = getPinned();
  const items = TOOLS.filter((t) => {
    const catOk =
      state.homeCategory === "전체" ||
      (state.homeCategory === "즐겨찾기" ? pinned.includes(t.slug) : matchesPurpose(t, state.homeCategory));
    if (!catOk) return false;
    if (!q) return true;
    const hay = [t.name, t.slug, t.category, t.status, t.license, t.language, t.summary, t.tip, ...t.tags].join(" ").toLowerCase();
    return hay.includes(q);
  });

  homeVisibleCount.textContent = String(items.length);
  if (!items.length) {
    homeGrid.innerHTML = "";
    homeEmpty.hidden = false;
    return;
  }
  homeEmpty.hidden = true;
  homeGrid.innerHTML = items.map((t) => {
    const isLive = t.type === "live";
    const isPinned = pinned.includes(t.slug);
    const statusClass = isLive ? "status-live" : (t.status === "외부 포크" ? "status-pages" : "status-repo");
    const primaryBtn = isLive
      ? `<button class="primary-btn" type="button" data-open-app="${esc(t.slug)}">여기서 실행</button>`
      : `<button class="primary-btn" type="button" data-open-guide="1">설치·실행 가이드</button>`;
    return `
      <article class="tool-card">
        <div class="card-head">
          <div class="card-title-wrap">
            <span class="card-category">${isLive ? "웹앱" : "가이드"} · ${esc(t.category)}</span>
            <h3 class="card-title">${esc(t.name)}</h3>
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            <button class="pin-btn ${isPinned ? "pinned" : ""}" type="button" data-pin-slug="${esc(t.slug)}" aria-label="즐겨찾기 고정" title="즐겨찾기 고정">${isPinned ? "★" : "☆"}</button>
            <span class="status-badge ${statusClass}">${esc(t.status)}</span>
          </div>
        </div>
        <p class="card-summary">${esc(t.summary)}</p>
        <p class="card-tip"><strong>활용:</strong> ${esc(t.tip)}</p>
        <div class="card-meta">
          <span class="meta-pill">${esc(t.license)}</span>
          <span class="meta-pill">${esc(t.language)}</span>
        </div>
        <div class="card-actions">
          ${primaryBtn}
          <a class="secondary-btn" href="${esc(safeUrl(t.repoUrl))}" target="_blank" rel="noopener noreferrer">GitHub</a>
        </div>
      </article>
    `;
  }).join("");
}

/* Guide Render */
function renderGuide() {
  const q = state.guideQuery.trim().toLowerCase();
  const items = CODE_TOOLS.filter((t) => {
    const catOk = state.guideCategory === "전체" || t.category === state.guideCategory;
    if (!catOk) return false;
    if (!q) return true;
    const hay = [t.name, t.slug, t.category, t.license, t.language, t.summary, t.tip, t.cmd || "", ...t.tags].join(" ").toLowerCase();
    return hay.includes(q);
  });

  guideVisibleCount.textContent = String(items.length);
  if (!items.length) {
    guideGrid.innerHTML = "";
    guideEmpty.hidden = false;
    return;
  }
  guideEmpty.hidden = true;
  guideGrid.innerHTML = items.map((t) => `
    <article class="guide-card">
      <div class="card-head">
        <div class="card-title-wrap">
          <span class="card-category">${esc(t.category)}</span>
          <h3 class="card-title">${esc(t.name)}</h3>
        </div>
        <span class="status-badge ${t.status === "외부 포크" ? "status-pages" : "status-repo"}">${esc(t.status)}</span>
      </div>
      <p class="card-summary">${esc(t.summary)}</p>
      <p class="card-tip"><strong>활용:</strong> ${esc(t.tip)}</p>
      <div class="cmd-box">
        <code class="cmd-text">${esc(t.cmd)}</code>
        <button class="cmd-copy" type="button" data-copy-cmd="${esc(t.cmd)}">복사</button>
      </div>
      <div class="card-meta">
        <span class="meta-pill">${esc(t.license)}</span>
        <span class="meta-pill">${esc(t.language)}</span>
      </div>
      <div class="card-actions">
        <a class="primary-btn" href="${esc(safeUrl(t.repoUrl))}" target="_blank" rel="noopener noreferrer">GitHub 저장소 열기</a>
        <button class="secondary-btn" type="button" data-copy-cmd="${esc(t.repoUrl)}">URL 복사</button>
      </div>
    </article>
  `).join("");
}

/* App Frame Loading */
function loadEmbeddedApp(app) {
  state.activeSlug = app.slug;
  topbarTitle.textContent = app.name;
  topbarBadge.hidden = false;
  appToolbar.hidden = false;
  defaultToolbar.hidden = true;

  const liveHref = safeUrl(app.liveUrl);
  const repoHref = safeUrl(app.repoUrl);
  btnOpenExternal.href = liveHref;
  btnOpenGithub.href = repoHref;
  fallbackOpen.href = liveHref;
  fallbackGithub.href = repoHref;

  frameFallback.hidden = true;
  frameLoading.hidden = false;
  frameLoadingText.textContent = `${app.name} 불러오는 중...`;
  appIframe.title = app.name;

  clearTimeout(loadTimer);
  loadTimer = setTimeout(() => {
    if (!frameLoading.hidden) {
      frameLoading.hidden = true;
      frameFallback.hidden = false;
    }
  }, 12000);

  const isLocalHost = location.hostname === "localhost" || location.hostname === "127.0.0.1";
  const isHubHosted = liveHref.startsWith("https://ohhyeongeun.github.io/stock-tools-hub/apps/");
  const frameSrc = (isLocalHost && isHubHosted) ? `apps/${encodeURIComponent(app.slug)}/index.html` : liveHref;

  if (appIframe.dataset.loadedSlug !== app.slug) {
    appIframe.dataset.loadedSlug = app.slug;
    appIframe.src = frameSrc;
  } else {
    frameLoading.hidden = true;
    clearTimeout(loadTimer);
  }

  pushRecent(app.slug);
}

appIframe.addEventListener("load", () => {
  clearTimeout(loadTimer);
  frameLoading.hidden = true;
  frameFallback.hidden = true;
  syncIframeTheme(document.documentElement.getAttribute("data-theme") || "light");
});

appIframe.addEventListener("error", () => {
  clearTimeout(loadTimer);
  frameLoading.hidden = true;
  frameFallback.hidden = false;
});

/* Hash Router */
function route() {
  const hash = (location.hash || "#home").replace(/^#/, "");
  closeDrawer();

  if (hash.startsWith("app/")) {
    const slug = hash.slice(4);
    const app = LIVE_APPS.find((a) => a.slug === slug);
    if (app) {
      document.body.classList.add("mode-app");
      viewHome.hidden = true;
      viewGuide.hidden = true;
      viewApp.hidden = false;
      setActiveNav(`app/${app.slug}`);
      loadEmbeddedApp(app);
      return;
    }
  }

  document.body.classList.remove("mode-app");
  appShell.classList.remove("focus-mode");
  state.focusMode = false;
  btnFocusToggle.textContent = "전체화면";
  topbarBadge.hidden = true;
  appToolbar.hidden = true;
  defaultToolbar.hidden = false;
  viewApp.hidden = true;

  if (hash === "guide") {
    viewHome.hidden = true;
    viewGuide.hidden = false;
    topbarTitle.textContent = "퀀트·코드·포크 가이드";
    setActiveNav("guide");
    return;
  }

  viewGuide.hidden = true;
  viewHome.hidden = false;
  topbarTitle.textContent = "홈 · 허브 개요";
  setActiveNav("home");
}

/* Events */
window.addEventListener("hashchange", route);

menuToggle.addEventListener("click", () => {
  if (appShell.classList.contains("focus-mode")) {
    state.focusMode = false;
    appShell.classList.remove("focus-mode");
    btnFocusToggle.textContent = "전체화면";
    return;
  }
  if (appShell.classList.contains("drawer-open")) closeDrawer();
  else openDrawer();
});

sidebarClose.addEventListener("click", closeDrawer);
sidebarBackdrop.addEventListener("click", closeDrawer);

btnReloadApp.addEventListener("click", () => {
  if (!state.activeSlug) return;
  const app = LIVE_APPS.find((a) => a.slug === state.activeSlug);
  if (!app) return;
  appIframe.dataset.loadedSlug = "";
  loadEmbeddedApp(app);
});

fallbackRetry.addEventListener("click", () => {
  if (!state.activeSlug) return;
  const app = LIVE_APPS.find((a) => a.slug === state.activeSlug);
  if (!app) return;
  appIframe.dataset.loadedSlug = "";
  loadEmbeddedApp(app);
});

btnFocusToggle.addEventListener("click", () => {
  state.focusMode = !state.focusMode;
  appShell.classList.toggle("focus-mode", state.focusMode);
  btnFocusToggle.textContent = state.focusMode ? "메뉴 보이기" : "전체화면";
});

btnCopyApp.addEventListener("click", () => {
  const app = LIVE_APPS.find((a) => a.slug === state.activeSlug);
  if (!app) return;
  copyText(app.liveUrl, "앱 URL을 복사했습니다.");
});

[topbarThemeToggle, sidebarThemeToggle].forEach((btn) => {
  btn.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    applyTheme(cur === "dark" ? "light" : "dark");
  });
});

homeSearch.addEventListener("input", (e) => {
  state.homeQuery = e.target.value;
  renderHome();
});

homeFilters.addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  state.homeCategory = chip.dataset.category;
  homeFilters.querySelectorAll(".chip").forEach((c) => {
    const active = c === chip;
    c.classList.toggle("active", active);
    c.setAttribute("aria-selected", active ? "true" : "false");
  });
  renderHome();
});

function resetHome() {
  state.homeCategory = "전체";
  state.homeQuery = "";
  homeSearch.value = "";
  homeFilters.querySelectorAll(".chip").forEach((c) => {
    const active = c.dataset.category === "전체";
    c.classList.toggle("active", active);
    c.setAttribute("aria-selected", active ? "true" : "false");
  });
  renderHome();
}

homeReset.addEventListener("click", resetHome);
homeEmptyReset.addEventListener("click", resetHome);

guideSearch.addEventListener("input", (e) => {
  state.guideQuery = e.target.value;
  renderGuide();
});

guideFilters.addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  state.guideCategory = chip.dataset.guideCategory;
  guideFilters.querySelectorAll(".chip").forEach((c) => {
    const active = c === chip;
    c.classList.toggle("active", active);
    c.setAttribute("aria-selected", active ? "true" : "false");
  });
  renderGuide();
});

clearRecentBtn.addEventListener("click", () => {
  try {
    localStorage.removeItem("stock-hub-recent");
  } catch (_) {}
  renderRecent();
  showToast("최근 기록을 비웠습니다.");
});

document.addEventListener("click", (e) => {
  const pinBtn = e.target.closest("[data-pin-slug]");
  if (pinBtn) {
    togglePin(pinBtn.dataset.pinSlug);
    return;
  }
  const openAppBtn = e.target.closest("[data-open-app]");
  if (openAppBtn) {
    location.hash = `#app/${openAppBtn.dataset.openApp}`;
    return;
  }
  const openGuideBtn = e.target.closest("[data-open-guide]");
  if (openGuideBtn) {
    location.hash = "#guide";
    return;
  }
  const copyBtn = e.target.closest("[data-copy-cmd]");
  if (copyBtn) {
    copyText(copyBtn.dataset.copyCmd, "클립보드에 복사했습니다.");
  }
});

const btnPrevApp = document.getElementById("btn-prev-app");
const btnNextApp = document.getElementById("btn-next-app");

function switchAdjacentApp(delta) {
  if (!state.activeSlug || !LIVE_APPS.length) return;
  const idx = LIVE_APPS.findIndex((a) => a.slug === state.activeSlug);
  if (idx < 0) return;
  const nextIdx = (idx + delta + LIVE_APPS.length) % LIVE_APPS.length;
  location.hash = `#app/${LIVE_APPS[nextIdx].slug}`;
}

if (btnPrevApp) btnPrevApp.addEventListener("click", () => switchAdjacentApp(-1));
if (btnNextApp) btnNextApp.addEventListener("click", () => switchAdjacentApp(1));

const cmdBackdrop = document.getElementById("cmd-backdrop");
const cmdInput = document.getElementById("cmd-input");
const cmdList = document.getElementById("cmd-list");
const cmdClose = document.getElementById("cmd-close");
const btnOpenCmd = document.getElementById("btn-open-cmd");
let cmdIndex = 0;
let cmdMatches = [];

function renderCmdPalette() {
  if (!cmdList || !cmdInput) return;
  const q = cmdInput.value.trim().toLowerCase();
  cmdMatches = TOOLS.filter((t) => {
    if (!q) return true;
    return [t.name, t.shortName || "", t.slug, t.category, t.summary, ...t.tags].join(" ").toLowerCase().includes(q);
  });
  cmdIndex = Math.min(cmdIndex, Math.max(0, cmdMatches.length - 1));
  cmdList.innerHTML = cmdMatches.length
    ? cmdMatches.map((t, i) => `
        <button class="cmd-item ${i === cmdIndex ? "active" : ""}" type="button" data-cmd-idx="${i}" role="option" aria-selected="${i === cmdIndex}">
          <span>
            <span class="cmd-item-title">${esc(t.name)}</span>
            <span class="cmd-item-sub">${esc(t.summary)}</span>
          </span>
          <span class="cmd-item-cat">${esc(t.type === "live" ? "내장 실행" : "가이드")} · ${esc(t.category)}</span>
        </button>
      `).join("")
    : `<p style="padding:14px;text-align:center;color:var(--text-soft);font-size:0.85rem;">일치하는 도구가 없습니다.</p>`;
}

function openCmdPalette() {
  if (!cmdBackdrop || !cmdInput) return;
  cmdBackdrop.hidden = false;
  cmdInput.value = "";
  cmdIndex = 0;
  renderCmdPalette();
  cmdInput.focus();
}

function closeCmdPalette() {
  if (cmdBackdrop) cmdBackdrop.hidden = true;
}

function launchCmdItem(t) {
  if (!t) return;
  closeCmdPalette();
  location.hash = t.type === "live" ? `#app/${t.slug}` : "#guide";
}

if (btnOpenCmd) btnOpenCmd.addEventListener("click", openCmdPalette);
if (cmdClose) cmdClose.addEventListener("click", closeCmdPalette);
if (cmdBackdrop) {
  cmdBackdrop.addEventListener("click", (e) => {
    if (e.target === cmdBackdrop) closeCmdPalette();
  });
}
if (cmdInput) {
  cmdInput.addEventListener("input", () => { cmdIndex = 0; renderCmdPalette(); });
  cmdInput.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (cmdMatches.length) { cmdIndex = (cmdIndex + 1) % cmdMatches.length; renderCmdPalette(); }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (cmdMatches.length) { cmdIndex = (cmdIndex - 1 + cmdMatches.length) % cmdMatches.length; renderCmdPalette(); }
    } else if (e.key === "Enter") {
      e.preventDefault();
      launchCmdItem(cmdMatches[cmdIndex]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeCmdPalette();
    }
  });
}
if (cmdList) {
  cmdList.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cmd-idx]");
    if (btn) launchCmdItem(cmdMatches[Number(btn.dataset.cmdIdx)]);
  });
}

document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (cmdBackdrop && !cmdBackdrop.hidden) closeCmdPalette();
    else openCmdPalette();
    return;
  }
  const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
  const isTyping = tag === "input" || tag === "textarea" || tag === "select";
  if (e.key === "/" && !isTyping && !viewHome.hidden) {
    e.preventDefault();
    homeSearch.focus();
    homeSearch.select();
  } else if (e.key === "Escape") {
    if (cmdBackdrop && !cmdBackdrop.hidden) {
      closeCmdPalette();
    } else if (state.focusMode) {
      state.focusMode = false;
      appShell.classList.remove("focus-mode");
      btnFocusToggle.textContent = "전체화면";
    } else if (!viewHome.hidden && (state.homeQuery || state.homeCategory !== "전체")) {
      resetHome();
    }
  } else if (e.altKey && !viewApp.hidden && (e.key === "[" || e.key === "]")) {
    e.preventDefault();
    switchAdjacentApp(e.key === "]" ? 1 : -1);
  }
});

initTheme();
buildSidebar();
updateStats();
renderRecent();
renderHome();
renderGuide();
route();
