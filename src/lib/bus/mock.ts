import type { Arrival, Stop } from "@/lib/types";
import { kstToday, MIN } from "@/lib/time";

/**
 * 키 없이도 시연이 되도록, 배차 간격과 막차 시각으로 도착 시각을 만들어 낸다.
 * 결정적(deterministic)이라 새로고침해도 크게 튀지 않는다.
 */
export function mockArrivals(stop: Stop, now: number, count = 6): Arrival[] {
  const out: Arrival[] = [];
  for (const r of stop.routes) {
    const last = kstToday(r.lastBusKst, now);
    const minuteOfEpoch = Math.floor(now / MIN);
    const offset = (r.intervalMin - (minuteOfEpoch % r.intervalMin)) % r.intervalMin || r.intervalMin;
    for (let i = 0; i < count; i++) {
      const t = now - (now % MIN) + (offset + i * r.intervalMin) * MIN;
      if (t > last) break;
      out.push({ routeName: r.routeName, departAt: t, source: "mock" });
    }
  }
  return out.sort((a, b) => a.departAt - b.departAt);
}
