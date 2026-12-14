import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { upcoming } from "@/lib/events-data";
import { buildBreadcrumbJsonLd, buildEventsJsonLd } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "공식 코스프레 행사 일정 · 서코 · 일페 · 부코 · AGF",
  description:
    "서울코믹월드(서코), 일러스타 페스(일페), 부산코믹월드(부코), 대전 디쿠, 플레이엑스포, AGF 등 국내 공식 코스프레 행사 일정과 소품 반입 규격·팀코·작업자 현황을 한눈에 확인하세요.",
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
    title: "공식 코스프레 행사 일정 · 서코 · 일페 · 부코 · AGF",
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
    title: "공식 코스프레 행사 일정 · 서코 · 일페 · 부코 · AGF",
    description:
      "서울코믹월드·일러스타 페스·부산코믹월드·플레이엑스포·AGF 공식 일정과 행사별 팀코·작업자 현황.",
    images: ["/api/og?type=events"],
  },
};

export default function EventsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <JsonLd data={buildEventsJsonLd(upcoming())} />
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
