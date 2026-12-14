import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "계정 · 프라이버시 설정",
  description: "프로필 공개 범위, 차단 목록, 데이터 내보내기 및 회원 탈퇴 설정.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
