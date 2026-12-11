import { getStop } from "@/data/stops";
import { getArrivals } from "@/lib/bus";
import { mockArrivals } from "@/lib/bus/mock";
import { resolveNow } from "@/lib/time";

// GET /api/arrivals?stop=sadang-4
// 버스 API 키는 서버에만 있다. 브라우저는 이 프록시만 부른다.
export async function GET(request: Request) {
  const sp = new URL(request.url).searchParams;
  const stopId = sp.get("stop") ?? "";
  const stop = getStop(stopId);
  if (!stop) return Response.json({ error: "unknown stop" }, { status: 404 });
  const { now, offset } = resolveNow(sp.get("demo"));
  // 시연 시각을 옮기면 실시간 API는 의미가 없으므로 모의 데이터로 계산
  const { arrivals, mode } = offset ? { arrivals: mockArrivals(stop, now), mode: "mock" as const } : await getArrivals(stop, now);
  return Response.json(
    { stopId, mode, now, arrivals },
    { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=30" } },
  );
}
