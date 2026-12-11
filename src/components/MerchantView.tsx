"use client";

import { useState } from "react";
import type { Deal, Store } from "@/lib/types";
import type { HourlyDemand } from "@/data/demand";

interface Props {
  stores: Store[];
  demand: Record<string, HourlyDemand[]>;
  initialDeals: Deal[];
}

const KIND_LABEL: Record<Deal["kind"], string> = {
  "send-one": "한 대 보내기",
  "before-last": "막차 전 포장",
  relay: "릴레이 코스",
};

export default function MerchantView({ stores, demand, initialDeals }: Props) {
  const [storeId, setStoreId] = useState(stores[0].id);
  const [deals, setDeals] = useState(initialDeals);
  const [msg, setMsg] = useState("");
  const rows = demand["sadang-4"] ?? [];
  const max = Math.max(...rows.map((r) => r.boardings), 1);

  async function submit(form: FormData) {
    setMsg("");
    const res = await fetch("/api/deals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        storeId,
        kind: form.get("kind"),
        title: form.get("title"),
        description: form.get("description"),
        price: form.get("price"),
        startKst: form.get("startKst"),
        endKst: form.get("endKst"),
      }),
    });
    const json = await res.json();
    if (!res.ok) return setMsg(json.error ?? "등록 실패");
    setDeals((d) => [json.deal, ...d]);
    setMsg("등록됐어요. 이용자 화면에 10초 안에 반영됩니다.");
  }

  return (
    <main className="min-h-dvh bg-paper px-4 py-6 text-ink">
      <p className="text-xs font-bold text-amber-700">달빛막차 · 상인 화면</p>
      <select value={storeId} onChange={(e) => setStoreId(e.target.value)} className="mt-2 w-full rounded-lg border bg-white p-2 text-lg font-bold">
        {stores.map((s) => (
          <option key={s.id} value={s.id}>{s.name}</option>
        ))}
      </select>

      <section className="mt-6">
        <h2 className="font-bold">오늘 밤 4번 출구 정류장 수요 예보</h2>
        <p className="text-xs text-muted">경기 광역버스 시간대별 승차 예상. ⚠️ 현재 시연용 가정값(실데이터 집계로 교체 예정)</p>
        <div className="mt-3 space-y-1">
          {rows.map((r) => (
            <div key={r.hour} className="flex items-center gap-2 text-sm">
              <span className="w-10 tabular-nums">{r.hour}시</span>
              <div className="h-4 rounded bg-night" style={{ width: `${(r.boardings / max) * 70}%` }} />
              <span className="whitespace-nowrap tabular-nums text-muted">{r.boardings.toLocaleString()}명</span>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="font-bold">달빛 딜 등록 <span className="text-xs font-normal text-muted">목표 30초</span></h2>
        <form action={submit} className="mt-3 grid gap-2">
          <select name="kind" className="rounded-lg border bg-white p-2">
            {Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <input name="title" required placeholder="예: 한 대 보내기 2인 세트" className="rounded-lg border bg-white p-2" />
          <input name="description" placeholder="한 줄 설명 (선택)" className="rounded-lg border bg-white p-2" />
          <input name="price" type="number" required placeholder="가격(원)" className="rounded-lg border bg-white p-2" />
          <div className="flex gap-2">
            <input name="startKst" type="time" defaultValue="21:00" className="flex-1 rounded-lg border bg-white p-2" />
            <input name="endKst" type="time" defaultValue="23:30" className="flex-1 rounded-lg border bg-white p-2" />
          </div>
          <button className="rounded-lg bg-night p-3 font-bold text-moon">등록</button>
          {msg && <p className="text-sm">{msg}</p>}
        </form>
        <p className="mt-2 text-xs text-muted">앱은 예약만 받고, 결제는 가게에서 서울페이(달빛상품권)로 합니다.</p>
      </section>

      <section className="mt-8">
        <h2 className="font-bold">등록된 딜</h2>
        <ul className="mt-2 space-y-2 text-sm">
          {deals.filter((d) => d.storeId === storeId).map((d) => (
            <li key={d.id} className="rounded-lg bg-white p-3">
              <b>{d.title}</b> · {KIND_LABEL[d.kind]} · {d.price.toLocaleString()}원 · {d.startKst}~{d.endKst}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
