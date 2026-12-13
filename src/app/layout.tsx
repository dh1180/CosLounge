import type { Metadata } from "next";
import { Noto_Sans_KR } from "next/font/google";
import "./globals.css";
import { CosMeetProvider } from "@/context/CosMeetContext";
import { AppShell } from "@/components/AppShell";

const notoSansKr = Noto_Sans_KR({
  variable: "--font-noto-sans-kr",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "코스밋 (CosMeet) — 팀코 구인 · 메쿠 · 사진 · 가발 · 수주 · 코스친소",
  description:
    "국내 코스프레 공식 행사 일정, 팀코 슬롯 구인, 메쿠사·사진사·가발세팅·의상소품 수주 예약과 코스친소를 한곳에서",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" className={`${notoSansKr.variable} h-full`}>
      <head>
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-full flex flex-col">
        <CosMeetProvider>
          <AppShell>{children}</AppShell>
        </CosMeetProvider>
      </body>
    </html>
  );
}
