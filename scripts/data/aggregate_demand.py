"""경기 광역버스 정류장별 시간대별 승차 → 정류장·시간대 평일 평균 JSON.

입력: 공공데이터포털 15163060 CSV (월별 파일을 data/raw/ 에 넣기)
출력: src/data/demand.generated.json  → src/data/demand.ts 에서 불러와 가정값을 대체

실행: pip install pandas && python -I scripts/data/aggregate_demand.py data/raw/*.csv

⚠️ CSV 컬럼명은 파일을 열어 확인한 뒤 COLS 를 맞출 것 (아래는 예상 이름).
"""
import json
import sys
from pathlib import Path

import pandas as pd

COLS = {
    "date": "기준일자",       # YYYYMMDD
    "station": "정류소명",
    "station_id": "정류소ID",
    "hour": "시간대",         # 0~23
    "board": "승차인원",
}
# 우리 정류장 ID ↔ 경기 정류소 ID (stops.ts의 gyeonggiStationId 와 같은 값)
STOP_MAP: dict[str, str] = {
    # "2xxxxxxxx": "sadang-4",
}


def main(paths: list[str]) -> None:
    df = pd.concat([pd.read_csv(p, encoding="cp949", dtype=str) for p in paths])
    df = df.rename(columns={v: k for k, v in COLS.items()})
    df["date"] = pd.to_datetime(df["date"], format="%Y%m%d")
    df = df[df["date"].dt.weekday < 5]  # 평일만
    df["hour"] = df["hour"].astype(int)
    df["board"] = pd.to_numeric(df["board"], errors="coerce").fillna(0)
    df = df[df["station_id"].isin(STOP_MAP)]

    days = df["date"].nunique()
    agg = df.groupby(["station_id", "hour"])["board"].sum().div(days).round().astype(int)

    out: dict[str, list[dict]] = {}
    for (sid, hour), v in agg.items():
        out.setdefault(STOP_MAP[sid], []).append({"hour": int(hour), "boardings": int(v), "real": True})
    dest = Path("src/data/demand.generated.json")
    dest.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"평일 {days}일 집계 → {dest}")


if __name__ == "__main__":
    main(sys.argv[1:])
