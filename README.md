# 달빛막차 🌙🚌

> 지도 앱은 버스가 **언제** 오는지 알려줍니다. 달빛막차는 그 시간을 **어디서** 쓸지 알려줍니다.

2026 서울 야간경제 해커톤 · 주제 02 공공 상생 · 팀 동그래(가안)
사당역에서 경기도행 광역버스를 기다리는 사람에게, 타야 할 버스 시각에서 거꾸로 계산한 '골목 시간'을 제안하는 모바일 웹입니다.

## 바로 실행

```bash
npm install
cp .env.example .env.local   # 키 없이도 모의 데이터로 동작
npm run dev                  # http://localhost:3000
npm test                     # 역산 엔진 테스트
```

- 이용자 화면 (정류장 QR): `/s/sadang-4`
- **시연 모드**: `/s/sadang-4?demo=22:00` (낮에 심사해도 밤 시나리오 그대로 시연)
- 상인 화면: `/merchant`

## 구조 (기획서 7쪽 '하나의 역산 엔진 위에 네 가지 기능'과 1:1)

```
src/
  lib/
    reverse.ts        엔진 0 · 역산 (버스 → 정류장 → 출발 → 계산 → 마지막 주문)
    transfer.ts       환승 인정 시간 (21시 전 30분, 이후 60분)
    features.ts       1 한 대 보내기 · 2 릴레이 패스 · 3 웨이팅 송객
    bus/              버스 도착정보: index(진입점) · gyeonggi(실제 API) · mock(모의)
    deals.ts          달빛 딜 저장소 (Supabase 또는 메모리)
    time.ts           KST 시각 유틸 + 시연 오프셋
  data/
    stops.ts          정류장·노선 (⚠️ stationId/routeId 채워야 함)
    stores.ts         시연용 가상 가게 (가정값)
    demand.ts         6 수요 예보 (⚠️ 가정값 → 실데이터 집계로 교체)
  app/
    s/[stopId]/       이용자 화면
    merchant/         6 상인 화면
    api/arrivals      버스 API 서버 프록시 (30초 캐시, 키 비공개)
    api/deals         딜 조회·등록
  components/         StopView(이용자) · MerchantView(상인)
supabase/schema.sql   DB 테이블 (stores, deals, reservations, referral_points)
scripts/data/         Python 전처리: 수요 집계, 도보 시간 계산
docs/STACK.md         언어·툴 선택 이유
```

## 실제 데이터로 바꾸는 순서 (12/14 결과 발표 전후)

1. 공공데이터포털에서 **경기도_버스도착정보 조회(15080346)**, **경기도_정류소 조회(15080666)** 활용신청 → `.env.local`의 `GG_BUS_API_KEY`
2. 정류소 조회 API로 사당 4번·9번 출구 `stationId`, 노선 `routeId` 찾기 → `src/data/stops.ts`
3. `BUS_MODE=live`로 실행해서 응답 필드명 확인 → 다르면 `src/lib/bus/gyeonggi.ts` 수정
4. 15163060 CSV → `python -I scripts/data/aggregate_demand.py data/raw/*.csv` → `demand.ts`에 연결
5. 도보 네트워크(OA-21208) → `scripts/data/walk_times.py` → `stores.ts`의 `walkMinToStop`
6. (선택) Supabase 프로젝트 생성 → `schema.sql` 실행 → 환경변수 2개 입력

## 역할 분담 제안 (4명)

| 담당 | 파일 | 본선 할 일 |
|---|---|---|
| A · 엔진 | `lib/reverse.ts`, `lib/features.ts` | 릴레이 코스 고도화, 송객 포인트 |
| B · 이용자 화면 | `components/StopView.tsx` | 디자인, QR 완주 화면, 예약 버튼 |
| C · 상인·DB | `components/MerchantView.tsx`, `lib/deals.ts`, `supabase/` | Supabase 연결, Realtime, 상인 로그인 |
| D · 데이터 | `lib/bus/`, `data/`, `scripts/data/` | 실제 API 연결, 수요·도보 실데이터 |

## 결선 MVP 범위 (기획서 20쪽)
- 실제 동작: QR → 역산 타임라인, 한 대 보내기, 가게 목록과 릴레이 코스, 웨이팅 송객, 상인 딜 등록과 반영, 수요 예보, 막차를 놓쳤을 때 지도 링크
- 모의(Mock): 달빛상품권 결제(안내만), 해치 스탬프 등 서울시 IP, 상권 공동 포인트 정산
