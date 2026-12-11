# 기술 스택 결정 기록

기준: **무박 2일(12/18~19) 안에 4명이 동시에 개발**하고, **심사위원이 폰으로 직접 눌러 보는** 모바일 웹(PWA)을 만든다.
기획서 20쪽 조건: 모바일 웹(PWA), 버스 API는 서버리스 프록시로 호출 + 약 30초 캐시, 키를 클라이언트에 두지 않음.

| 영역 | 선택 | 비교한 대안 | 고른 이유 |
|---|---|---|---|
| 언어 | **TypeScript** | JavaScript | 역산 엔진처럼 시각 계산이 많은 코드는 타입이 실수를 많이 막아 준다. 4명이 동시에 고칠 때 특히 효과가 크다 |
| 프레임워크 | **Next.js 16 (App Router)** | Vite + React (+ 별도 백엔드) | 화면과 서버리스 API(버스 프록시)를 한 저장소·한 번의 배포로 끝낼 수 있다. Vite는 프록시 서버를 따로 만들어야 한다 |
| 스타일 | **Tailwind CSS 4** | CSS Modules, styled-components | 클래스만 붙이면 되니 디자인 시안 없이도 빨리 맞춘다 |
| DB·실시간 | **Supabase (PostgreSQL)** | Firebase Firestore | 수요 예보처럼 시간대별 집계는 SQL이 편하다. Realtime으로 '딜 등록 → 이용자 화면 즉시 반영'이 된다. 팀 계정에 Supabase 연결이 이미 있다. **키가 없으면 메모리 저장으로 자동 전환**되므로 DB 없이도 개발할 수 있다 |
| 배포 | **Vercel** | Netlify, AWS | Next.js 제작사가 운영해서 설정이 거의 없다. 무료 플랜으로 충분하다. 서울 리전(icn1)을 고를 수 있다 |
| 버스 API | **경기도_버스도착정보 조회 v2** (15080346) | 서울시 버스도착정보 | 사당 4번 출구 7770·7780·7790·7800 노선은 **경기 광역버스**다. 경기 API는 정류소 하나로 모든 노선의 1·2번째 차를 준다 |
| 데이터 전처리 | **Python (pandas, geopandas, networkx)** | 엑셀 | 공공데이터 CSV 집계와 도보 네트워크 최단거리 계산. **앱 실행 중이 아니라 미리 돌려서 JSON으로 저장**한다 |
| 테스트 | **Vitest** | Jest | 설정 없이 TypeScript를 바로 돌린다. 역산 엔진은 기획서 예시(23:42 → 23:05)를 테스트로 고정했다 |
| 지도 | **넣지 않음** (카카오·네이버 지도 링크) | Kakao Map SDK | 기획서대로 길 안내는 지도 앱에 넘긴다. SDK는 키 발급과 도메인 등록이 필요해서 시간만 든다 |
| PWA | **manifest만 둠** | Serwist(서비스 워커) | 실시간 버스 정보라 오프라인 캐시는 의미가 적다. '홈 화면에 추가'만 되면 충분하다 |

## 버전 (2026-12-11 설치 기준)
next 16.5.1 · react 19.3.1 · tailwindcss 4.3 · @supabase/supabase-js 2.120.0 · vitest 5.1 · Node 22

## Next.js 16에서 주의할 점 (예전 자료와 다름)
- `cacheComponents`가 켜져 있다. 서버에서 요청 시각·DB를 읽는 부분은 `<Suspense>`로 감싸고 `await connection()`을 호출한다
- 캐시는 `"use cache"`와 `cacheLife()`를 쓴다(`src/lib/bus/gyeonggi.ts` 참고). `fetch`의 `next.revalidate`는 쓰지 않는다
- `params`와 `searchParams`는 Promise라서 `await`로 꺼낸다
- 모르는 게 있으면 `node_modules/next/dist/docs/`를 먼저 본다(설치된 버전의 공식 문서)

## 아직 확인하지 못한 것
- 경기 버스 API의 정확한 오퍼레이션 이름과 응답 필드: 개발 세션에서 data.go.kr 접속이 막혀서 직접 열지 못했다. 활용신청 후 명세를 보고 `gyeonggi.ts`의 필드명을 맞춘다
- 사당 4번·9번 출구 정류장의 `stationId`, 각 노선의 `routeId`
- 노선별 실제 배차 간격과 막차 시각: 지금 `stops.ts`의 값은 가정이다
