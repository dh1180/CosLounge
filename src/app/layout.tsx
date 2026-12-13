import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { CosMeetProvider } from "@/context/CosMeetContext";
import { AppShell } from "@/components/AppShell";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "코스밋 (CosMeet) — 팀코 · 메쿠 · 사진 · 가발 · 수주 · 코스친소",
  description:
    "흩어진 국내 코스프레 팀코 구인, 메쿠사·사진사·가발세팅·의상소품 수주 영업 및 구인, 계정 홍보와 행사 캘린더를 하나로 잇는 크리에이터 플랫폼",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <CosMeetProvider>
          <AppShell>{children}</AppShell>
        </CosMeetProvider>
      </body>
    </html>
  );
}
