import type { Arrival, Stop } from "@/lib/types";
import { cacheLife } from "next/cache";
import { kstToday, MIN } from "@/lib/time";

// 경기도_버스도착정보 조회 (공공데이터포털 15080346)
// 호출 주소: https://apis.data.go.kr/6410000/busarrivalservice/v2
// ⚠️ 오퍼레이션 이름과 응답 필드는 포털 명세를 직접 열어 확인해야 한다(개발 세션에서 접속이 막혀 미확인).
//    아래는 v2 명명 규칙(getBusArrivalListv2, response.msgBody.busArrivalList)을 따른 추정이다.
const BASE = "https://apis.data.go.kr/6410000/busarrivalservice/v2";

interface RawArrival {
  routeId?: number | string;
  routeName?: number | string;
  predictTime1?: number | string; // 첫 번째 차량 도착 예상(분)
  predictTime2?: number | string; // 두 번째 차량 도착 예상(분)
  remainSeatCnt1?: number | string;
}

// 30초 캐시: 이용자 수와 상관없이 공공 API 호출량을 정류장당 30초에 1번 수준으로 유지
async function fetchArrivalJson(stationId: string) {
  "use cache";
  cacheLife({ stale: 30, revalidate: 30, expire: 60 });
  const key = process.env.GG_BUS_API_KEY!;
  const url = `${BASE}/getBusArrivalListv2?serviceKey=${encodeURIComponent(key)}&stationId=${stationId}&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`경기 버스 API ${res.status}`);
  return res.json();
}

export async function gyeonggiArrivals(stop: Stop, now: number): Promise<Arrival[]> {
  const key = process.env.GG_BUS_API_KEY;
  if (!key || !stop.gyeonggiStationId) throw new Error("경기 버스 API 키 또는 stationId 없음");

  const json = await fetchArrivalJson(stop.gyeonggiStationId);
  const list: RawArrival[] = json?.response?.msgBody?.busArrivalList ?? [];
  const items = Array.isArray(list) ? list : [list];

  const out: Arrival[] = [];
  for (const route of stop.routes) {
    const raw = items.find(
      (it) => String(it.routeId) === route.gyeonggiRouteId || String(it.routeName) === route.routeName,
    );
    if (!raw) continue;
    const base = now - (now % MIN);
    const predicted = [raw.predictTime1, raw.predictTime2]
      .map((v) => Number(v))
      .filter((v) => Number.isFinite(v) && v >= 0);
    predicted.forEach((m, i) =>
      out.push({
        routeName: route.routeName,
        departAt: base + m * MIN,
        source: "api",
        remainingSeats: i === 0 && raw.remainSeatCnt1 !== undefined ? Number(raw.remainSeatCnt1) : undefined,
      }),
    );
    // API는 2대까지만 준다 → 그 뒤는 배차 간격으로 추정('한 대 보내기'에 필요)
    const last = kstToday(route.lastBusKst, now);
    let t = (out.at(-1)?.departAt ?? base) + route.intervalMin * MIN;
    for (let i = 0; i < 4 && t <= last; i++, t += route.intervalMin * MIN) {
      out.push({ routeName: route.routeName, departAt: t, source: "estimate" });
    }
  }
  return out.sort((a, b) => a.departAt - b.departAt);
}
