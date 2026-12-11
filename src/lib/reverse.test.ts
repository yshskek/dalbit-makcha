import { describe, expect, it } from "vitest";
import { reverseTimeline, currentInstruction } from "./reverse";
import { fmtKst, kstToday } from "./time";
import { transferWindowMin } from "./transfer";

// 기획서 8쪽 예시: 7770 23:42 출발, 도보 7분, 결제 3분, 조리 22분, 여유 5분
// → 23:37 정류장, 23:30 출발, 23:27 계산, 23:05 마지막 주문
const base = Date.UTC(2026, 11, 18, 13, 0); // 2026-12-18 22:00 KST

describe("reverseTimeline", () => {
  it("기획서 예시와 같은 시각을 낸다", () => {
    const r = reverseTimeline({
      now: base,
      busDepartAt: kstToday("23:42", base),
      walkMin: 7,
      prepMin: 22,
    });
    const times = Object.fromEntries(r.steps.map((s) => [s.key, fmtKst(s.at)]));
    expect(times).toEqual({
      board: "23:42",
      arriveStop: "23:37",
      leaveStore: "23:30",
      pay: "23:27",
      lastOrder: "23:05",
    });
    expect(r.ok).toBe(true);
    expect(r.freeMin).toBe(65);
    expect(currentInstruction(r, base)).toBe("지금 주문하세요");
  });

  it("환승 마감이 버스보다 이르면 환승 마감 기준", () => {
    const r = reverseTimeline({
      now: base,
      busDepartAt: kstToday("23:42", base),
      transferDeadlineAt: kstToday("23:20", base),
      walkMin: 7,
      prepMin: 22,
    });
    expect(r.anchorReason).toBe("transfer");
    expect(fmtKst(r.steps.find((s) => s.key === "lastOrder")!.at)).toBe("22:43");
  });

  it("가게 마감이 더 이르면 마지막 주문이 가게 마감에 묶인다", () => {
    const r = reverseTimeline({
      now: base,
      busDepartAt: kstToday("23:42", base),
      storeCloseAt: kstToday("22:30", base),
      walkMin: 7,
      prepMin: 22,
    });
    expect(r.anchorReason).toBe("storeClose");
    expect(fmtKst(r.steps.find((s) => s.key === "lastOrder")!.at)).toBe("22:30");
  });

  it("이미 늦었으면 ok=false", () => {
    const r = reverseTimeline({
      now: kstToday("23:30", base),
      busDepartAt: kstToday("23:42", base),
      walkMin: 7,
      prepMin: 22,
    });
    expect(r.ok).toBe(false);
  });
});

describe("kstToday", () => {
  it("저녁에 새벽 막차는 다음 날로 본다", () => {
    const t = kstToday("01:10", base);
    expect(t - base).toBe((3 * 60 + 10) * 60_000);
  });
});

describe("transferWindowMin", () => {
  it("21시 이전 30분, 이후 60분", () => {
    expect(transferWindowMin(kstToday("18:00", base - 5 * 3600_000))).toBe(30);
    expect(transferWindowMin(base)).toBe(60);
  });
});
