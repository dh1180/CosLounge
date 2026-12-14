import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd, SITE_NAME } from "@/lib/seo";

export const metadata: Metadata = {
  title: {
    default: "팀코 구인 · 코스프레 팀원 모집",
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "원신, 붕괴: 스타레일, 명조, 블루 아카이브, 주술회전, 프로세카 등 작품·행사·캐릭터 공석별 코스프레 팀코 구인과 전담 사진사 모집 보드.",
  keywords: [
    "팀코 구인",
    "팀코스프레",
    "코스프레 팀원 모집",
    "서코 팀코",
    "일페 팀코",
    "부코 팀코",
    "스튜디오 팀코",
    "팀코 사진사 구인",
  ],
  alternates: {
    canonical: "/team",
  },
  openGraph: {
    title: "팀코 구인 · 코스프레 팀원 모집",
    description:
      "작품·행사·캐릭터 공석 필터로 함께할 팀코원과 전담 사진사를 빠르게 찾는 코스라운지 팀코 구인 보드.",
    url: "/team",
    images: [
      {
        url: "/api/og?type=team",
        width: 1200,
        height: 630,
        alt: "코스라운지 팀코 구인 보드",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "팀코 구인 · 코스프레 팀원 모집",
    description:
      "작품·행사·캐릭터 공석별로 한눈에 확인하는 코스프레 팀코 구인 보드.",
    images: ["/api/og?type=team"],
  },
};

export default function TeamLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "홈", path: "/" },
          { name: "팀코 구인", path: "/team" },
        ])}
      />
      {children}
    </>
  );
}
