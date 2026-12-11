"use client";

import { useEffect, useMemo, useState } from "react";
import type { Arrival, Deal, Stop, Store } from "@/lib/types";
import { fmtKst, MIN, minutesBetween } from "@/lib/time";
import { transferDeadline, transferWindowMin } from "@/lib/transfer";
import { currentInstruction, reverseTimeline, DEFAULT_SAFETY_MIN } from "@/lib/reverse";
import { buildRelay, fitStores, referralFor, suggestSendOne, REFERRAL_POINT } from "@/lib/features";
import { kstToday } from "@/lib/time";
import { useNow } from "@/lib/useNow";

interface Props {
  stop: Stop;
  stores: Store[];
  initialArrivals: Arrival[];
  initialMode: "live" | "mock";
  initialDeals: Deal[];
  demo?: string; // 시연 시각 "22:00"
  offsetMs: number;
}

export default function StopView({ stop, stores, initialArrivals, initialMode, initialDeals, demo, offsetMs }: Props) {
  const realNow = useNow();
  const now = realNow === null ? null : realNow + offsetMs;
  const [arrivals, setArrivals] = useState(initialArrivals);
  const [mode, setMode] = useState(initialMode);
  const [deals, setDeals] = useState(initialDeals);
  const [routeName, setRouteName] = useState(stop.routes[0].routeName);
  const [alightAt, setAlightAt] = useState<number | null>(null); // 지하철 하차 시각(=QR 연 시각)
  const [busIdx, setBusIdx] = useState<number | null>(null);
  const [storeId, setStoreId] = useState<string | null>(null);

  // QR을 연 시각 = 지하철 하차 시각으로 본다 (렌더 중 1회 설정 — React 허용 패턴)
  if (alightAt === null && now !== null) setAlightAt(now);

  // 도착정보 30초(서버 캐시와 맞춤), 딜 10초 폴링
  // TODO(본선): 딜은 Supabase Realtime 구독으로 바꾸면 '즉시 반영'
  useEffect(() => {
    const bus = setInterval(async () => {
      const r = await fetch(`/api/arrivals?stop=${stop.id}${demo ? `&demo=${demo}` : ""}`).then((x) => x.json()).catch(() => null);
      if (r?.arrivals) {
        setArrivals(r.arrivals);
        setMode(r.mode);
      }
    }, 30_000);
    const dl = setInterval(async () => {
      const r = await fetch(`/api/deals`).then((x) => x.json()).catch(() => null);
      if (r?.deals) setDeals(r.deals);
    }, 10_000);
    return () => [bus, dl].forEach(clearInterval);
  }, [stop.id, demo]);

  const routeBuses = useMemo(
    () => arrivals.filter((a) => a.routeName === routeName && (now === null || a.departAt > now)),
    [arrivals, routeName, now],
  );
  const sendOne = useMemo(
    () => (alightAt ? suggestSendOne(arrivals, routeName, alightAt) : null),
    [arrivals, routeName, alightAt],
  );

  if (now === null || alightAt === null) return <Shell stop={stop}>불러오는 중…</Shell>;

  const deadline = transferDeadline(alightAt);
  const bus =
    busIdx !== null ? routeBuses[busIdx] : sendOne?.bus ?? routeBuses[0];
  const route = stop.routes.find((r) => r.routeName === routeName)!;
  const lastBus = kstToday(route.lastBusKst, now);

  if (!bus) return <Shell stop={stop}><MissedLast stop={stop} /></Shell>;

  const fits = fitStores(stores, stop.id, bus, now, alightAt);
  const availableToStop = minutesBetween(now, bus.departAt - DEFAULT_SAFETY_MIN * MIN);
  const relay = buildRelay(stores, stop.id, availableToStop);
  const selected = stores.find((s) => s.id === storeId) ?? null;
  const timeline = selected
    ? reverseTimeline({
        now,
        busDepartAt: bus.departAt,
        transferDeadlineAt: deadline,
        storeCloseAt: kstToday(selected.closeKst, now),
        walkMin: selected.walkMinToStop[stop.id],
        prepMin: selected.prepMin + selected.stayMin,
      })
    : null;
  const referral = selected ? referralFor(selected, fits) : null;

  return (
    <Shell stop={stop} mode={mode} demo={demo}>
      {/* 노선 선택 */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {stop.routes.map((r) => (
          <button
            key={r.routeName}
            onClick={() => { setRouteName(r.routeName); setBusIdx(null); }}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold ${r.routeName === routeName ? "bg-moon text-night" : "bg-night-2 text-slate-300"}`}
          >
            {r.routeName} <span className="font-normal opacity-70">{r.destination}</span>
          </button>
        ))}
      </div>

      {/* 세 개의 시계 */}
      <section className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
        <Clock label="막차" value={fmtKst(lastBus)} />
        <Clock label={`환승 인정 ${transferWindowMin(alightAt)}분`} value={`~${fmtKst(deadline)}`} />
        <Clock label="달빛상품권" value="17~24시" />
      </section>

      {/* 1 · 한 대 보내기 */}
      {sendOne && busIdx === null && (
        <section className="mt-4 rounded-2xl bg-moon p-4 text-night">
          <p className="text-xs font-bold">한 대 보내기</p>
          <p className="mt-1 text-lg font-black">
            {sendOne.skipped}대 보내고 {fmtKst(sendOne.bus.departAt)} 차를 타면 골목 시간 +{sendOne.gainMin}분
          </p>
          <p className="text-sm">환승 할인은 그대로, 덜 붐비는 버스로. 참여 가게 혜택이 열립니다.</p>
        </section>
      )}

      {/* 탈 버스 */}
      <section className="mt-4">
        <h2 className="text-sm font-bold text-slate-400">탈 버스</h2>
        <div className="mt-2 flex gap-2 overflow-x-auto">
          {routeBuses.slice(0, 6).map((a, i) => (
            <button
              key={a.departAt}
              onClick={() => setBusIdx(i)}
              disabled={a.departAt > deadline}
              className={`shrink-0 rounded-xl px-3 py-2 text-left ${a === bus ? "bg-white text-night" : "bg-night-2"} disabled:opacity-30`}
            >
              <div className="font-bold">{fmtKst(a.departAt)}</div>
              <div className="text-[10px] opacity-70">{a.source === "api" ? "실시간" : a.source === "estimate" ? "추정" : "모의"}</div>
            </button>
          ))}
        </div>
      </section>

      {/* 엔진 0 · 역산 타임라인 */}
      {timeline && selected && (
        <section className="mt-5 rounded-2xl bg-night-2 p-4">
          <p className="text-xs font-bold text-moon">{selected.name} 기준 역산</p>
          <p className="mt-1 text-2xl font-black">{currentInstruction(timeline, now)}</p>
          <ol className="mt-3 space-y-1">
            {[...timeline.steps].reverse().map((s) => (
              <li key={s.key} className={`flex justify-between text-sm ${s.at < now ? "opacity-40" : ""}`}>
                <span><b className="tabular-nums text-moon">{fmtKst(s.at)}</b> {s.label}</span>
                <span className="text-slate-400">{s.detail}</span>
              </li>
            ))}
          </ol>
          {!timeline.ok && <p className="mt-2 text-sm text-red-300">이 가게는 지금 주문하면 버스를 놓칠 수 있어요.</p>}
        </section>
      )}

      {/* 3 · 웨이팅 송객 */}
      {referral && (
        <section className="mt-3 rounded-2xl border border-moon/50 p-4">
          <p className="text-sm">
            <b>{referral.from.name}</b>{" "}
            {referral.from.waitMin > 0
              ? `웨이팅(${referral.from.waitMin}분)까지 기다리면 이 버스를 놓쳐요.`
              : "은 이 버스 전에 식사를 마치기 어려워요."}{" "}
            바로 들어갈 수 있는 곳:
          </p>
          <div className="mt-2 flex gap-2">
            {referral.to.map((f) => (
              <button key={f.store.id} onClick={() => setStoreId(f.store.id)} className="rounded-lg bg-moon px-3 py-1 text-sm font-bold text-night">
                {f.store.name}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-400">손님을 넘긴 가게는 상권 공동 포인트 {REFERRAL_POINT}P를 받습니다(가정).</p>
        </section>
      )}

      {/* 2 · 릴레이 패스 */}
      {relay && (
        <section className="mt-5">
          <h2 className="text-sm font-bold text-slate-400">릴레이 패스 {relay.level}단계 · 남은 {availableToStop}분</h2>
          <div className="mt-2 flex flex-wrap items-center gap-1 text-sm">
            {relay.stops.map((s) => (
              <span key={s.id} className="rounded-lg bg-night-2 px-2 py-1">{s.name}</span>
            ))}
            <span>→</span>
            <span className="rounded-lg bg-moon px-2 py-1 font-bold text-night">정류장 QR 완주</span>
          </div>
        </section>
      )}

      {/* 남은 시간 안의 가게 */}
      <section className="mt-5">
        <h2 className="text-sm font-bold text-slate-400">지금 들어갈 수 있는 가게</h2>
        <ul className="mt-2 space-y-2">
          {fits.map((f) => {
            const deal = deals.find((d) => d.storeId === f.store.id);
            return (
              <li key={f.store.id}>
                <button
                  onClick={() => setStoreId(f.store.id)}
                  className={`w-full rounded-xl p-3 text-left ${storeId === f.store.id ? "bg-white text-night" : "bg-night-2"} ${f.fitsWithWait ? "" : "opacity-50"}`}
                >
                  <div className="flex justify-between">
                    <b>{f.store.name}</b>
                    <span className="text-sm">{f.fitsWithWait ? `여유 ${f.freeMin - f.store.waitMin}분` : "시간 부족"}</span>
                  </div>
                  <div className="text-xs opacity-70">
                    {f.store.area} · 도보 {f.store.walkMinToStop[stop.id]}분{f.store.waitMin ? ` · 웨이팅 ${f.store.waitMin}분` : ""}
                  </div>
                  {deal && <div className="mt-1 text-xs font-bold text-moon">달빛 딜 · {deal.title} {deal.price.toLocaleString()}원</div>}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <MissedLast stop={stop} />
    </Shell>
  );
}

function Shell({ stop, mode, demo, children }: { stop: Stop; mode?: "live" | "mock"; demo?: string; children: React.ReactNode }) {
  return (
    <main className="px-4 py-6">
      <header className="mb-4 flex items-end justify-between">
        <div>
          <p className="text-xs font-bold text-moon">달빛막차</p>
          <h1 className="text-xl font-black">{stop.name} {stop.exit}</h1>
        </div>
        {mode && <span className="rounded bg-night-2 px-2 py-0.5 text-[10px] text-slate-400">{mode === "live" ? "실시간" : "모의 데이터"}{demo ? ` · 시연 ${demo}` : ""}</span>}
      </header>
      {children}
    </main>
  );
}

function Clock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-night-2 p-2">
      <div className="text-slate-400">{label}</div>
      <div className="mt-0.5 text-base font-bold tabular-nums">{value}</div>
    </div>
  );
}

// 막차를 놓쳤을 때 대안 (심야버스 번호는 OA-12913 등으로 확정 필요 — 지금은 지도 앱 링크만)
function MissedLast({ stop }: { stop: Stop }) {
  const q = encodeURIComponent(`${stop.name} 심야버스`);
  return (
    <section className="mt-8 rounded-2xl border border-slate-700 p-4 text-sm text-slate-300">
      막차를 놓쳤다면 → 심야버스·대안 경로 확인
      <div className="mt-2 flex gap-2">
        <a className="rounded-lg bg-night-2 px-3 py-1" href={`https://map.kakao.com/?q=${q}`} target="_blank" rel="noreferrer">카카오맵</a>
        <a className="rounded-lg bg-night-2 px-3 py-1" href={`https://map.naver.com/p/search/${q}`} target="_blank" rel="noreferrer">네이버 지도</a>
      </div>
    </section>
  );
}
