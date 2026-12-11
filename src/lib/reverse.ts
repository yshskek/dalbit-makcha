// 엔진 0 · 역산
// 타야 할 버스 시각에서 거꾸로 마지막 주문·계산·출발 시각을 잘라 준다. 모든 기능이 이 결과를 쓴다.

import type { ReverseResult, TimelineStep } from "./types";
import { MIN, minutesBetween } from "./time";

export interface ReverseInput {
  now: number;
  busDepartAt: number; // 선택한 버스의 정류장 도착 예정
  transferDeadlineAt?: number; // 환승 인정 마감 (없으면 무시)
  storeCloseAt?: number; // 가게 마지막 주문 마감
  walkMin: number; // 가게 → 정류장 도보
  prepMin: number; // 조리·포장
  payMin?: number; // 결제 (기본 3분)
  safetyMin?: number; // 정류장 안전 여유 (기본 5분, 보수적으로)
}

export const DEFAULT_PAY_MIN = 3;
export const DEFAULT_SAFETY_MIN = 5;

export function reverseTimeline(input: ReverseInput): ReverseResult {
  const payMin = input.payMin ?? DEFAULT_PAY_MIN;
  const safetyMin = input.safetyMin ?? DEFAULT_SAFETY_MIN;

  // 1) 탑승 기준 시각 = 버스와 환승 마감 중 이른 쪽.
  //    (환승 마감보다 늦은 버스는 원래 제안하면 안 되지만, 방어적으로 처리)
  let board = input.busDepartAt;
  let anchorReason: ReverseResult["anchorReason"] = "bus";
  if (input.transferDeadlineAt !== undefined && input.transferDeadlineAt < board) {
    board = input.transferDeadlineAt;
    anchorReason = "transfer";
  }

  const arriveStop = board - safetyMin * MIN;
  const leaveStore = arriveStop - input.walkMin * MIN;
  const pay = leaveStore - payMin * MIN;
  let lastOrder = pay - input.prepMin * MIN;

  // 2) 가게 마감이 더 이르면 마지막 주문은 가게 마감에 묶인다.
  if (input.storeCloseAt !== undefined && input.storeCloseAt < lastOrder) {
    lastOrder = input.storeCloseAt;
    anchorReason = "storeClose";
  }

  const steps: TimelineStep[] = [
    { key: "board", at: board, label: "버스 탑승", detail: "버스 API 도착 예정" },
    { key: "arriveStop", at: arriveStop, label: "정류장 도착", detail: `안전 여유 ${safetyMin}분` },
    { key: "leaveStore", at: leaveStore, label: "가게에서 출발", detail: `도보 ${input.walkMin}분` },
    { key: "pay", at: pay, label: "계산", detail: `결제 ${payMin}분` },
    { key: "lastOrder", at: lastOrder, label: "마지막 주문", detail: `조리·포장 ${input.prepMin}분` },
  ];

  return {
    ok: lastOrder >= input.now,
    anchor: anchorReason === "storeClose" ? lastOrder : board,
    anchorReason,
    freeMin: minutesBetween(input.now, lastOrder),
    steps,
  };
}

/** 지금 이 순간 이용자에게 보여줄 한 줄 안내 */
export function currentInstruction(result: ReverseResult, now: number): string {
  const at = (k: TimelineStep["key"]) => result.steps.find((s) => s.key === k)!.at;
  if (!result.ok) return "이 버스 전에는 시간이 부족해요";
  if (now < at("lastOrder")) return "지금 주문하세요";
  if (now < at("pay")) return "음식을 기다리는 중이에요";
  if (now < at("leaveStore")) return "계산하세요";
  if (now < at("arriveStop")) return "지금 출발하세요";
  if (now < at("board")) return "정류장에서 버스를 기다리세요";
  return "버스가 떠났어요 — 다음 차나 심야버스를 확인하세요";
}
