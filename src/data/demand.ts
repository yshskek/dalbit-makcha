// 정류장 시간대별 승차 예상 (상인 화면 '오늘 밤 수요 예보').
// 출처: 경기도_광역버스 노선별 정류장별 시간대별 승하차 인원(공공데이터포털 15163060), 2025년 평일 팀 집계.
// ⚠️ 기획서에 실린 값은 18시대 3,328명, 21시~새벽 합계 5,705명(사당 정류장 전체),
//    4번 출구 정류장 밤 2,964명뿐이다. 아래 시간대별 분배는 그 합계에 맞춘 '가정' 시연값이며,
//    scripts/data/aggregate_demand.py 결과(JSON)로 교체해야 한다.

export interface HourlyDemand {
  hour: number; // KST 시(0~23)
  boardings: number;
  real: boolean; // 실데이터 값이면 true, 가정이면 false
}

export const DEMAND: Record<string, HourlyDemand[]> = {
  "sadang-4": [
    { hour: 17, boardings: 1800, real: false },
    { hour: 18, boardings: 2600, real: false },
    { hour: 19, boardings: 2100, real: false },
    { hour: 20, boardings: 1500, real: false },
    { hour: 21, boardings: 1000, real: false },
    { hour: 22, boardings: 900, real: false },
    { hour: 23, boardings: 700, real: false },
    { hour: 0, boardings: 300, real: false },
    { hour: 1, boardings: 64, real: false },
  ],
  "sadang-9": [
    { hour: 18, boardings: 728, real: false },
    { hour: 21, boardings: 300, real: false },
    { hour: 22, boardings: 250, real: false },
    { hour: 23, boardings: 191, real: false },
  ],
};
