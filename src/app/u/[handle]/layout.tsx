import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicIntro } from "@/components/PublicIntro";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd, buildProfileJsonLd } from "@/lib/seo";
import {
  checkProfileExistsForNotFound,
  getPublicUserForSeo,
} from "@/lib/supabase/server-queries";
import { ROLE_LABEL_MAP } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const cleanHandle = handle.replace(/^@/, "");
  const user = await getPublicUserForSeo(cleanHandle);

  if (!user || user.visibility !== "public") {
    const exists = await checkProfileExistsForNotFound(cleanHandle);
    if (!exists) notFound();
    return {
      title: "코스라운지 프로필",
      description: "코스라운지 코스어 · 작업자 프로필 페이지입니다.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const roleLabels = user.roles.map((r) => ROLE_LABEL_MAP[r]).join(" · ");
  const title = `${user.nickname} (@${user.handle}) — ${roleLabels}`;
  const description =
    `[${user.region}] ${user.mainGenres.slice(0, 4).join(", ")} · ${user.bio}`.slice(
      0,
      160
    );
  const ogImageUrl = `/api/og?type=profile&handle=${encodeURIComponent(
    user.handle
  )}&v=${encodeURIComponent(user.bumpedAt || "2")}`;

  return {
    title,
    description,
    keywords: [
      user.nickname,
      `@${user.handle}`,
      ...user.roles.map((r) => ROLE_LABEL_MAP[r]),
      ...user.mainGenres,
      user.region,
      "코스라운지 프로필",
    ],
    alternates: {
      canonical: `/@${user.handle}`,
    },
    openGraph: {
      type: "profile",
      title,
      description,
      url: `/@${user.handle}`,
      username: user.handle,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${user.nickname} (@${user.handle}) 코스라운지 프로필`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function UserProfileLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const user = await getPublicUserForSeo(handle);

  if (!user || user.visibility !== "public") {
    const exists = await checkProfileExistsForNotFound(handle);
    if (!exists) notFound();
    return <>{children}</>;
  }

  return (
    <>
      <JsonLd data={buildProfileJsonLd(user)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "홈", path: "/" },
          { name: "코스친소", path: "/promo" },
          { name: user.nickname, path: `/@${user.handle}` },
        ])}
      />
      <PublicIntro preview={
        <article className="cm-panel space-y-3 p-6">
          <h1 className="page-heading">{user.nickname} (@{user.handle})</h1>
          <p>{user.roles.map(role => ROLE_LABEL_MAP[role]).join(" · ")}</p>
          <p className="whitespace-pre-line break-words">{user.bio}</p>
          <p>{user.mainGenres.join(" · ")}</p>
        </article>
      }>{children}</PublicIntro>
    </>
  );
}
