import "server-only";
import type { Arrival, Stop } from "@/lib/types";
import { gyeonggiArrivals } from "./gyeonggi";
import { mockArrivals } from "./mock";

/**
 * 도착 정보 단일 진입점. BUS_MODE=live 이고 키·ID가 있으면 실제 API, 아니면 모의 데이터.
 * 실제 API가 실패해도 화면이 죽지 않게 모의로 떨어진다(시연 안전장치).
 */
export async function getArrivals(stop: Stop, now = Date.now()): Promise<{ arrivals: Arrival[]; mode: "live" | "mock" }> {
  if (process.env.BUS_MODE === "live") {
    try {
      return { arrivals: await gyeonggiArrivals(stop, now), mode: "live" };
    } catch (e) {
      console.warn("[bus] live 실패, mock으로 대체:", (e as Error).message);
    }
  }
  return { arrivals: mockArrivals(stop, now), mode: "mock" };
}
