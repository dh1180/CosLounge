import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "메쿠사 · 사진사 · 가발 · 수주 작업자 프로필 등록",
  description:
    "수수료 없이 X(트위터) 기존 글을 붙여넣어 10초 만에 메쿠사·사진사·가발 세팅·의상 소품 수주 프로필과 단가표, 행사 예약 가능 일정을 등록하세요.",
  keywords: [
    "메쿠사 프로필 등록",
    "코스프레 사진사 등록",
    "가발 세팅사 등록",
    "코스프레 수주 등록",
    "코스라운지 작업자 등록",
  ],
  alternates: {
    canonical: "/partner",
  },
  openGraph: {
    title: "메쿠사 · 사진사 · 가발 · 수주 작업자 프로필 등록",
    description:
      "수수료 0원, X 글 붙여넣기로 10초 만에 작업자 프로필과 단가표를 정리해 예약 문의를 받아보세요.",
    url: "/partner",
    images: [
      {
        url: "/api/og?type=partner",
        width: 1200,
        height: 630,
        alt: "코스라운지 작업자 프로필 등록 안내",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "메쿠사 · 사진사 · 가발 · 수주 작업자 프로필 등록",
    description:
      "X 글 붙여넣기로 10초 만에 메쿠사·사진사·가발·수주 작업자 프로필을 등록하세요.",
    images: ["/api/og?type=partner"],
  },
};

export default function PartnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "홈", path: "/" },
          { name: "작업자 등록", path: "/partner" },
        ])}
      />
      {children}
    </>
  );
}
