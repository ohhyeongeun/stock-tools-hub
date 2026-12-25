# 주식·퀀트 통합 워크스페이스 (stock-tools-hub)

`ohhyeongeun` 계정의 공개(Public) 저장소 중 아카라이브 주식 채널에 공유할 만한 **라이브 웹앱 9개**를 하나의 사이트 안에서 바로 실행하고, **Python·CLI·Lean 4 코드 및 외부 포크 12개**의 설치·실행 가이드를 함께 제공하는 통합 워크스페이스입니다.

> **투자 유의사항:** 투자 권유·자문 아님, 교육·참고용 공개 도구 모음. 모든 계산 및 시뮬레이션 결과는 입력 가정에 기반하며 미래 수익을 보장하지 않습니다.

## 통합 구성

- **홈 (`#home`)**: 전체 21개 공개 도구 개요, 실시간 검색, 카테고리 필터, 최근 열어본 앱 기록
- **내장 라이브 웹앱 (`#app/<slug>`, 9개)**: 새 탭 없이 현재 사이트의 전체 화면 `iframe` 프레임 안에서 즉시 실행 (`새로고침`, `전체화면`, `URL 복사`, `새 창에서 열기`, `GitHub` 상단 바 지원)
  1. `stock-community-toolkit` — 물타기·세금·환율·손익비·인증 카드 툴킷
  2. `quantscholar` — 공개 데이터 증시 대시보드 & 금융 모형 엔진
  3. `open-life-wealth-os` — ETF 실부담비용·5/25 리밸런싱·런웨이 대시보드 (데모 데이터 전용)
  4. `life-observatory-kr` — 한국 거주자용 거시·자산·시간 통합 대시보드
  5. `spatial-econ-lab` — 계량경제·공간통계 실험실
  6. `land-fiscal-sim` — 조세귀착·토지보유세·예타 CBA 시뮬레이터
  7. `ach-warning-desk` — 경쟁가설분석(ACH)·조기경보·베이지안 분석
  8. `horizon-cla-studio` — 2×2 시나리오·교차영향 몬테카를로 전략예측
  9. `devninja-services-dashboard` — 외부 공개 저장소(DevNinja) 메타데이터 큐레이션
- **퀀트·코드·포크 가이드 (`#guide`, 12개)**: `calibration-trainer-oss`, `openquant-ai`, `quantfactor-ai`, `quant-portfolio-audit`, `ecos-fiscal-research`, `korea-fiscal-model`, `kfair`, `openckks-matrix-lab`, `FinanceDataReader`(Fork), `pykrx`(Fork), `yfinance`(Fork), `skfolio`(Fork)

## 프레이밍 / 보안 헤더 확인

- 9개 라이브 GitHub Pages 앱 모두 `HTTP/2 200` 응답이며 `X-Frame-Options` 및 HTTP `Content-Security-Policy` (`frame-ancestors`) 차단 헤더가 없음을 확인했습니다.
- 브라우저 확장 프로그램이나 네트워크 환경에 의해 프레임 로드가 차단될 경우를 대비해 안내 카드와 `새 창에서 열기`/`다시 시도` 폴백 UI를 포함했습니다.

## 공개 범위 원칙

- **공개(`private: false`) 저장소만 수록**했습니다. 비공개 저장소, 개인 자산 잔고, 계좌 식별자 및 `life-wealth-os-private` 등 개인용 스크립트는 일체 포함하지 않았습니다.

## GitHub Pages 활성화 (1단계)

1. **Settings → Pages** 이동
2. **Source:** `Deploy from a branch` · **Branch:** `main` / `/ (root)` → **Save**
3. 배포 주소: `https://ohhyeongeun.github.io/stock-tools-hub/`

## 라이선스

본 허브 사이트 코드는 [MIT License](./LICENSE)입니다. 각 연결 저장소는 개별 저장소의 라이선스를 따릅니다.
