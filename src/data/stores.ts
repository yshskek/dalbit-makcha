import type { Store } from "@/lib/types";

// ⚠️ 전부 가상의 시연용 가게(가정값). 실제 가게명은 상인 동의 후에만 넣는다.
//    walkMinToStop 은 도보 네트워크(OA-21208)로 계산해 scripts/data/walk_times.py 결과로 교체.
//    avgTicket 은 상권분석 추정매출 ÷ 건수(기획서 15쪽: 사당1동 먹자골목 밤 약 6.9만 원) 근처로 둔 가정.
export const STORES: Store[] = [
  { id: "s1", name: "오락 고깃집", category: "meal", area: "사당오락 달빛야장", walkMinToStop: { "sadang-4": 7, "sadang-9": 9 }, prepMin: 22, stayMin: 40, waitMin: 25, closeKst: "23:30", avgTicket: 69000 },
  { id: "s2", name: "골목 국밥", category: "meal", area: "사당오락 달빛야장", walkMinToStop: { "sadang-4": 5, "sadang-9": 8 }, prepMin: 8, stayMin: 20, waitMin: 0, closeKst: "00:30", avgTicket: 11000 },
  { id: "s3", name: "달빛 분식", category: "takeout", area: "사당오락 달빛야장", walkMinToStop: { "sadang-4": 4, "sadang-9": 7 }, prepMin: 5, stayMin: 0, waitMin: 0, closeKst: "00:00", avgTicket: 8000 },
  { id: "s4", name: "먹자 닭강정", category: "takeout", area: "사당1동 먹자골목", walkMinToStop: { "sadang-4": 9, "sadang-9": 4 }, prepMin: 10, stayMin: 0, waitMin: 5, closeKst: "00:30", avgTicket: 15000 },
  { id: "s5", name: "야장 붕어빵", category: "dessert", area: "사당오락 달빛야장", walkMinToStop: { "sadang-4": 3, "sadang-9": 7 }, prepMin: 3, stayMin: 0, waitMin: 0, closeKst: "23:00", avgTicket: 4000 },
  { id: "s6", name: "골목 커피", category: "cafe", area: "사당1동 먹자골목", walkMinToStop: { "sadang-4": 8, "sadang-9": 3 }, prepMin: 4, stayMin: 15, waitMin: 0, closeKst: "23:00", avgTicket: 6000 },
  { id: "s7", name: "사당 꼬치", category: "meal", area: "사당1동 먹자골목", walkMinToStop: { "sadang-4": 10, "sadang-9": 5 }, prepMin: 15, stayMin: 30, waitMin: 0, closeKst: "01:00", avgTicket: 45000 },
  { id: "s8", name: "달빛 사진관", category: "experience", area: "사당오락 달빛야장", walkMinToStop: { "sadang-4": 6, "sadang-9": 9 }, prepMin: 0, stayMin: 15, waitMin: 0, closeKst: "23:00", avgTicket: 10000 },
];

export function getStore(id: string): Store | undefined {
  return STORES.find((s) => s.id === id);
}
