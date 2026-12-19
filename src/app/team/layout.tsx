import type { Metadata } from "next";
import { connection } from "next/server";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd, SITE_NAME } from "@/lib/seo";

export const metadata: Metadata = {
  title: {
    default: "팀코 구인 · 코스프레 팀원 모집",
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "코믹월드와 일러스타 페스 등 행사별 팀코 모집과 대타 구인 글을 찾아보세요. 작품과 캐릭터로 검색하고 회원 모집글의 공석이나 X 원문을 확인할 수 있어요.",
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

export default async function TeamLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Render useSearchParams and the public board in the first HTML response.
  await connection();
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
