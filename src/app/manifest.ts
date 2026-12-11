import type { MetadataRoute } from "next";

// PWA: 홈 화면에 추가 가능. 오프라인 캐시(서비스 워커)는 실시간 버스 정보 특성상 MVP에서 생략.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "달빛막차",
    short_name: "달빛막차",
    description: "광역버스 타기 전 골목 시간 역산",
    start_url: "/",
    display: "standalone",
    background_color: "#121a2e",
    theme_color: "#121a2e",
    icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
