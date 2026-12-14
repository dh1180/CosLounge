import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "보관함",
  description: "저장한 팀코, 작업자, 행사, 커뮤니티 글을 모아보는 개인 보관함입니다.",
  alternates: { canonical: "/saved" },
  robots: {
    index: false,
    follow: false,
  },
};

export default function SavedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
