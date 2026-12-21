import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicIntro } from "@/components/PublicIntro";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd, buildTeamPostJsonLd } from "@/lib/seo";
import {
  checkTeamPostExistsForNotFound,
  getPublicTeamPostForSeo,
} from "@/lib/supabase/server-queries";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const post = await getPublicTeamPostForSeo(id);

  if (!post || post.visibility !== "public") {
    const exists = await checkTeamPostExistsForNotFound(id);
    if (!exists) notFound();
    return {
      title: "팀코 모집글",
      description: "코스라운지 코스프레 팀코 모집 상세 페이지입니다.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const openSlots = post.slots.filter((s) => s.status === "open");
  const openSummary =
    openSlots.length > 0
      ? `공석 ${openSlots.length}자리 (${openSlots
          .map((s) => s.characterName)
          .slice(0, 4)
          .join(", ")})`
      : "전원 확정";

  const description =
    `[${post.genre}] ${post.targetDate} · ${post.region} · ${openSummary}. ${post.description}`.slice(
      0,
      160
    );

  const ogImageUrl = `/api/og?type=team&id=${encodeURIComponent(post.id)}&v=${encodeURIComponent(post.createdAt || "2")}`;

  return {
    title: post.title,
    description,
    keywords: [
      post.genre,
      `${post.genre} 팀코`,
      "팀코 구인",
      "코스프레 팀원 모집",
      post.region,
      ...openSlots.map((s) => s.characterName),
    ],
    alternates: {
      canonical: `/team/${post.id}`,
    },
    openGraph: {
      type: "article",
      title: post.title,
      description,
      url: `/team/${post.id}`,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${post.title} — ${post.genre} 팀코 모집`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function TeamDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const post = await getPublicTeamPostForSeo(id);

  if (!post || post.visibility !== "public") {
    const exists = await checkTeamPostExistsForNotFound(id);
    if (!exists) notFound();
    return <>{children}</>;
  }

  return (
    <>
      <JsonLd data={buildTeamPostJsonLd(post)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "홈", path: "/" },
          { name: "팀코 구인", path: "/team" },
          { name: post.title, path: `/team/${post.id}` },
        ])}
      />
      <PublicIntro preview={
        <article className="cm-panel space-y-3 p-6">
          <p className="text-sm text-[var(--sub)]">{post.genre} · {post.targetDate} · {post.region}</p>
          <h1 className="page-heading">{post.title}</h1>
          <p className="whitespace-pre-line break-words">{post.description}</p>
          <p>모집 배역 · {post.slots.filter(slot => slot.status === "open").map(slot => slot.characterName).join(", ") || "공석 없음"}</p>
        </article>
      }>{children}</PublicIntro>
    </>
  );
}
