import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { upcoming } from "@/lib/events-data";
import {
  getPublicTeamPostForSeo,
  getPublicUserForSeo,
} from "@/lib/supabase/server-queries";
import { DEFAULT_SHARE_IMAGE, PRO_SEO_META } from "@/lib/seo";
import { PRO_CATEGORY_META, ProCategory, ROLE_LABEL_MAP } from "@/lib/types";

export const runtime = "nodejs";

interface OgCardContent {
  badge: string;
  title: string;
  subtitle: string;
  pills: string[];
  footerLeft: string;
  isPrivate?: boolean;
}

async function buildCardContent(req: NextRequest): Promise<OgCardContent | null> {
  const { searchParams } = req.nextUrl;
  const type = searchParams.get("type") || "default";

  if (type === "events") {
    const events = upcoming();
    const topEvents = events.slice(0, 4).map(
      (ev) => `${ev.shortName} (${ev.dateLabel.split(" ")[0]})`
    );
    return {
      badge: "공식 행사 일정",
      title: "국내 코스프레 공식 행사 캘린더",
      subtitle:
        "서울코믹월드·일러스타 페스·부산코믹월드·디쿠·플레이엑스포·AGF 일정과 행사별 팀코·작업자 현황을 한눈에 확인하세요.",
      pills: topEvents,
      footerLeft: `총 ${events.length}개 공식 행사 연동 · 소품 규격 · 팀코 매칭`,
    };
  }

  if (type === "team") {
    const id = searchParams.get("id");
    if (id) {
      const post = await getPublicTeamPostForSeo(id);
      if (post && post.visibility === "members_only") {
        return {
          badge: "회원 전용 팀코",
          title: "회원 전용 팀코 모집글",
          subtitle:
            "로그인한 코스라운지 회원에게만 상세 내용과 캐릭터 모집표가 공개되는 비공개 팀코 모집글입니다.",
          pills: ["회원 전용 보호", "팀코 구인", "코스라운지"],
          footerLeft: "코스라운지에서 로그인 후 확인하세요",
          isPrivate: true,
        };
      }
      if (post && post.visibility === "public") {
        const openSlots = post.slots.filter((s) => s.status === "open");
        const pills =
          openSlots.length > 0
            ? openSlots.slice(0, 4).map((s) => `공석 · ${s.characterName}`)
            : ["모집 마감", post.genre];
        return {
          badge: `${post.genre} 팀코 모집`,
          title: post.title,
          subtitle: post.description.slice(0, 110),
          pills,
          footerLeft: `${post.targetDate} · ${post.region} · 공석 ${openSlots.length}/${post.slots.length}`,
        };
      }
    }

    return {
      badge: "팀코 구인 보드",
      title: "캐릭터 공석별로 바로 찾는 팀코 구인",
      subtitle:
        "원신·스타레일·명조·블루 아카이브·주술회전 등 행사·스튜디오 팀코원과 전담 사진사를 간편하게 모집하세요.",
      pills: ["행사 팀코", "스튜디오 촬영", "캐릭터 공석 필터", "X 글 10초 등록"],
      footerLeft: "공석 상태 실시간 관리 · 1:1 매칭 채팅 지원",
    };
  }

  if (type === "promo") {
    return {
      badge: "코스친소 · 계정 홍보",
      title: "장르와 성향으로 만나는 코스친소",
      subtitle:
        "대표 코스프레 사진, 주력 장르, 즐코·퀄코 성향과 매너온도로 나랑 잘 맞는 코스어·사진사·작업자를 발견하세요.",
      pills: ["대표 코스 사진", "장르 필터", "성향 카드", "X 계정 연동"],
      footerLeft: "코스어 · 사진사 · 메쿠사 · 가발 · 수주 프로필 통합",
    };
  }

  if (type === "pro") {
    const rawCat = searchParams.get("category") || "makeup";
    const category: ProCategory =
      rawCat === "photo" || rawCat === "wig" || rawCat === "craft"
        ? rawCat
        : "makeup";
    const meta = PRO_CATEGORY_META[category];
    const seo = PRO_SEO_META[category];
    return {
      badge: `전문 직군 · ${meta.shortLabel}`,
      title: seo.title,
      subtitle: seo.description.slice(0, 115),
      pills: seo.keywords.slice(0, 4),
      footerLeft: "행사별 예약 슬롯 · 단가표 비교 · 1:1 문의",
    };
  }

  if (type === "community") {
    return {
      badge: "코스프레 커뮤니티",
      title: "코스 사진 · 제작 팁 · 행사 후기 타임라인",
      subtitle:
        "스튜디오·행사 코스프레 사진 자랑, 가발 세팅·메이크업·소품 제작 노하우, 서코·일페 행사 후기를 실시간으로 소통하세요.",
      pills: ["코스 사진", "메이크업·가발 팁", "행사 후기", "자유 소통"],
      footerLeft: "해시태그 검색 · 고화질 세로 사진 지원",
    };
  }

  if (type === "partner") {
    return {
      badge: "작업자 프로필 등록",
      title: "메쿠사 · 사진사 · 가발 · 수주 작업자 등록",
      subtitle:
        "수수료 0원, 기존 X(트위터) 글을 붙여넣어 10초 만에 작업자 프로필과 단가표·행사 예약 일정을 정리하세요.",
      pills: ["중개 수수료 0원", "X 글 자동 정리", "단가표 · 포트폴리오", "행사별 예약 슬롯"],
      footerLeft: "메쿠사 · 사진사 · 가발 세팅 · 의상/소품 수주 모두 환영",
    };
  }

  if (type === "profile") {
    const rawHandle = searchParams.get("handle") || "";
    const cleanHandle = rawHandle.replace(/^@/, "");
    const user = await getPublicUserForSeo(cleanHandle);

    if (user && user.visibility === "members_only") {
      return {
        badge: "회원 전용 프로필",
        title: "회원 전용 코스라운지 프로필",
        subtitle:
          "로그인한 코스라운지 회원에게만 공개되는 코스어·작업자 프로필입니다.",
        pills: ["회원 전용 보호", "프라이버시 설정"],
        footerLeft: "코스라운지에서 로그인 후 확인하세요",
        isPrivate: true,
      };
    }

    if (user && user.visibility === "public") {
      const roles = user.roles.map((r) => ROLE_LABEL_MAP[r]).join(" · ");
      return {
        badge: roles,
        title: `${user.nickname} (@${user.handle})`,
        subtitle: user.bio.slice(0, 115),
        pills: user.mainGenres.slice(0, 4),
        footerLeft: `${user.region} · 매너온도 ${user.mannerTemp.toFixed(1)}°C`,
      };
    }
  }

  return null;
}

