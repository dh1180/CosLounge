"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Camera,
  Hammer,
  Search,
  Users,
  ChevronRight,
  X,
  Scissors,
  Sparkles,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { PRO_CATEGORY_META, ProCategory } from "@/lib/types";
import { TeamCard } from "@/components/TeamCard";
import { MannerTempPill, XVerifiedBadge } from "@/components/UserBadges";

const PRO_QUICK_CARDS: {
  key: ProCategory;
  icon: React.ReactNode;
}[] = [
  { key: "makeup", icon: <Sparkles className="w-5 h-5" /> },
  { key: "photo", icon: <Camera className="w-5 h-5" /> },
  { key: "wig", icon: <Scissors className="w-5 h-5" /> },
  { key: "craft", icon: <Hammer className="w-5 h-5" /> },
];

export default function HomePage() {
  const {
    isLoggedIn,
    events,
    teamPosts,
    proProfiles,
    users,
    communityPosts,
    getUserByHandle,
    openApplicationModal,
  } = useCosMeet();

  const [selectedEventId, setSelectedEventId] = useState<string>("all");
  const activeEvent = events.find((e) => e.id === selectedEventId);

  const [board, setBoard] = useState<"teams" | "pros">("teams");
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const matches = (...values: string[]) =>
    values.some((value) => value.toLowerCase().includes(term));

  const filteredTeams = teamPosts.filter((post) => {
    if (activeEvent && post.eventId !== activeEvent.id) return false;
    if (!post.slots.some((slot) => slot.status === "open")) return false;
    if (!isLoggedIn && post.visibility === "members_only") return matches(post.genre);
    return matches(post.genre, post.title, post.region, ...post.slots.map((s) => s.characterName));
  });

  const filteredPros = proProfiles.filter((pro) =>
    (!activeEvent || pro.availableEventIds.includes(activeEvent.id)) &&
    matches(pro.title, pro.summary, PRO_CATEGORY_META[pro.category].label,
      getUserByHandle(pro.userHandle)?.nickname ?? "")
  );

  const teams = board === "teams";
  const count = teams ? filteredTeams.length : filteredPros.length;

  return (
    <div className="cm-home">
      <section className="cm-hero">
        <div>
          <p><Sparkles size={16} /> COSPLAY COMMUNITY</p>
          <h1>같이 코스할 사람<span>?</span></h1>
          <div className="cm-copy">팀코 모집부터 메이크업, 촬영 예약까지 한곳에서.</div>
          <div className="cm-actions">
            <Link href="/team">팀코 구인 보기 <ArrowRight size={17} /></Link>
            <Link href="/events">공식 행사 일정</Link>
            <Link href="/partner">작업자 무료 입점</Link>
          </div>
        </div>
      </section>

      <div className="cm-layout">
        <aside className="cm-calendar">
          <h2><Calendar size={20} /> 행사 일정</h2>
          <div className="cm-dates">
            <button aria-pressed={!activeEvent} onClick={() => setSelectedEventId("all")}>
              전체 일정 <span>{events.length}</span>
            </button>
            {events.map((ev) => {
              const selected = activeEvent?.id === ev.id;
              return (
                <button key={ev.id} aria-pressed={selected} title={ev.title}
                  onClick={() => setSelectedEventId(selected ? "all" : ev.id)}>
                  <time dateTime={ev.startDate}>
                    <small>{Number(ev.startDate.slice(5, 7))}월</small>
                    {ev.startDate.slice(-2)}
                  </time>
                  <span>
                    <strong>{ev.shortName}</strong>
                    <small>{ev.dateLabel}</small>
                    <small>{ev.venue}</small>
                  </span>
                  <ChevronRight size={16} />
                </button>
              );
            })}
          </div>
        </aside>

        <section className="cm-feed" id="listings">
          <div className="cm-filter">
            <div>
              <button aria-pressed={teams} onClick={() => setBoard("teams")}>
                <Users size={20} /> 팀코 모집
              </button>
              <button aria-pressed={!teams} onClick={() => setBoard("pros")}>
                <Camera size={20} /> 작업자 예약
              </button>
            </div>
            <label>
              <Search size={17} />
              <input type="search" aria-label="모집글 및 작업자 검색" value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={teams ? "작품, 캐릭터, 지역 검색" : "작업자, 직군 검색"} />
            </label>
          </div>
          <div className="cm-result" aria-live="polite">
            {activeEvent && (
              <button onClick={() => setSelectedEventId("all")} aria-label={activeEvent.shortName + " 필터 해제"}>
                {activeEvent.shortName} <X size={14} />
              </button>
            )}
            {teams ? "모집 중인 팀" : "작업자"} <b>{count}</b>
            <Link href={teams ? "/team" : "/pro/makeup"}>
              {teams ? "팀코 게시판" : "직군별 보기"} <ChevronRight size={15} />
            </Link>
          </div>
          {count === 0 && (
            <div className="cm-empty">
              <p>조건에 맞는 {teams ? "팀이" : "작업자가"} 없어요.</p>
              <button onClick={() => { setSelectedEventId("all"); setQuery(""); }}>
                필터 초기화
              </button>
            </div>
          )}
          <div className="grid gap-4">
            {teams ? filteredTeams.map((post) => (
              <TeamCard key={post.id} post={post} />
            )) : filteredPros.map((pro) => {
            const owner = getUserByHandle(pro.userHandle);
            const meta = PRO_CATEGORY_META[pro.category];
            return (
              <div
                key={pro.id}
                className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-4 sm:p-6 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[13px] font-semibold border ${meta.badgeClass}`}
                    >
                      {meta.shortLabel}
                    </span>
                    <span className="text-base font-bold text-gray-950 dark:text-white">
                      {pro.basePriceLabel}
                    </span>
                  </div>

                  <Link href={`/pro/${pro.category}`} className="block mt-3">
                    <h3 className="font-bold text-[17px] text-gray-950 dark:text-white leading-snug hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                      {pro.title}
                    </h3>
                  </Link>

                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 line-clamp-2 leading-relaxed">
                    {pro.summary}
                  </p>

                  <div className="mt-4 rounded-xl bg-gray-50 dark:bg-gray-900/70 px-3.5 py-2.5 text-[13px] font-medium text-emerald-700 dark:text-emerald-400">
                    예약 가능: {pro.availableDatesLabel}
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
                  {owner && (
                    <Link
                      href={`/@${owner.handle}`}
                      className="inline-flex items-center gap-2 text-sm"
                    >
                      <span className="font-semibold text-gray-900 dark:text-gray-100">
                        {owner.nickname}
                      </span>
                      {owner.xVerified && <XVerifiedBadge />}
                      <MannerTempPill temp={owner.mannerTemp} />
                    </Link>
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
                    className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-[13px] font-semibold cursor-pointer shrink-0"
                  >
                    예약 문의
                  </button>
                </div>
              </div>
            );
          })}
          </div>
        </section>

        <aside className="cm-services">
          <h2>직군별 찾아보기</h2>
          {PRO_QUICK_CARDS.map(({ key, icon }) => (
            <Link key={key} href={`/pro/${key}`} title={PRO_CATEGORY_META[key].description}>
              <span>{icon}</span>{PRO_CATEGORY_META[key].shortLabel}
              <ChevronRight size={16} />
            </Link>
          ))}
        </aside>
      </div>

      {/* Bottom 2-Column Clean List: Account Promo & Community */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-lg text-gray-950 dark:text-white">
              코스친소
            </h2>
            <Link
              href="/promo"
              className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              전체 보기
            </Link>
          </div>
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {users.slice(0, 3).map((u) => (
              <Link
                key={u.id}
                href={`/@${u.handle}`}
                className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0 group"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[15px] text-gray-900 dark:text-gray-100 group-hover:text-indigo-600">
                      {u.nickname}
                    </span>
                    <span className="text-[13px] text-gray-500">
                      @{u.handle}
                    </span>
                    {u.xVerified && <XVerifiedBadge />}
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 truncate mt-1">
                    {u.tendency.headline}
                  </p>
                </div>
                <span className="text-[13px] text-gray-500 shrink-0">
                  {u.bumpedAt}
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-lg text-gray-950 dark:text-white">
              커뮤니티 인기글
            </h2>
            <Link
              href="/community"
              className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              게시판 이동
            </Link>
          </div>
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {[...communityPosts].sort((a, b) => b.likeCount - a.likeCount).slice(0, 3).map((post) => (
              <Link
                key={post.id}
                href="/community"
                className="block py-3.5 first:pt-0 last:pb-0 group"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold text-[15px] text-gray-900 dark:text-gray-100 group-hover:text-indigo-600 line-clamp-1">
                    {post.title}
                  </span>
                  <span className="text-[13px] font-semibold text-gray-600 dark:text-gray-400 shrink-0">
                    추천 {post.likeCount}
                  </span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-1 mt-1">
                  {post.content}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
