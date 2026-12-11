"""가게 → 정류장 도보 시간(분) 계산.

입력: 서울시 도보 네트워크 공간정보(열린데이터광장 OA-21208) — 노드/링크 파일
      가게·정류장 좌표 CSV (data/raw/points.csv: id,kind,lon,lat  kind=store|stop)
출력: src/data/walk.generated.json  {store_id: {stop_id: 분}}

실행: pip install geopandas networkx shapely && python -I scripts/data/walk_times.py <links.shp> data/raw/points.csv

보행 속도 4km/h(약 67m/분), 올림. 신호 대기는 반영하지 않으므로 결과에 +1분 여유.
⚠️ 링크 파일의 시작·끝 노드 컬럼명은 파일을 열어 확인 후 맞출 것.
"""
import json
import math
import sys
from pathlib import Path

import geopandas as gpd
import networkx as nx
import pandas as pd
from shapely.geometry import Point

WALK_M_PER_MIN = 67


def main(links_path: str, points_path: str) -> None:
    links = gpd.read_file(links_path).to_crs(5186)  # 미터 단위 좌표계
    g = nx.Graph()
    for geom in links.geometry:
        coords = list(geom.coords)
        a, b = coords[0], coords[-1]
        g.add_edge(a, b, w=geom.length)

    nodes = list(g.nodes)
    pts = pd.read_csv(points_path)
    gpts = gpd.GeoDataFrame(pts, geometry=[Point(xy) for xy in zip(pts.lon, pts.lat)], crs=4326).to_crs(5186)

    def nearest(p: Point):
        return min(nodes, key=lambda n: (n[0] - p.x) ** 2 + (n[1] - p.y) ** 2)

    gpts["node"] = gpts.geometry.apply(nearest)
    stops = gpts[gpts.kind == "stop"]
    stores = gpts[gpts.kind == "store"]

    out: dict[str, dict[str, int]] = {}
    for _, s in stores.iterrows():
        dist = nx.single_source_dijkstra_path_length(g, s.node, weight="w")
        out[s.id] = {
            st.id: math.ceil(dist.get(st.node, math.inf) / WALK_M_PER_MIN) + 1
            for _, st in stops.iterrows()
            if st.node in dist
        }
    dest = Path("src/data/walk.generated.json")
    dest.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"가게 {len(out)}곳 → {dest}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
