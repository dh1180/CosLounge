"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Camera,
  Hammer,
  MapPin,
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

  const filteredTeams =
    selectedEventId === "all"
      ? teamPosts.slice(0, 4)
      : teamPosts.filter((t) => t.eventId === selectedEventId);

  const filteredPros =
    selectedEventId === "all"
      ? proProfiles
      : proProfiles.filter((p) =>
          p.availableEventIds.includes(selectedEventId)
        );

  return (
    <div className="space-y-10">
      {/* Compact Clean Top Intro + Quick Actions (No giant dark hero box) */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-gray-200 dark:border-gray-800">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-gray-950 dark:text-white leading-tight">
            국내 코스프레 구인 · 스태프 예약 · 코스친소
          </h1>
          <p className="text-[15px] text-gray-600 dark:text-gray-400 mt-2">
            행사를 선택하면 그날 모집 중인 팀코 빈자리와 예약 가능한 메쿠·사진·가발·수주 작업자를 한눈에 확인할 수 있습니다.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            href="/team"
            className="px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-sm font-semibold transition-colors"
          >
            팀코 모집하기
          </Link>
          <Link
            href="/promo"
            className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#181b23] border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm font-semibold transition-colors"
          >
            계정 홍보하기
          </Link>
        </div>
      </section>

      {/* Event Calendar Filter Strip (Immediately above the fold) */}
      <section>
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-lg font-bold text-gray-950 dark:text-white">
              다가오는 행사 일정
            </h2>
          </div>
          {selectedEventId !== "all" && (
            <button
              type="button"
              onClick={() => setSelectedEventId("all")}
              className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              전체 일정 보기
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {events.map((ev) => {
            const isSelected = selectedEventId === ev.id;
            const teamCnt = teamPosts.filter((t) => t.eventId === ev.id).length;
            const proCnt = proProfiles.filter((p) =>
              p.availableEventIds.includes(ev.id)
            ).length;
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => setSelectedEventId(isSelected ? "all" : ev.id)}
                className={`text-left rounded-2xl p-5 border transition-all cursor-pointer ${
                  isSelected
                    ? "bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-600 ring-1 ring-indigo-600"
                    : "bg-white dark:bg-[#181b23] border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-sm font-bold ${
                      isSelected
                        ? "text-indigo-700 dark:text-indigo-300"
                        : "text-gray-950 dark:text-white"
                    }`}
                  >
                    {ev.shortName}
                  </span>
                  <span className="text-[13px] font-medium text-gray-600 dark:text-gray-400">
                    {ev.dateLabel}
                  </span>
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-300 mt-2 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span className="truncate">{ev.venue}</span>
                </p>
                <div className="mt-3.5 pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-[13px] font-semibold">
                  <span className="text-indigo-700 dark:text-indigo-400">
                    팀코 {teamCnt}팀
                  </span>
                  <span className="text-gray-600 dark:text-gray-400">
                    예약 가능 작업자 {proCnt}명
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4 Specialized Pro Categories (Clean Monochrome/Minimal Cards) */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-950 dark:text-white">
            전문 직군별 영업 · 구인
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {PRO_QUICK_CARDS.map(({ key, icon }) => {
            const meta = PRO_CATEGORY_META[key];
            const proCount = proProfiles.filter((p) => p.category === key).length;
            return (
              <Link
                key={key}
                href={`/pro/${key}`}
                className="group rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-5 hover:border-indigo-400 dark:hover:border-indigo-500 transition-all flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 group-hover:bg-indigo-600 group-hover:text-white flex items-center justify-center transition-colors">
                      {icon}
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <h3 className="font-bold text-base text-gray-950 dark:text-white mt-4">
                    {meta.shortLabel}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1.5 leading-relaxed">
                    {meta.description}
                  </p>
                </div>
                <span className="text-[13px] font-semibold text-indigo-600 dark:text-indigo-400">
                  포트폴리오 {proCount}건 · 구인글 보기
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Filtered Team Cosplay Board */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-gray-950 dark:text-white">
              {activeEvent
                ? `${activeEvent.shortName} 모집 중인 팀코`
                : "모집 중인 팀코"}
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              캐릭터별 공석을 확인하고 1:1 채팅으로 바로 지원하세요.
            </p>
          </div>
          <Link
            href="/team"
            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
          >
            전체 보기 <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {filteredTeams.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 bg-white dark:bg-[#181b23] p-10 text-center text-sm text-gray-600 dark:text-gray-400">
            선택한 행사의 등록된 팀코가 아직 없습니다.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredTeams.map((post) => (
              <TeamCard key={post.id} post={post} />
            ))}
          </div>
        )}
      </section>

      {/* Filtered Available Specialist Profiles */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-gray-950 dark:text-white">
              {activeEvent
                ? `${activeEvent.shortName} 예약 가능 작업자`
                : "추천 전문 작업자"}
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              단가와 예약 가능 일정을 비교하고 바로 문의할 수 있습니다.
            </p>
          </div>
          <Link
            href="/pro/makeup"
            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
          >
            직군별 더보기 <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPros.map((pro) => {
            const owner = getUserByHandle(pro.userHandle);
            const meta = PRO_CATEGORY_META[pro.category];
            return (
              <div
                key={pro.id}
                className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-6 flex flex-col justify-between gap-5"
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

                <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-3">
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

      {/* Bottom 2-Column Clean List: Account Promo & Community */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-lg text-gray-950 dark:text-white">
              최근 끌올된 코스친소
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
            {communityPosts.slice(0, 3).map((post) => (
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
