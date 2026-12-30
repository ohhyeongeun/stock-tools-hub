# BIS 포털 출처·예시 자료 구분

- 이 앱은 MIT 독립 웹앱입니다. BIS 통계의 공식 응답에는 BIS 출처, 요청 URL, 수신 UTC 시각, 자료 기간/주기, 요청 및 미수신 국가를 표시합니다. 수신 시각은 관측치의 최초 공표일이나 데이터 빈티지가 아닙니다. 관측치 누락·중복을 0이나 임의의 값으로 채우지 않습니다. 응답이 없으면 기존 내장 분기 예시(2018Q1–2026Q1)가 별도 표시됩니다. 이 예시의 행별 출처와 공표일은 검증되지 않았으며 공식 통계로 사용하면 안 됩니다.
- 포털 CSV는 표시된 유효 관측 행과 각 행의 출처 정보를 저장합니다(기존 SDMX의 TIME_PERIOD/REF_AREA/OBS_VALUE/DATAFLOW 열 유지). JSON은 요청 조건과 국가별 시계열을 함께 저장합니다. 원본 응답은 CSV 파서에 불러올 수 있습니다. 파서에서 값을 수정하면 사용자 입력으로 표시합니다. 조회 중 이전 결과 다운로드를 차단하며 늦은 응답은 최신 요청을 덮어쓰지 않습니다.
- 동년 동일 월/분기 관측치가 존재할 때만 1년 전 대비를 표시합니다. 단위는 금리/갭 %p, 지수 pt. BCBS 신용 갭 +2/+10%p 공통 참고 구간만 표시하며 경기 위기·안전 판정, 정책 권고가 아닙니다. REER 100 기준도 균형 가치 판정이 아닙니다.
- gingado 스타일 Ridge와 bagged stump, BISTRO 스타일 ARX는 고정 내장 예시만 사용합니다. 국가 선택만 전달하며 실제 API 관측치는 모델에 연결되지 않습니다. ModelCard는 독립 스키마로 학습/검증 기간 및 예시 출처를 기록합니다. BISTRO 범위는 가정값으로 그린 것으로 추정 신뢰구간이 아닙니다.

공식 참조: [BIS Data Portal](https://data.bis.org/), [BIS 통계 이용 조건](https://data.bis.org/help/legal), [공통 경기대응완충자본 안내](https://www.bis.org/committees/bcbs/basel-consolidated-guidelines/module/cad/20), [신용 갭 데이터 설명](https://data.bis.org/topics/CREDIT_GAPS), [gingado](https://github.com/bis-med-it/gingado), [BISTRO](https://github.com/bis-med-it/bistro). 기존 모델 수식/데이터를 재추정하거나 외부 데이터셋을 추가 배포하지 않았습니다.

## 검증 (2026-12-30)

`node --test tests/*.test.*` — 8개 테스트 통과, 신규 3개 테스트는 월/분기·결측/0·중복·동일 시점, 부분 수신, CSV/JSON 출처와 오래된 요청 무효화를 확인합니다. 실제 Chromium PC 1440px, 모바일 390px·320px에서 HTTP503/성공 응답의 모의 전환, 실제 다운로드, 0 보존, ModelCard, 국가 선택(예시), BCBS 구간 표시, 파서 출처/빈 값 처리, 테마 확인. 실제 외부 BIS API 요청은 세 데이터플로우 모두 HTTP503; 실제 브라우저에서는 연결 실패 폴백을 확인했습니다. 성공 응답은 합성 fixture로 검증했으며 실제 BIS API 정상 응답과 스키마/단위·공표 시점의 종단 검증은 남아 있습니다. 외부 사이트 원본 정상 여부나 모델 실측 성능을 보증하지 않습니다.

### 추가 시계열 식별 검증 (2026-12-30 09:58 KST)

[공식 BIS 다운로드 목록](https://data.bis.org/bulkdownload)에서 [CBPOL](https://data.bis.org/static/bulk/WS_CBPOL_csv_flat.zip), [EER](https://data.bis.org/static/bulk/WS_EER_csv_flat.zip), [CREDIT_GAP](https://data.bis.org/static/bulk/WS_CREDIT_GAP_csv_flat.zip) 세 ZIP을 HTTP 200으로 실제 내려받았습니다. 원자료는 저장소에 재배포하지 않았습니다. ZIP의 SHA256:

- CBPOL `396cb827a9e1053ff80005ce780bf27ad44d392096eda0e6c038bfe4e3b71873`
- EER `0500941b59a69b2c54ac19ba8bc3569b5effe483adb01dbdc32c1e411b8540b5`
- CREDIT_GAP `3c46cd659a72c50e208f90c92819614e6ea2b2a5218101996c5ef47ff8d415b7`

공식 CSV는 `STRUCTURE_ID`에 BIS 데이터플로우와 버전, `FREQ`, 국가 및 세부 차원, `UNIT_MEASURE`를 코드와 설명으로 제공했습니다. CBPOL 368(연율 %), CREDIT_GAP 770(GDP 비율의 차이, %p), 둘의 배율 0. EER 882(2020=100)는 국가/유형/바스켓별 별도 메타데이터 행에 있고 실제 월간 관측 행에는 빈 칸이었습니다. 파서는 정확한 데이터플로우/버전·국가·빈도·차원·단위·배율과 10진수만 받아들이며, EER 메타데이터 행을 같은 국가/유형/바스켓에 한해 적용합니다. 누락된 단위 확인, 잘못된 갭 유형(비율 A vs 갭 C), 명목/협의 EER, 16진수, 배율 불일치 등은 실패 처리합니다.

독립 Python CSV 추출로 6개 대상국의 2025년 이후 관측치 CBPOL 138개, EER 138개(별도 단위 메타데이터 6행), CREDIT_GAP 36개를 확인하고 정확한 JS 파서 결과와 비교했습니다. 한국 마지막 두 시점은 CBPOL 2026-10 3.00%, 2026-11 3.25%; REER 2026-10 94.99, 2026-11 95.09; 신용 갭 2026-Q1 -15.1257%p, 2026-Q2 -22.6033%p(출처 BIS, 조회 시점의 자료, 최초 공표일 아님). 전체 Node 테스트 9/9 통과. 실제 Chromium 1440/390/320에서 네 나라로 추출한 공식 파일의 응답을 **로컬로 재생**해 세 흐름의 실제 자료 파싱·JSON 다운로드와 잘못된 갭 유형에 대한 폴백까지 확인했습니다. 이는 공식 아카이브 스키마 및 관측치 검증이지 직접 API 또는 브라우저 CORS 검증이 아닙니다. 별도 v1/v2 한국 정책금리 실제 직접 요청은 여전히 HTTP 503이었습니다. 현 상태는 검토용 초안으로 유지합니다.
