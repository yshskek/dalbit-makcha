import type { Stop } from "@/lib/types";

// ⚠️ gyeonggiStationId / gyeonggiRouteId 는 비어 있음.
//    경기도_정류소 조회(15080666) · 버스노선 조회 API로 실제 ID를 찾아 채워야 실시간 모드가 동작한다.
// ⚠️ intervalMin / lastBusKst 는 가정값. 기획서(15163060 승하차 마지막 시간대)와 노선 API로 교체.
export const STOPS: Stop[] = [
  {
    id: "sadang-4",
    name: "사당역",
    exit: "4번 출구 (과천·안양 방면)",
    gyeonggiStationId: "",
    routes: [
      { routeName: "7770", gyeonggiRouteId: "", destination: "수원", intervalMin: 12, lastBusKst: "01:10" },
      { routeName: "7780", gyeonggiRouteId: "", destination: "안양", intervalMin: 15, lastBusKst: "00:20" },
      { routeName: "7790", gyeonggiRouteId: "", destination: "안양", intervalMin: 20, lastBusKst: "23:40" },
      { routeName: "7800", gyeonggiRouteId: "", destination: "과천", intervalMin: 15, lastBusKst: "00:30" },
    ],
  },
  {
    id: "sadang-9",
    name: "사당역",
    exit: "9번 출구",
    gyeonggiStationId: "",
    routes: [
      { routeName: "7001", gyeonggiRouteId: "", destination: "평택", intervalMin: 20, lastBusKst: "23:50" },
    ],
  },
];

export function getStop(id: string): Stop | undefined {
  return STOPS.find((s) => s.id === id);
}