async function loadKoreanFont(
  text: string,
  weight: 500 | 700
): Promise<ArrayBuffer | null> {
  try {
    const uniqueChars = Array.from(new Set(text.split(""))).join("");
    const cssUrl = `https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@${weight}&text=${encodeURIComponent(
      uniqueChars
    )}`;
    const cssRes = await fetch(cssUrl, {
      headers: {
        // Older Safari UA ensures Google Fonts serves TrueType (.ttf) compatible with Satori
        "User-Agent":
          "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1",
      },
      signal: AbortSignal.timeout(2500),
    });

    if (!cssRes.ok) return null;
    const css = await cssRes.text();
    const match = css.match(
      /src:\s*url\(([^)]+)\)\s*format\(['"](?:truetype|opentype)['"]\)/
    );
    if (!match?.[1]) return null;

    const fontRes = await fetch(match[1], {
      signal: AbortSignal.timeout(2500),
    });
    if (!fontRes.ok) return null;
    return await fontRes.arrayBuffer();
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const card = await buildCardContent(req);
  if (!card) {
    // Keep the original shared image URL working for previously cached metadata.
    const image = await readFile(join(process.cwd(), "public", DEFAULT_SHARE_IMAGE));
    return new Response(new Uint8Array(image), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=3600, s-maxage=86400",
      },
    });
  }

  const allText = [
    "CosLounge코스라운지coslounge.comC·",
    card.badge,
    card.title,
    card.subtitle,
    ...card.pills,
    card.footerLeft,
  ].join("");

  const [fontBold, fontMedium] = await Promise.all([
    loadKoreanFont(allText, 700),
    loadKoreanFont(allText, 500),
  ]);

  const fonts: {
    name: string;
    data: ArrayBuffer;
    weight: 500 | 700;
    style: "normal";
  }[] = [];

  if (fontBold) {
    fonts.push({
      name: "NotoSansKR",
      data: fontBold,
      weight: 700,
      style: "normal",
    });
  }
  if (fontMedium) {
    fonts.push({
      name: "NotoSansKR",
      data: fontMedium,
      weight: 500,
      style: "normal",
    });
  }

  const image = new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#fafafa",
          padding: "36px",
          fontFamily: fonts.length > 0 ? "NotoSansKR, sans-serif" : "sans-serif",
          position: "relative",
        }}
      >
        {/* Top brand bar */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "10px",
            backgroundColor: "#2356df",
            display: "flex",
          }}
        />

        {/* Main clean editorial card */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            backgroundColor: "#ffffff",
            borderRadius: "28px",
            border: "1px solid #e4e4e7",
            padding: "48px 54px",
            boxShadow: "0 12px 32px rgba(20, 20, 24, 0.06)",
          }}
        >
          {/* Header Row */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "14px",
              }}
            >
              <div
                style={{
                  width: "52px",
                  height: "44px",
                  borderRadius: "12px",
                  backgroundColor: "#2356df",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg
                  width="34"
                  height="28"
                  viewBox="0 0 42 34"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M20 8C11-2-2 12 6 23C12 31 20 23 24 16C30 5 39 7 39 17C39 25 31 29 25 24"
                    stroke="#ffffff"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M26 1v9M21.5 5.5h9"
                    stroke="#ffffff"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: "10px",
                }}
              >
                <span
                  style={{
                    fontSize: "28px",
                    fontWeight: 700,
                    color: "#141418",
                    letterSpacing: "-0.02em",
                  }}
                >
                  CosLounge
                </span>
                <span
                  style={{
                    fontSize: "20px",
                    fontWeight: 500,
                    color: "#71717a",
                  }}
                >
                  코스라운지
                </span>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "10px 20px",
                borderRadius: "9999px",
                backgroundColor: "#edf3ff",
                border: "1px solid #bfd5ff",
                color: "#2356df",
                fontSize: "20px",
                fontWeight: 700,
              }}
            >
              {card.badge}
            </div>
          </div>

          {/* Center Body */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "20px",
              marginTop: "12px",
            }}
          >
            <div
              style={{
                fontSize: card.title.length > 26 ? "44px" : "50px",
                fontWeight: 700,
                color: "#141418",
                lineHeight: 1.24,
                letterSpacing: "-0.025em",
                display: "flex",
              }}
            >
              {card.title}
            </div>

            <div
              style={{
                fontSize: "24px",
                fontWeight: 500,
                color: "#52525b",
                lineHeight: 1.48,
                display: "flex",
              }}
            >
              {card.subtitle}
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "12px",
                marginTop: "6px",
              }}
            >
              {card.pills.map((pill, idx) => (
                <div
                  key={`${pill}-${idx}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    padding: "9px 18px",
                    borderRadius: "10px",
                    backgroundColor: idx === 0 ? "#141418" : "#f4f4f5",
                    color: idx === 0 ? "#ffffff" : "#27272a",
                    fontSize: "19px",
                    fontWeight: 700,
                  }}
                >
                  {pill}
                </div>
              ))}
            </div>
          </div>

          {/* Footer Row */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingTop: "24px",
              borderTop: "1px solid #e4e4e7",
              width: "100%",
            }}
          >
            <div
              style={{
                fontSize: "20px",
                fontWeight: 500,
                color: "#52525b",
                display: "flex",
              }}
            >
              {card.footerLeft}
            </div>
            <div
              style={{
                fontSize: "22px",
                fontWeight: 700,
                color: "#2356df",
                display: "flex",
              }}
            >
              coslounge.com
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: fonts.length > 0 ? fonts : undefined,
      headers: {
        "Cache-Control": card.isPrivate
          ? "private, no-store"
          : "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      },
    }
  );

  return image;
}
