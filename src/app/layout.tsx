import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "달빛막차",
  description: "버스 타기 전까지, 사당 골목에서 보낼 시간을 거꾸로 계산해 드립니다",
  appleWebApp: { capable: true, title: "달빛막차", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#121a2e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full">
        <div className="mx-auto min-h-dvh max-w-md">{children}</div>
      </body>
    </html>
  );
}
