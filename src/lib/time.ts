// KST 시각 유틸. 서버(Vercel)는 UTC로 돌기 때문에 시간대를 반드시 명시한다.

export const MIN = 60_000;
const KST_OFFSET = 9 * 60 * MIN;

/** epoch ms → KST 기준 { hour, minute } */
export function kstParts(t: number): { hour: number; minute: number } {
  const d = new Date(t + KST_OFFSET);
  return { hour: d.getUTCHours(), minute: d.getUTCMinutes() };
}

/** "23:42" 형식 표시 */
export function fmtKst(t: number): string {
  const { hour, minute } = kstParts(t);
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/**
 * "HH:MM"(KST)을 now 이후 가장 가까운 epoch ms로 바꾼다.
 * 막차 "01:10"처럼 자정을 넘는 시각은 저녁(now가 12시 이후)이면 다음 날로 본다.
 */
export function kstToday(hhmm: string, now: number): number {
  const [h, m] = hhmm.split(":").map(Number);
  const { hour, minute } = kstParts(now);
  const nowMinOfDay = hour * 60 + minute;
  let targetMinOfDay = h * 60 + m;
  // 오후에 새벽 시각을 가리키면 다음 날
  if (hour >= 12 && h < 12) targetMinOfDay += 24 * 60;
  return now + (targetMinOfDay - nowMinOfDay) * MIN - (now % MIN);
}

/**
 * 시연 모드: ?demo=22:00 이면 '지금'을 그 KST 시각으로 옮기는 오프셋(ms).
 * 본선 심사가 낮에 있어도 밤 시나리오를 그대로 보여 주기 위함.
 */
export function demoOffset(demo: string | null | undefined, realNow: number): number {
  if (!demo || !/^([01]\d|2[0-3]):[0-5]\d$/.test(demo)) return 0;
  const [h, m] = demo.split(":").map(Number);
  const { hour, minute } = kstParts(realNow);
  return ((h * 60 + m) - (hour * 60 + minute)) * MIN;
}

/** 서버 컴포넌트용: 시연 오프셋을 반영한 현재 시각 */
export function resolveNow(demo: string | null | undefined): { now: number; offset: number } {
  const real = Date.now();
  const offset = demoOffset(demo, real);
  return { now: real + offset, offset };
}

export function minutesBetween(from: number, to: number): number {
  return Math.floor((to - from) / MIN);
}
