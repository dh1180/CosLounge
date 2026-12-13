"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Calendar,
  Camera,
  ChevronRight,
  Hammer,
  Scissors,
  Search,
  Sparkles,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { PRO_CATEGORY_META, ProCategory } from "@/lib/types";
import { TeamCard } from "@/components/TeamCard";
import {
  MannerTempPill,
  UserAvatar,
} from "@/components/UserBadges";

const PRO_QUICK_CARDS: {
  key: ProCategory;
  icon: React.ReactNode;
}[] = [
  { key: "makeup", icon: <Sparkles className="w-4 h-4" /> },
  { key: "photo", icon: <Camera className="w-4 h-4" /> },
  { key: "wig", icon: <Scissors className="w-4 h-4" /> },
  { key: "craft", icon: <Hammer className="w-4 h-4" /> },
];

const QUICK_NAV_CHIPS = [
  { href: "/team", label: "팀코 구인", icon: <Users className="w-3.5 h-3.5" /> },
  { href: "/pro/makeup", label: "메쿠사", icon: <Sparkles className="w-3.5 h-3.5" /> },
  { href: "/pro/photo", label: "사진사", icon: <Camera className="w-3.5 h-3.5" /> },
  { href: "/pro/wig", label: "가발 세팅", icon: <Scissors className="w-3.5 h-3.5" /> },
  { href: "/pro/craft", label: "의상·소품 수주", icon: <Hammer className="w-3.5 h-3.5" /> },
  { href: "/events", label: "공식 행사 일정", icon: <Calendar className="w-3.5 h-3.5" /> },
  { href: "/promo", label: "코스친소", icon: <UserCheck className="w-3.5 h-3.5" /> },
];

