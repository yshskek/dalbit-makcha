// 기능 1~3: 한 대 보내기 / 릴레이 패스 / 웨이팅 송객. 전부 역산 엔진(reverse.ts) 결과 위에서 돈다.

import type { Arrival, Store, StoreCategory } from "./types";
import { reverseTimeline, type ReverseInput } from "./reverse";
import { transferDeadline } from "./transfer";
import { kstToday, MIN, minutesBetween } from "./time";

// ───────── 1 · 한 대 보내기 ─────────
export interface SendOneSuggestion {
  bus: Arrival;
  skipped: number; // 몇 대를 보내는가
  gainMin: number; // 늘어나는 골목 시간
}

/**
 * 환승 인정 시간 안에서 가장 늦게 탈 수 있는 같은 노선 버스를 고른다.
 * 21시 이전(30분)은 짧게, 이후(60분)는 길게 — 정책은 transfer.ts가 결정.
 */
export function suggestSendOne(arrivals: Arrival[], routeName: string, alightAt: number): SendOneSuggestion | null {
  const deadline = transferDeadline(alightAt);
  const sameRoute = arrivals.filter((a) => a.routeName === routeName && a.departAt >= alightAt);
  if (sameRoute.length < 2) return null;
  const fits = sameRoute.filter((a) => a.departAt <= deadline);
  if (fits.length < 2) return null;
  const pick = fits[fits.length - 1];
  return {
    bus: pick,
    skipped: fits.length - 1,
    gainMin: minutesBetween(sameRoute[0].departAt, pick.departAt),
  };
}

// ───────── 가게별 역산 ─────────
export interface StoreFit {
  store: Store;
  freeMin: number; // 마지막 주문까지 남은 분 (웨이팅 반영 전)
  fitsWithWait: boolean; // 웨이팅까지 감안해도 들어가는가
}

export function fitStores(stores: Store[], stopId: string, bus: Arrival, now: number, alightAt?: number): StoreFit[] {
  return stores
    .filter((s) => s.walkMinToStop[stopId] !== undefined)
    .map((store) => {
      const input: ReverseInput = {
        now,
        busDepartAt: bus.departAt,
        transferDeadlineAt: alightAt !== undefined ? transferDeadline(alightAt) : undefined,
        storeCloseAt: kstToday(store.closeKst, now),
        walkMin: store.walkMinToStop[stopId],
        prepMin: store.prepMin + store.stayMin,
      };
      const r = reverseTimeline(input);
      return { store, freeMin: r.freeMin, fitsWithWait: r.freeMin >= store.waitMin };
    })
    // 시간 안에 못 들어가는 가게도 목록에 남긴다(흐리게 표시 + 송객 대상) — 들어가는 곳이 위로
    .sort((a, b) => Number(b.fitsWithWait) - Number(a.fitsWithWait) || b.freeMin - a.freeMin);
}

// ───────── 2 · 릴레이 패스 ─────────
export interface RelayCourse {
  level: 1 | 2 | 3;
  stops: Store[]; // 마지막 결승선은 정류장(화면에서 QR)
  totalMin: number;
}

const COURSE_PLAN: Record<1 | 2 | 3, StoreCategory[][]> = {
  1: [["takeout", "dessert"]], // 20분: 포장 한 가지
  2: [["meal"], ["dessert", "cafe", "takeout"]], // 40분: 식사 → 디저트·커피 포장
  3: [["meal"], ["experience"], ["dessert", "cafe"]], // 60분: 식사 → 체험·산책 → 디저트
};

export function relayLevel(freeMin: number): 1 | 2 | 3 | null {
  if (freeMin >= 60) return 3;
  if (freeMin >= 40) return 2;
  if (freeMin >= 20) return 1;
  return null;
}

/** 남은 시간(지금 → 정류장 도착)에 맞춰 서로 다른 가게를 잇는 코스를 그리디하게 짠다. */
export function buildRelay(stores: Store[], stopId: string, availableMin: number): RelayCourse | null {
  const level = relayLevel(availableMin);
  if (!level) return null;
  const picked: Store[] = [];
  let used = 0;
  const plan = COURSE_PLAN[level];
  plan.forEach((cats, idx) => {
    const isLast = idx === plan.length - 1;
    const candidates = stores
      .filter((s) => cats.includes(s.category) && !picked.includes(s) && s.waitMin === 0)
      .map((s) => {
        const cost = s.prepMin + s.stayMin + (isLast ? s.walkMinToStop[stopId] ?? 99 : 3); // 가게 간 이동 3분 가정
        return { s, cost };
      })
      .filter(({ cost }) => used + cost <= availableMin)
      .sort((a, b) => a.cost - b.cost);
    if (candidates[0]) {
      picked.push(candidates[0].s);
      used += candidates[0].cost;
    }
  });
  return picked.length ? { level, stops: picked, totalMin: used } : null;
}

// ───────── 3 · 웨이팅 송객 ─────────
export interface Referral {
  from: Store;
  to: StoreFit[];
}

/** 웨이팅이 이 손님의 마지막 주문 시각을 넘기면, 같은 시간 안에 들어가는 근처 가게를 제안 */
export function referralFor(target: Store, fits: StoreFit[]): Referral | null {
  const me = fits.find((f) => f.store.id === target.id);
  if (me && me.fitsWithWait) return null;
  const sameKind = (c: StoreCategory) =>
    c === target.category || (target.category === "meal" && c === "takeout");
  const to = fits.filter((f) => f.store.id !== target.id && f.fitsWithWait && sameKind(f.store.category)).slice(0, 2);
  return to.length ? { from: target, to } : null;
}

export const REFERRAL_POINT = 500; // 손님을 넘긴 가게가 받는 상권 공동 포인트(가정)

export { MIN };
