import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "코스프레 커뮤니티 · 사진 갤러리 · 제작 팁 · 행사 후기",
  description:
    "스튜디오·행사 코스프레 사진 자랑, 가발 세팅·메이크업·소품 제작 노하우, 서코·일페 행사 후기와 코스어 자유 소통 타임라인 커뮤니티.",
  keywords: [
    "코스프레 커뮤니티",
    "코스프레 사진 갤러리",
    "가발 세팅 팁",
    "코스프레 메이크업 팁",
    "서코 후기",
    "일페 후기",
    "스튜디오 추천",
  ],
  alternates: {
    canonical: "/community",
  },
  openGraph: {
    title: "코스프레 커뮤니티 · 사진 갤러리 · 제작 팁 · 행사 후기",
    description:
      "코스프레 사진 공유부터 가발·메이크업·소품 제작 팁, 행사 후기까지 실시간으로 소통하는 코스라운지 커뮤니티.",
    url: "/community",
    images: [
      {
        url: "/images/gallery-opera.jpg",
        width: 1200,
        height: 630,
        alt: "코스라운지 코스프레 커뮤니티 갤러리",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "코스프레 커뮤니티 · 사진 갤러리 · 제작 팁 · 행사 후기",
    description:
      "코스프레 사진 갤러리, 가발·메이크업 제작 팁, 행사 후기 소통 타임라인.",
    images: ["/images/gallery-opera.jpg"],
  },
};

export default function CommunityLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "홈", path: "/" },
          { name: "커뮤니티", path: "/community" },
        ])}
      />
      {children}
    </>
  );
}
