import { kstParts, MIN } from "./time";

/**
 * 수도권 통합환승 인정 시간.
 * 하차 후 30분, 21시~다음 날 07시 하차는 60분 (서울시 교통 누리집 '통합환승 할인제도').
 * 정책이 바뀌면 이 함수만 고친다.
 */
export function transferWindowMin(alightAt: number): number {
  const { hour } = kstParts(alightAt);
  return hour >= 21 || hour < 7 ? 60 : 30;
}

/** 지하철에서 내린 시각 → 버스를 타야 환승 할인이 유지되는 마감 시각 */
export function transferDeadline(alightAt: number): number {
  return alightAt + transferWindowMin(alightAt) * MIN;
}
