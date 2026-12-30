# BIS 포털 출처·예시 자료 구분

- 이 앱은 MIT 독립 웹앱입니다. BIS 통계의 공식 응답에는 BIS 출처, 요청 URL, 수신 UTC 시각, 자료 기간/주기, 요청 및 미수신 국가를 표시합니다. 수신 시각은 관측치의 최초 공표일이나 데이터 빈티지가 아닙니다. 관측치 누락·중복을 0이나 임의의 값으로 채우지 않습니다. 응답이 없으면 기존 내장 분기 예시(2018Q1–2026Q1)가 별도 표시됩니다. 이 예시의 행별 출처와 공표일은 검증되지 않았으며 공식 통계로 사용하면 안 됩니다.
- 포털 CSV는 표시된 유효 관측 행과 각 행의 출처 정보를 저장합니다(기존 SDMX의 TIME_PERIOD/REF_AREA/OBS_VALUE/DATAFLOW 열 유지). JSON은 요청 조건과 국가별 시계열을 함께 저장합니다. 원본 응답은 CSV 파서에 불러올 수 있습니다. 파서에서 값을 수정하면 사용자 입력으로 표시합니다. 조회 중 이전 결과 다운로드를 차단하며 늦은 응답은 최신 요청을 덮어쓰지 않습니다.
- 동년 동일 월/분기 관측치가 존재할 때만 1년 전 대비를 표시합니다. 단위는 금리/갭 %p, 지수 pt. BCBS 신용 갭 +2/+10%p 공통 참고 구간만 표시하며 경기 위기·안전 판정, 정책 권고가 아닙니다. REER 100 기준도 균형 가치 판정이 아닙니다.
- gingado 스타일 Ridge와 bagged stump, BISTRO 스타일 ARX는 고정 내장 예시만 사용합니다. 국가 선택만 전달하며 실제 API 관측치는 모델에 연결되지 않습니다. ModelCard는 독립 스키마로 학습/검증 기간 및 예시 출처를 기록합니다. BISTRO 범위는 가정값으로 그린 것으로 추정 신뢰구간이 아닙니다.

공식 참조: [BIS Data Portal](https://data.bis.org/), [BIS 통계 이용 조건](https://data.bis.org/help/legal), [공통 경기대응완충자본 안내](https://www.bis.org/committees/bcbs/basel-consolidated-guidelines/module/cad/20), [신용 갭 데이터 설명](https://data.bis.org/topics/CREDIT_GAPS), [gingado](https://github.com/bis-med-it/gingado), [BISTRO](https://github.com/bis-med-it/bistro). 기존 모델 수식/데이터를 재추정하거나 외부 데이터셋을 추가 배포하지 않았습니다.

## 검증 (2026-12-30)

`node --test tests/*.test.*` — 8개 테스트 통과, 신규 3개 테스트는 월/분기·결측/0·중복·동일 시점, 부분 수신, CSV/JSON 출처와 오래된 요청 무효화를 확인합니다. 실제 Chromium PC 1440px, 모바일 390px·320px에서 HTTP503/성공 응답의 모의 전환, 실제 다운로드, 0 보존, ModelCard, 국가 선택(예시), BCBS 구간 표시, 파서 출처/빈 값 처리, 테마 확인. 실제 외부 BIS API 요청은 세 데이터플로우 모두 HTTP503; 실제 브라우저에서는 연결 실패 폴백을 확인했습니다. 성공 응답은 합성 fixture로 검증했으며 실제 BIS API 정상 응답과 스키마/단위·공표 시점의 종단 검증은 남아 있습니다. 외부 사이트 원본 정상 여부나 모델 실측 성능을 보증하지 않습니다.
