import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { INITIAL_USERS } from "@/lib/mock-data";
import { buildBreadcrumbJsonLd, buildProfileJsonLd } from "@/lib/seo";
import { ROLE_LABEL_MAP } from "@/lib/types";

function findUser(rawHandle: string) {
  const cleanHandle = decodeURIComponent(rawHandle).replace(/^@/, "");
  const user = INITIAL_USERS.find(
    (item) => item.handle.toLowerCase() === cleanHandle.toLowerCase()
  );
  return { cleanHandle, user };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const { cleanHandle, user } = findUser(handle);

  if (!user) {
    return {
      title: `@${cleanHandle} 프로필`,
      description: "코스밋 코스어 · 작업자 프로필 페이지입니다.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  if (user.visibility === "members_only") {
    return {
      title: "회원 전용 프로필",
      description:
        "로그인한 코스밋 회원에게만 공개되는 비공개 코스어·작업자 프로필입니다.",
      alternates: {
        canonical: `/@${user.handle}`,
      },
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
  )}`;

  return {
    title,
    description,
    keywords: [
      user.nickname,
      `@${user.handle}`,
      ...user.roles.map((r) => ROLE_LABEL_MAP[r]),
      ...user.mainGenres,
      user.region,
      "코스밋 프로필",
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
          alt: `${user.nickname} (@${user.handle}) 코스밋 프로필`,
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
  const { user } = findUser(handle);

  if (!user || user.visibility !== "public") {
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
      {children}
    </>
  );
}
