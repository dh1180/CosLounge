import { mascotImage } from "./mascots";
import { upgradeAvatarUrl } from "./security";
import { CosEvent, CosUser, PRO_CATEGORY_META, ProCategory, ROLE_LABEL_MAP, TeamPost } from "./types";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://coslounge.com"
).replace(/\/+$/, "");

export const SITE_NAME = "코스라운지 (CosLounge)";
export const SITE_SHORT_NAME = "코스라운지";
export const DEFAULT_SHARE_IMAGE = "/brand/coslounge-duo.jpg";
export const DEFAULT_TITLE =
  "코스라운지 (CosLounge) — 팀코 구인 · 메쿠사 · 사진사 · 가발 · 수주 · 코스친소";
export const DEFAULT_DESCRIPTION =
  "서울코믹월드·일러스타 페스·부산코믹월드·AGF 공식 행사 일정부터 캐릭터별 팀코 구인, 메쿠사·사진사·가발 세팅·의상 소품 수주 예약, 코스친소와 커뮤니티까지 한곳에서 연결하는 국내 코스프레 플랫폼.";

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
      "서코·일페·부코 현장 출장샵 및 스튜디오 코스프레 전문 메쿠사 포트폴리오, 남캐 쉐딩·여캐 아이돌·특수 분장 단가표 비교와 1:1 예약 문의.",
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
      "행사 스냅, 자연광·호리존 스튜디오, 야외 로케이션 코스프레 전문 사진사(진사) 포트폴리오, 시간당 단가표 비교 및 팀코 전담 진사 구인.",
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
      "캐릭터 맞춤형 앞머리 커팅, 무중력 조형 세팅, 그라데이션 염색, 마네킹 안전 택배 및 행사장 현장 픽업 가발 세팅사 단가표 비교와 구인.",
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
      "행사장 반입 규격 맞춤 분리형 무기, EVA 갑주, 3D 프린팅·LED 발광 소품 및 맞춤 코스프레 의상 수주 제작소 포트폴리오와 견적 문의.",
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

export function buildEventsJsonLd(events: CosEvent[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "국내 코스프레 공식 행사 일정",
    itemListElement: events.map((ev, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Event",
        name: ev.title,
        startDate: ev.startDate,
        endDate: ev.endDate,
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        eventStatus: "https://schema.org/EventScheduled",
        image: [absoluteUrl("/api/og?type=events")],
        location: {
          "@type": "Place",
          name: ev.venue,
          address: {
            "@type": "PostalAddress",
            addressRegion: ev.region,
            addressCountry: "KR",
          },
        },
        organizer: {
          "@type": "Organization",
          name: ev.organizer,
          url: ev.officialUrl,
        },
        description: `${ev.ticketInfo} · ${ev.cosplayGuide}`,
        url: absoluteUrl(`/team?event=${ev.id}`),
      },
    })),
  };
}

export function buildTeamPostJsonLd(post: TeamPost, linkedEvent?: CosEvent) {
  const openChars = post.slots
    .filter((s) => s.status === "open")
    .map((s) => s.characterName);

  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: post.title,
    startDate: post.targetDate,
    endDate: post.targetDate,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    image: [
      post.coverImage && !post.coverImage.startsWith("data:")
        ? absoluteUrl(post.coverImage)
        : absoluteUrl(`/api/og?type=team&id=${encodeURIComponent(post.id)}`),
    ],
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "KRW",
      availability:
        openChars.length > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/SoldOut",
      url: absoluteUrl(`/team/${post.id}`),
    },
    location: {
      "@type": "Place",
      name: linkedEvent?.venue || post.region,
      address: {
        "@type": "PostalAddress",
        addressRegion: post.region,
        addressCountry: "KR",
      },
    },
    description: `${post.genre} 팀코 모집 (${
      openChars.length > 0 ? `공석: ${openChars.join(", ")}` : "모집 마감"
    }) — ${post.description}`,
    url: absoluteUrl(`/team/${post.id}`),
  };
}

export function buildProCategoryJsonLd(category: ProCategory) {
  const meta = PRO_CATEGORY_META[category];
  const seo = PRO_SEO_META[category];
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    serviceType: meta.label,
    name: seo.title,
    description: seo.description,
    areaServed: {
      "@type": "Country",
      name: "KR",
    },
    provider: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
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
