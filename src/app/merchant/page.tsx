import { Suspense } from "react";
import { connection } from "next/server";
import { STORES } from "@/data/stores";
import { DEMAND } from "@/data/demand";
import { listDeals } from "@/lib/deals";
import MerchantView from "@/components/MerchantView";

// 6 · 상인 화면: 오늘 밤 수요 예보 + 달빛 딜 등록
export default function MerchantPage() {
  return (
    <Suspense fallback={<p className="p-6">불러오는 중…</p>}>
      <MerchantData />
    </Suspense>
  );
}

async function MerchantData() {
  await connection(); // 요청마다 최신 딜을 읽는다
  const deals = await listDeals();
  return <MerchantView stores={STORES} demand={DEMAND} initialDeals={deals} />;
}
