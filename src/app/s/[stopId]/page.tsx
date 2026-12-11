import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getStop } from "@/data/stops";
import { STORES } from "@/data/stores";
import { getArrivals } from "@/lib/bus";
import { mockArrivals } from "@/lib/bus/mock";
import { listDeals } from "@/lib/deals";
import { resolveNow } from "@/lib/time";
import StopView from "@/components/StopView";

// 정류장 QR이 가리키는 화면: /s/sadang-4   (시연: /s/sadang-4?demo=22:00)
export default function StopPage({ params, searchParams }: PageProps<"/s/[stopId]">) {
  return (
    <Suspense fallback={<p className="p-6 text-slate-400">버스 시각 불러오는 중…</p>}>
      <StopData params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function StopData({
  params,
  searchParams,
}: {
  params: Promise<{ stopId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection(); // 요청 시각 기준으로 계산 (prerender 대상 아님)
  const { stopId } = await params;
  const demoRaw = (await searchParams).demo;
  const demo = typeof demoRaw === "string" ? demoRaw : undefined;
  const stop = getStop(stopId);
  if (!stop) notFound();

  const { now, offset } = resolveNow(demo);
  const [{ arrivals, mode }, deals] = await Promise.all([
    offset ? Promise.resolve({ arrivals: mockArrivals(stop, now), mode: "mock" as const }) : getArrivals(stop, now),
    listDeals(),
  ]);
  return (
    <StopView
      stop={stop}
      stores={STORES}
      initialArrivals={arrivals}
      initialMode={mode}
      initialDeals={deals}
      demo={offset ? demo : undefined}
      offsetMs={offset}
    />
  );
}
