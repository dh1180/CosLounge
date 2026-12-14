import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "코스친소 · 코스프레 계정 홍보",
  description:
    "주력 장르, 활동 지역, 즐코·퀄코 성향과 대표 코스프레 사진으로 코스어·사진사·작업자 계정을 발견하고 트친·팀코 동료를 사귀는 코스친소 보드.",
  keywords: [
    "코스친소",
    "코스프레 트친소",
    "코스어 계정 홍보",
    "코스프레 친구 찾기",
    "서코 트친소",
    "일페 트친소",
    "코스어 프로필",
  ],
  alternates: {
    canonical: "/promo",
  },
  openGraph: {
    title: "코스친소 · 코스프레 계정 홍보",
    description:
      "장르·성향·대표 코스프레 사진으로 나랑 잘 맞는 코스어·사진사·작업자 계정을 발견해 보세요.",
    url: "/promo",
    images: [
      {
        url: "/api/og?type=promo",
        width: 1200,
        height: 630,
        alt: "코스라운지 코스친소 · 계정 홍보",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "코스친소 · 코스프레 계정 홍보",
    description:
      "장르·활동 지역·대표 코스 사진으로 코스어와 작업자 계정을 만나는 코스친소 보드.",
    images: ["/api/og?type=promo"],
  },
};

export default function PromoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "홈", path: "/" },
          { name: "코스친소", path: "/promo" },
        ])}
      />
      {children}
    </>
  );
}
