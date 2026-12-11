import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Deal } from "./types";

// 상인 딜 저장소.
// - Supabase 환경변수가 있으면 DB(supabase/schema.sql의 deals 테이블)를 쓴다.
// - 없으면 서버 메모리에 저장한다(로컬 개발·시연용. 서버 재시작 시 초기화).

function supabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY; // 서버 전용 키. 클라이언트에 노출 금지
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
}

const g = globalThis as unknown as { __deals?: Deal[] };
g.__deals ??= [
  {
    id: "seed-1",
    storeId: "s1",
    title: "한 대 보내기 2인 세트",
    description: "다음 버스 대신 한 대 뒤 버스를 타면 2인 세트 10% 할인 (가정 예시)",
    price: 39000,
    startKst: "21:00",
    endKst: "23:30",
    kind: "send-one",
    createdAt: 0,
  },
  {
    id: "seed-2",
    storeId: "s4",
    title: "막차 전 포장 세트",
    description: "닭강정 소 + 음료, 정류장 가는 길에 픽업 (가정 예시)",
    price: 12000,
    startKst: "22:00",
    endKst: "00:30",
    kind: "before-last",
    createdAt: 0,
  },
];

export async function listDeals(): Promise<Deal[]> {
  const db = supabase();
  if (!db) return [...g.__deals!].sort((a, b) => b.createdAt - a.createdAt);
  const { data, error } = await db.from("deals").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(fromRow);
}

export async function addDeal(input: Omit<Deal, "id" | "createdAt">): Promise<Deal> {
  const db = supabase();
  if (!db) {
    const deal: Deal = { ...input, id: crypto.randomUUID(), createdAt: Date.now() };
    g.__deals!.push(deal);
    return deal;
  }
  const { data, error } = await db.from("deals").insert(toRow(input)).select().single();
  if (error) throw error;
  return fromRow(data);
}

type Row = {
  id: string;
  store_id: string;
  title: string;
  description: string;
  price: number;
  start_kst: string;
  end_kst: string;
  kind: Deal["kind"];
  created_at: string;
};

function fromRow(r: Row): Deal {
  return {
    id: r.id,
    storeId: r.store_id,
    title: r.title,
    description: r.description,
    price: r.price,
    startKst: r.start_kst,
    endKst: r.end_kst,
    kind: r.kind,
    createdAt: new Date(r.created_at).getTime(),
  };
}

function toRow(d: Omit<Deal, "id" | "createdAt">) {
  return {
    store_id: d.storeId,
    title: d.title,
    description: d.description,
    price: d.price,
    start_kst: d.startKst,
    end_kst: d.endKst,
    kind: d.kind,
  };
}
