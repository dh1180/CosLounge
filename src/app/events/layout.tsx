import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { connection } from "next/server";
import { buildBreadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "코스프레 행사 일정 · 코믹월드와 일러스타 페스",
  description:
    "서울코믹월드(서코), 수원코믹, 부산코믹월드(부코), 일러스타 페스(일페)의 날짜와 장소를 확인하세요. 행사별 팀코 모집글과 주최 측 예매 안내를 모았어요.",
  keywords: [
    "코스프레 행사 일정",
    "서울코믹월드",
    "서코 일정",
    "일러스타 페스",
    "일페 일정",
    "부산코믹월드",
    "부코 일정",
    "대전 디쿠",
    "플레이엑스포",
    "AGF 일정",
  ],
  alternates: {
    canonical: "/events",
  },
  openGraph: {
    title: "코스프레 행사 일정 · 코믹월드와 일러스타 페스",
    description:
      "국내 주요 코스프레 행사 일정, 탈의실·소품 규격 안내, 행사별 팀코와 메쿠사·사진사 예약 현황을 한곳에서 확인하세요.",
    url: "/events",
    images: [
      {
        url: "/api/og?type=events",
        width: 1200,
        height: 630,
        alt: "코스라운지 국내 공식 코스프레 행사 일정",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "코스프레 행사 일정 · 코믹월드와 일러스타 페스",
    description:
      "서울코믹월드·일러스타 페스·부산코믹월드·플레이엑스포·AGF 공식 일정과 행사별 팀코·작업자 현황.",
    images: ["/api/og?type=events"],
  },
};

export default async function EventsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "홈", path: "/" },
          { name: "공식 행사 일정", path: "/events" },
        ])}
      />
      {children}
    </>
  );
}
