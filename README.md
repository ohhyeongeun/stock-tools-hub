# 주식·퀀트 통합 워크스페이스 (stock-tools-hub)

`ohhyeongeun` 계정의 공개(Public) 저장소 중 **라이브 웹앱 19개**(기존 독립 GitHub Pages 9개 + 허브 내장 `apps/<slug>/` 인터랙티브 웹앱 10개)를 하나의 사이트 안에서 바로 실행하고, 브라우저 CORS·로컬 Python 생태계 의존성 때문에 CLI 실행이 필요한 **외부 포크 4개**의 설치·실행 가이드를 함께 제공하는 통합 워크스페이스입니다.

> **투자 유의사항:** 투자 권유·자문 아님, 교육·참고용 공개 도구 모음. 모든 계산 및 시뮬레이션 결과는 입력 가정에 기반하며 미래 수익을 보장하지 않습니다.

## 통합 구성 (총 23개)

- **홈 (`#home`)**: 전체 23개 공개 도구 개요, 실시간 검색, 카테고리 필터, 최근 열어본 앱 기록
- **내장 라이브 웹앱 — 기존 독립 GitHub Pages (9개)**:
  1. `stock-community-toolkit` — 물타기·세금·환율·손익비·인증 카드 툴킷
  2. `quantscholar` — 공개 데이터 증시 대시보드 & 금융 모형 엔진
  3. `open-life-wealth-os` — ETF 실부담비용·5/25 리밸런싱·런웨이 대시보드 (데모 데이터 전용)
  4. `life-observatory-kr` — 한국 거주자용 거시·자산·시간 통합 대시보드
  5. `spatial-econ-lab` — 계량경제·공간통계 실험실
  6. `land-fiscal-sim` — 조세귀착·토지보유세·예타 CBA 시뮬레이터
  7. `ach-warning-desk` — 경쟁가설분석(ACH)·조기경보·베이지안 분석
  8. `horizon-cla-studio` — 2×2 시나리오·교차영향 몬테카를로 전략예측
  9. `devninja-services-dashboard` — 외부 공개 저장소(DevNinja) 메타데이터 큐레이션
- **내장 라이브 웹앱 — 허브 호스팅 `apps/<slug>/` (10개, 신규)**:
  10. `calibration-trainer-oss` — 예측·판단 교정 훈련기 (Murphy Brier 3분해·ECE/MCE·온도 스케일링·JSON/CSV)
  11. `openquant-ai` — 6전략 백테스트(CSV/합성 데모)·위기 스트레스 테스트·한/영 금융 뉴스 감성 분석
  12. `quantfactor-ai` — 10대 팩터 스타일(50개 시그널)·국면 프리셋·멀티팩터 스크리너
  13. `quant-portfolio-audit` — 포트폴리오 검수·최적화(최소분산/ERC/최대샤프)·상관행렬·Markdown 리포트
  14. `ecos-fiscal-research` — 한국은행 ECOS `r−g` 동학·`pb*` 매트릭스·AR(1) 몬테카를로 국가채무 팬차트
  15. `korea-fiscal-model` — 재정준칙·국민연금 기금/PAYG·Aaron 조건·Lean 4 6대 정리 탐색기
  16. `kfair` — 금융 AI 100점 정량 리스크 스코어링·1선/2선 캘리브레이션·5×6 매트릭스·크로스워크
  17. `openckks-matrix-lab` — CKKS 원소별 vs 대각 SIMD 행렬곱 벤치마크·2차 활성화 근사 오차 시각화
  18. `us-fed-sim` — 미연시 · 미국 연방 시뮬레이션 (16분기 FOMC 비주얼 노벨·MPR 5대 준칙·FRB/US·DSGE·HLW 비교·12개 연은 SVG 지도)
  19. `kr-policy-sim` — 한국 경제정책 시뮬레이션 (16분기 한은·재정·금융위 3대 정책축·한국형 4대 정책 준칙·Domar `r−g` 동학·열린재정 Open API BYOK)
- **CLI·로컬 전용 외부 포크 가이드 (`#guide`, 4개)**:
  - `FinanceDataReader`(Fork, MIT), `pykrx`(Fork, 원저작자 기준), `yfinance`(Fork, Apache-2.0): KRX/Yahoo Finance 등 외부 API가 브라우저 CORS 정책으로 차단되어 Python 로컬 환경 실행 필요
  - `skfolio`(Fork, BSD-3-Clause): `scikit-learn`/`scipy` 등 로컬 Python 최적화 생태계 의존

## 보안·프레이밍 원칙

- 허브 화면(`index.html`)의 CSP: 구글 애드센스가 도메인 목록 방식을 지원하지 않아 strict CSP(스크립트 해시 + `strict-dynamic`)를 씁니다. 인라인 스크립트를 고치면 해시도 다시 계산해야 합니다. 광고 때문에 `unsafe-eval`과 외부 HTTPS 이미지·프레임·통신을 허용합니다. `object-src 'none'`, `form-action 'none'`, `esc()` / `safeUrl()` XSS 방어는 유지합니다.
- 광고(`ads.js`): 홈과 가이드 목록 맨 아래에만 두고, 내장 앱 실행 화면과 `apps/` 안에는 광고 자리를 두지 않습니다. 광고·쿠키 안내는 [개인정보 처리방침](https://ohhyeongeun.github.io/privacy/)에 있습니다. 내장 앱은 기존 `script-src 'self'` CSP를 유지합니다.
- 모든 신규 내장 웹앱(`apps/<slug>/`)은 외부 CDN·API 키·시크릿·개인정보 없이 100% 정적 로컬 JS/SVG로 실행
- 공개(`private: false`) 저장소만 수록

## 라이선스

본 허브 사이트 코드는 [MIT License](./LICENSE)입니다. 각 연결 저장소는 개별 저장소의 라이선스를 따릅니다.

### 기업 리서치 워크벤치
[실행](https://ohhyeongeun.github.io/stock-tools-hub/apps/equity-research-workbench/) — SMIC 공개 리서치의 일반적 분석 흐름(산업·기업, 가설, 사업별 추정, 밸류에이션, 검증)을 독립 구현. 원문 데이터·문장·그림은 복제하지 않음. [리서치 목록](http://snusmic.com/research/)에서 프로텍(동종 PER, pp. 5–8, 18–24), 에이피알(과거 PER 및 민감도, pp. 4–6, 19–25, 부록), OCI홀딩스(SOTP EV/EBITDA, pp. 4–7, 19–25), IBJ Inc.(과거 PER, pp. 5–8, 19–25) PDF를 2026-12-28 확인. 사용자가 가상 기본값을 실제 공시/추정치로 교체, 모든 통화·기간을 일치시켜야 함. 모델은 단순화된 독립 템플릿이며 분석 보고서의 결과나 투자 조언을 재현하지 않음. 테스트: `node --test tests/equity-research.test.cjs`.
