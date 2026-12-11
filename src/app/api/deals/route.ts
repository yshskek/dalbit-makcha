import { addDeal, listDeals } from "@/lib/deals";
import { getStore } from "@/data/stores";
import type { Deal } from "@/lib/types";

export async function GET() {
  return Response.json({ deals: await listDeals() });
}

const KINDS: Deal["kind"][] = ["send-one", "before-last", "relay"];
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

// POST /api/deals — 상인 딜 등록 (목표: 30초 안에 끝나는 입력)
// TODO(본선): 상인 인증(Supabase Auth)을 붙이고 storeId를 세션에서 가져오기
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (
    !body ||
    !getStore(body.storeId) ||
    typeof body.title !== "string" ||
    !body.title.trim() ||
    !KINDS.includes(body.kind) ||
    !HHMM.test(body.startKst) ||
    !HHMM.test(body.endKst) ||
    !Number.isFinite(Number(body.price))
  ) {
    return Response.json({ error: "입력값을 확인하세요" }, { status: 400 });
  }
  const deal = await addDeal({
    storeId: body.storeId,
    title: body.title.trim().slice(0, 40),
    description: String(body.description ?? "").slice(0, 200),
    price: Math.max(0, Math.round(Number(body.price))),
    startKst: body.startKst,
    endKst: body.endKst,
    kind: body.kind,
  });
  return Response.json({ deal }, { status: 201 });
}
