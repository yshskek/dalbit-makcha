// 달빛막차 공통 타입. 시각은 모두 epoch ms(number)로 다루고, 화면에서만 KST로 표시한다.

export type StoreCategory = "meal" | "takeout" | "dessert" | "cafe" | "experience";

export interface Stop {
  id: string; // 우리 서비스 내부 ID (QR에 들어감)
  name: string;
  exit: string; // "4번 출구" 등
  gyeonggiStationId: string; // 경기 버스 API의 stationId — 실제 값으로 채워야 함
  routes: RouteInfo[];
}

export interface RouteInfo {
  routeName: string; // "7770"
  gyeonggiRouteId: string; // 경기 버스 API routeId — 실제 값으로 채워야 함
  destination: string;
  intervalMin: number; // 배차 간격(추정). API가 2대까지만 주므로 그 뒤 버스 추정에 사용
  lastBusKst: string; // "01:10" 막차 시각(가정 — 실데이터로 교체)
}

export interface Arrival {
  routeName: string;
  departAt: number; // 정류장 도착(=탑승) 예정 시각
  source: "api" | "estimate" | "mock";
  remainingSeats?: number;
}

export interface Store {
  id: string;
  name: string;
  category: StoreCategory;
  area: string; // 상권 이름
  walkMinToStop: Record<string, number>; // stopId → 도보 분 (도보 네트워크 OA-21208로 계산 예정)
  prepMin: number; // 조리·포장 시간 (상인 입력)
  stayMin: number; // 매장 체류 예상 시간 (식사 등)
  waitMin: number; // 현재 웨이팅 (상인 입력, 실시간)
  closeKst: string; // "23:00" 마지막 주문 마감
  avgTicket: number; // 건당 결제액(원)
}

export interface Deal {
  id: string;
  storeId: string;
  title: string; // "한 대 보내기 2인 세트"
  description: string;
  price: number;
  startKst: string;
  endKst: string;
  kind: "send-one" | "before-last" | "relay";
  createdAt: number;
}

export type TimelineStepKey = "lastOrder" | "pay" | "leaveStore" | "arriveStop" | "board";

export interface TimelineStep {
  key: TimelineStepKey;
  at: number;
  label: string;
  detail: string;
}

export interface ReverseResult {
  ok: boolean; // 지금 주문해도 시간 안에 들어오는가
  anchor: number; // 기준 시각(버스·환승 마감·가게 마감 중 가장 이른 것)
  anchorReason: "bus" | "transfer" | "storeClose";
  freeMin: number; // 지금부터 마지막 주문까지 남은 분
  steps: TimelineStep[];
}