export default function HomePage() {
  const {
    isLoggedIn,
    events,
    teamPosts,
    proProfiles,
    users,
    getUserByHandle,
    openApplicationModal,
  } = useCosMeet();

  const [selectedEventId, setSelectedEventId] = useState<string>("all");
  const activeEvent = events.find((e) => e.id === selectedEventId);

  const [board, setBoard] = useState<"teams" | "pros">("teams");
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const matches = (...values: string[]) =>
    !term || values.some((value) => value.toLowerCase().includes(term));

  const filteredTeams = teamPosts.filter((post) => {
    if (activeEvent && post.eventId !== activeEvent.id) return false;
    if (!post.slots.some((slot) => slot.status === "open")) return false;
    if (!isLoggedIn && post.visibility === "members_only") {
      return matches(post.genre);
    }
    return matches(
      post.genre,
      post.title,
      post.region,
      ...post.slots.map((s) => s.characterName)
    );
  });

  const filteredPros = proProfiles.filter(
    (pro) =>
      (!activeEvent || pro.availableEventIds.includes(activeEvent.id)) &&
      matches(
        pro.title,
        pro.summary,
        PRO_CATEGORY_META[pro.category].label,
        getUserByHandle(pro.userHandle)?.nickname ?? ""
      )
  );

  const isTeams = board === "teams";
  const count = isTeams ? filteredTeams.length : filteredPros.length;

  return (
    <div className="cm-home">
      {/* Compact Editorial Season Banner (Crepe / Postype proportion) */}
      <section className="cm-hero">
        <div className="max-w-md">
          <div className="cm-hero-eyebrow">12월 서코 · 1월 일페 시즌 오픈</div>
          <h1>
            행사 일정에 맞춰
            <br />
            팀코와 작업자를 한 번에
          </h1>
          <p className="cm-hero-copy">
            실시간 캐릭터 공석 확인, 메쿠·사진·가발·수주 예약, X 공유용 모집표 이미지 저장까지 지원합니다.
          </p>
          <div className="cm-hero-actions">
            <Link
              href="/team"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#141418] text-white dark:bg-white dark:text-[#141418] text-[13.5px] font-semibold hover:opacity-90 transition-opacity"
            >
              팀코 구인 보기
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/events"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/95 dark:bg-[#161922]/95 border border-[#e7cdd9] dark:border-[#4b2d41] text-[var(--ink)] text-[13.5px] font-semibold hover:bg-white transition-colors"
            >
              공식 행사 일정
            </Link>
          </div>
        </div>
      </section>

      {/* KREAM / Crepe Style Quick Category Strip */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {QUICK_NAV_CHIPS.map((chip) => (
          <Link
            key={chip.href}
            href={chip.href}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--ink)] text-[13px] font-semibold text-[var(--ink)] shrink-0 transition-colors"
          >
            <span className="text-[var(--sub)]">{chip.icon}</span>
            {chip.label}
          </Link>
        ))}
      </div>

      {/* Main 2-Column Marketplace Layout */}
      <div className="cm-layout">
        {/* Left Main Feed */}
        <section className="cm-feed" id="listings">
          <div className="cm-tabs">
            <div className="cm-tab-group">
              <button
                type="button"
                className="cm-tab-btn"
                aria-pressed={isTeams}
                onClick={() => setBoard("teams")}
              >
                팀코 모집
              </button>
              <button
                type="button"
                className="cm-tab-btn"
                aria-pressed={!isTeams}
                onClick={() => setBoard("pros")}
              >
                작업자 예약
              </button>
            </div>

            <label className="cm-search-box">
              <Search className="w-4 h-4 text-[var(--muted)] shrink-0" />
              <input
                type="search"
                aria-label="모집글 및 작업자 검색"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isTeams ? "작품, 캐릭터, 지역 검색" : "작업자, 직군 검색"
                }
              />
            </label>
          </div>

          {/* Result Status Row */}
          <div className="flex items-center justify-between gap-2 my-3.5 text-[13.5px]">
            <div className="flex items-center gap-2 flex-wrap">
              {activeEvent && (
                <button
                  type="button"
                  onClick={() => setSelectedEventId("all")}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--wash)] text-[var(--accent)] text-xs font-bold"
                >
                  {activeEvent.shortName}
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <span className="text-[var(--sub)] font-medium">
                {isTeams ? "모집 중인 팀" : "예약 가능 작업자"}{" "}
                <strong className="tnum text-[var(--ink)] font-bold">
                  {count}
                </strong>
              </span>
            </div>

            <Link
              href={isTeams ? "/team" : "/pro/makeup"}
              className="inline-flex items-center gap-0.5 text-[13px] font-semibold text-[var(--sub)] hover:text-[var(--ink)]"
            >
              {isTeams ? "전체 보기" : "직군별 보기"}
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Empty State */}
          {count === 0 ? (
            <div className="cm-panel p-12 text-center space-y-3">
              <p className="text-sm font-medium text-[var(--sub)]">
                선택한 조건에 맞는 {isTeams ? "모집 중인 팀이" : "작업자가"} 없습니다.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedEventId("all");
                  setQuery("");
                }}
                className="px-4 py-2 rounded-lg bg-[var(--quiet)] hover:bg-[var(--line)] text-sm font-semibold text-[var(--ink)]"
              >
                필터 초기화
              </button>
            </div>
          ) : isTeams ? (
            <div className="space-y-3.5">
              {filteredTeams.map((post) => (
                <TeamCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredPros.map((pro) => {
                const owner = getUserByHandle(pro.userHandle);
                const meta = PRO_CATEGORY_META[pro.category];
                return (
                  <article
                    key={pro.id}
                    className="cm-panel overflow-hidden flex flex-col justify-between group hover:border-[var(--line-strong)] transition-colors"
                  >
                    <div>
                      <Link
                        href={`/pro/${pro.category}`}
                        className="block relative aspect-[16/10] bg-[var(--quiet)] overflow-hidden"
                      >
                        {pro.coverImage && (
                          <Image
                            src={pro.coverImage}
                            alt={pro.title}
                            fill
                            sizes="(max-width: 640px) 100vw, 400px"
                            className="object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        )}
                        <div className="absolute top-3 left-3 flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-md bg-[var(--surface)]/95 text-[11px] font-bold text-[var(--ink)] shadow-xs">
                            {meta.shortLabel}
                          </span>
                          {pro.isBoosted && (
                            <span className="px-2 py-0.5 rounded-md bg-[var(--accent)] text-white text-[11px] font-bold">
                              추천
                            </span>
                          )}
                        </div>
                      </Link>

                      <div className="p-4">
                        <Link
                          href={`/pro/${pro.category}`}
                          className="font-bold text-[15px] text-[var(--ink)] hover:text-[var(--accent)] line-clamp-2 leading-snug"
                        >
                          {pro.title}
                        </Link>
                        <p className="tnum text-[15px] font-extrabold text-[var(--ink)] mt-2">
                          {pro.basePriceLabel}
                        </p>
                        <p className="text-xs text-[var(--sub)] font-medium mt-1 line-clamp-1">
                          {pro.availableDatesLabel}
                        </p>
                      </div>
                    </div>

                    <div className="px-4 py-3 border-t border-[var(--line)] flex items-center justify-between gap-2">
                      {owner ? (
                        <Link
                          href={`/@${owner.handle}`}
                          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink)] hover:text-[var(--accent)] min-w-0"
                        >
                          <UserAvatar
                            nickname={owner.nickname}
                            avatarUrl={owner.avatarUrl}
                            size="sm"
                          />
                          <span className="truncate">{owner.nickname}</span>
                          <MannerTempPill temp={owner.mannerTemp} />
                        </Link>
                      ) : (
                        <span className="text-xs text-[var(--sub)]">
                          @{pro.userHandle}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          openApplicationModal({
                            contextType: "pro",
                            contextTitle: `[${meta.shortLabel} 문의] ${pro.title}`,
                            contextLink: `/pro/${pro.category}`,
                            partnerHandle: pro.userHandle,
                            presetRoleOrOption: pro.priceItems[0]?.name,
                            openChatUrl: owner?.openChatUrl,
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-xs font-semibold shrink-0 transition-colors"
                      >
                        문의
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Sticky Sidebar */}
        <aside className="cm-sidebar">
          {/* Official Event Calendar */}
          <div className="cm-panel p-4">
            <div className="flex items-center justify-between mb-3 px-1">
              <h2 className="text-sm font-bold text-[var(--ink)] inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[var(--accent)]" />
                공식 행사 일정
              </h2>
              <Link
                href="/events"
                className="text-xs font-semibold text-[var(--sub)] hover:text-[var(--ink)]"
              >
                전체 보기
              </Link>
            </div>

            <div className="space-y-0.5">
              <button
                type="button"
                className="cm-cal-item justify-between"
                aria-pressed={!activeEvent}
                onClick={() => setSelectedEventId("all")}
              >
                <span className="text-[13.5px] font-semibold text-[var(--ink)]">
                  전체 행사
                </span>
                <span className="tnum text-xs font-bold px-2 py-0.5 rounded-md bg-[var(--quiet)] text-[var(--sub)]">
                  {events.length}
                </span>
              </button>

              {events.map((ev) => {
                const selected = activeEvent?.id === ev.id;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    className="cm-cal-item"
                    aria-pressed={selected}
                    onClick={() =>
                      setSelectedEventId(selected ? "all" : ev.id)
                    }
                  >
                    <time className="cm-cal-date" dateTime={ev.startDate}>
                      <span className="text-[10px] font-semibold opacity-80 leading-none">
                        {Number(ev.startDate.slice(5, 7))}월
                      </span>
                      <span className="text-[15px] font-extrabold leading-tight mt-0.5">
                        {ev.startDate.slice(-2)}
                      </span>
                    </time>
                    <span className="min-w-0 flex-1">
                      <strong className="block text-[13.5px] font-bold text-[var(--ink)] truncate">
                        {ev.shortName}
                      </strong>
                      <span className="block text-xs text-[var(--sub)] truncate mt-0.5">
                        {ev.venue}
                      </span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4 Specialized Pro Categories */}
          <div className="cm-panel p-4">
            <h2 className="text-sm font-bold text-[var(--ink)] mb-2.5 px-1">
              전문 직군
            </h2>
            <div className="space-y-0.5">
              {PRO_QUICK_CARDS.map(({ key, icon }) => {
                const meta = PRO_CATEGORY_META[key];
                const cnt = proProfiles.filter((p) => p.category === key).length;
                return (
                  <Link
                    key={key}
                    href={`/pro/${key}`}
                    className="flex items-center justify-between gap-3 px-2 py-2 rounded-lg hover:bg-[var(--quiet)] transition-colors group"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-[var(--quiet)] text-[var(--sub)] group-hover:bg-[var(--wash)] group-hover:text-[var(--accent)] flex items-center justify-center transition-colors">
                        {icon}
                      </span>
                      <span className="text-[13.5px] font-semibold text-[var(--ink)]">
                        {meta.shortLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-[var(--muted)]">
                      <span className="tnum font-semibold">{cnt}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </div>
                  </Link>
                );
              })}
            </div>
            <Link
              href="/partner"
              className="mt-3 pt-3 border-t border-[var(--line)] flex items-center justify-between px-1 text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              <span>작업자 프로필 올리기</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Recent Account Promo */}
          <div className="cm-panel p-4">
            <div className="flex items-center justify-between mb-2.5 px-1">
              <h2 className="text-sm font-bold text-[var(--ink)]">
                최근 코스친소
              </h2>
              <Link
                href="/promo"
                className="text-xs font-semibold text-[var(--sub)] hover:text-[var(--ink)]"
              >
                더보기
              </Link>
            </div>
            <div className="divide-y divide-[var(--line)]">
              {users.slice(0, 3).map((u) => (
                <Link
                  key={u.id}
                  href={`/@${u.handle}`}
                  className="flex items-center gap-2.5 py-2.5 first:pt-1 last:pb-0 group"
                >
                  <UserAvatar
                    nickname={u.nickname}
                    avatarUrl={u.avatarUrl}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-bold text-[var(--ink)] group-hover:text-[var(--accent)] truncate">
                        {u.nickname}
                      </span>
                      <span className="text-[11px] text-[var(--muted)] shrink-0">
                        {u.bumpedAt}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--sub)] truncate mt-0.5">
                      {u.tendency.headline}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
