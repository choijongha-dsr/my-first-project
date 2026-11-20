# 프로젝트: 소선 발주 계산 시스템

## 수정 후 규칙
코드를 수정한 후에는 반드시 사용자에게 **"앱을 열까요?"** 라고 물어볼 것.
사용자가 원하면 미리보기 서버를 시작하고 스크린샷을 보여줄 것.

## 서버
- 실행: `node __srv.js` (포트 8082)
- launch.json 설정명: `stranding`

## 핵심 파일
- `index.html` — 메인 앱 (소선 발주 계산 로직 포함)
- `wire_ts_grade_middle.json` — 2차신선 생산 데이터 (24,181건, coating/grade/wire_dia/middle_wire/ts)
- `wire_design.json` — 구조별 소선 설계
- `design_to_struct.json` — 설계명 → 구조 매핑

## 중간선 선택 알고리즘 (`findMiddleWire`)
- TS + 도금 조건으로 필터 후, wireDia 가장 가까운 50건 추출
- TS별 감면율 최소 기준(p25) 적용하여 기준 미달 후보 제외
- 나머지에서 wireDia 근접도 역비례 가중 투표
- TS별 감면율 하한: 210=84%, 215=85%, 220=86%, 225=87%, 230+=88%

## 데이터 규칙
- G(도금)은 강종 72 제외 (2.0mm 제외)
- middle_wire 유효 범위: 1~20mm
- 내가 준 데이터만 사용 — 하드코딩 규칙 금지
