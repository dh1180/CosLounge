import { mascotImage } from "./mascots";
import { upgradeAvatarUrl } from "./security";
import { CosUser, ProCategory, ROLE_LABEL_MAP, TeamPost } from "./types";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://coslounge.com"
).replace(/\/+$/, "");

export const SITE_NAME = "코스라운지 (CosLounge)";
export const SITE_SHORT_NAME = "코스라운지";
export const DEFAULT_SHARE_IMAGE = "/brand/coslounge-duo.jpg";
export const DEFAULT_TITLE =
  "코스라운지 | 코스프레 행사 일정·팀코 모집·작업자 찾기";
export const DEFAULT_DESCRIPTION =
  "코믹월드와 일러스타 페스 일정을 확인하고 작품별 팀코 모집글을 찾아보세요. 메쿠사, 사진사, 가발 세팅, 의상·소품 제작 의뢰와 코스친소까지 코스라운지에서 준비하세요.";

export const DEFAULT_KEYWORDS = [
  "코스라운지",
  "CosLounge",
  "코스프레",
  "팀코 구인",
  "팀코스프레",
  "코스프레 팀원 모집",
  "메쿠사",
  "코스프레 메이크업",
  "코스프레 사진사",
  "진사 구인",
  "가발 세팅",
  "코스프레 의상 수주",
  "코스프레 소품 수주",
  "코스친소",
  "코스프레 커뮤니티",
  "서울코믹월드",
  "서코",
  "일러스타 페스",
  "일페",
  "부산코믹월드",
  "부코",
  "AGF",
  "플레이엑스포",
];

export const PRO_SEO_META: Record<
  ProCategory,
  {
    title: string;
    description: string;
    keywords: string[];
    ogImage: string;
  }
> = {
  makeup: {
    title: "코스프레 메쿠사 (메이크업) 예약 · 구인",
    description:
      "코스프레 메이크업을 맡길 메쿠사를 찾아보세요. 행사장 출장, 샵 메이크업, 특수 분장 등 작업자의 의뢰 안내와 예약 방법을 확인할 수 있어요.",
    keywords: [
      "메쿠사",
      "코스 메쿠사",
      "코스프레 메이크업",
      "서코 메쿠사",
      "일페 메쿠사",
      "킨텍스 메쿠사",
      "남캐 메이크업",
      "메쿠사 구인",
    ],
    ogImage: mascotImage("makeup"),
  },
  photo: {
    title: "코스프레 사진사 (진사) 예약 · 촬영 구인",
    description:
      "코스프레 사진사와 보정 작업자를 찾아보세요. 행사 스냅, 스튜디오, 야외 촬영 등 분야별 의뢰 안내와 포트폴리오를 확인할 수 있어요.",
    keywords: [
      "코스프레 사진사",
      "진사 구인",
      "코스프레 촬영",
      "스튜디오 코스프레 촬영",
      "서코 진사",
      "일페 사진사",
      "팀코 사진사",
    ],
    ogImage: mascotImage("photo"),
  },
  wig: {
    title: "코스프레 가발 세팅 · 커팅 · 조형 의뢰",
    description:
      "코스프레 가발 세팅과 커팅, 조형 작업자를 찾아보세요. 캐릭터에 맞는 작업 사례와 제작 기간, 배송 방법은 각 작업자의 안내에서 확인하세요.",
    keywords: [
      "가발 세팅",
      "코스프레 가발 세팅",
      "가발 컷팅 커미션",
      "조형 가발 수주",
      "가발 세팅사 구인",
    ],
    ogImage: mascotImage("wig"),
  },
  craft: {
    title: "코스프레 의상 · 소품 · 무기 수주 제작",
    description:
      "코스프레 의상 맞춤 제작과 소품 수주를 분야별로 찾아보세요. 제작소별 작업 범위와 견적 문의 방법을 확인할 수 있어요.",
    keywords: [
      "코스프레 수주",
      "코스프레 소품 수주",
      "코스프레 무기 제작",
      "코스프레 의상 수주",
      "EVA 갑주 제작",
      "3D 프린팅 소품",
    ],
    ogImage: mascotImage("craft"),
  },
};

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function buildWebsiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        alternateName: ["CosLounge", "코스라운지"],
        description: DEFAULT_DESCRIPTION,
        inLanguage: "ko-KR",
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE_URL}/team?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: SITE_URL,
        logo: {
          "@type": "ImageObject",
          url: absoluteUrl("/brand/coslounge-app-512.png"),
          width: 512,
          height: 512,
        },
      },
    ],
  };
}

export function buildBreadcrumbJsonLd(
  items: { name: string; path: string }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function buildTeamPostJsonLd(post: TeamPost) {
  return {
    "@context": "https://schema.org",
    "@type": "SocialMediaPosting",
    headline: post.title,
    about: post.genre,
    description: post.description.slice(0, 160),
    url: absoluteUrl(`/team/${encodeURIComponent(post.id)}`),
    inLanguage: "ko-KR",
  };
}

export function buildProCategoryJsonLd(category: ProCategory) {
  const seo = PRO_SEO_META[category];
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: seo.title,
    description: seo.description,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    inLanguage: "ko-KR",
    url: absoluteUrl(`/pro/${category}`),
  };
}

export function buildProfileJsonLd(user: CosUser) {
  const sameAs: string[] = [];
  if (user.xHandle) {
    sameAs.push(`https://x.com/${user.xHandle.replace(/^@/, "")}`);
  }
  if (user.instaHandle) {
    sameAs.push(`https://instagram.com/${user.instaHandle.replace(/^@/, "")}`);
  }

  const avatar = upgradeAvatarUrl(user.avatarUrl);
  const parsedDate = user.bumpedAt ? new Date(user.bumpedAt) : null;
  const dateModified =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toISOString()
      : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    ...(dateModified ? { dateModified } : {}),
    mainEntity: {
      "@type": "Person",
      name: user.nickname,
      alternateName: `@${user.handle}`,
      description: user.bio,
      jobTitle: user.roles.map((r) => ROLE_LABEL_MAP[r]).join(", "),
      homeLocation: {
        "@type": "Place",
        name: user.region,
      },
      knowsAbout: user.mainGenres,
      ...(avatar && !avatar.startsWith("data:")
        ? { image: absoluteUrl(avatar) }
        : {}),
      url: absoluteUrl(`/@${user.handle}`),
      sameAs,
    },
  };
}
