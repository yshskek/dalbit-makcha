import Link from "next/link";
import { STOPS } from "@/data/stops";

// 첫 화면. 실제 이용은 정류장 QR(/s/[stopId])로 바로 들어오므로, 여기는 시연·선택용.
export default function Home() {
  return (
    <main className="px-5 py-10">
      <p className="text-xs font-bold tracking-widest text-moon">2026 서울 야간경제 해커톤 · 02 공공 상생</p>
      <h1 className="mt-6 text-5xl font-black">달빛막차</h1>
      <p className="mt-3 text-slate-300">
        지도 앱은 버스가 <b className="text-moon">언제</b> 오는지 알려줍니다.
        <br />
        달빛막차는 그 시간을 <b className="text-moon">어디서</b> 쓸지 알려줍니다.
      </p>

      <h2 className="mt-10 text-sm font-bold text-slate-400">정류장 QR 시연</h2>
      <ul className="mt-3 space-y-3">
        {STOPS.map((s) => (
          <li key={s.id}>
            <Link href={`/s/${s.id}`} className="block rounded-2xl bg-night-2 p-4 active:scale-[.99]">
              <div className="font-bold">
                {s.name} {s.exit}
              </div>
              <div className="mt-1 text-sm text-slate-400">{s.routes.map((r) => r.routeName).join(" · ")}</div>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-6 text-sm text-slate-400">
        시연 시각 바꾸기:{" "}
        <Link className="text-moon underline" href="/s/sadang-4?demo=18:00">퇴근길 18시</Link>{" · "}
        <Link className="text-moon underline" href="/s/sadang-4?demo=22:00">밤 22시</Link>
      </p>

      <Link href="/merchant" className="mt-8 block rounded-2xl border border-moon/40 p-4 text-moon">
        상인 화면 → 딜 등록 · 오늘 밤 수요 예보
      </Link>
    </main>
  );
}
