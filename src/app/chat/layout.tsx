import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "1:1 매칭 채팅",
  description:
    "팀코 합류 신청 및 메쿠사·사진사·가발·수주 작업자 예약 협의를 위한 코스라운지 1:1 채팅.",
  alternates: {
    canonical: "/chat",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
