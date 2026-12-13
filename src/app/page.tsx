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
  UserCheck,
  Users,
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
      ? teamPosts.slice(0, 3)
      : teamPosts.filter((t) => t.eventId === selectedEventId);

  const filteredPros =
    selectedEventId === "all"
      ? proProfiles
      : proProfiles.filter((p) =>
          p.availableEventIds.includes(selectedEventId)
        );

  return (
    <div className="space-y-9">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#231942] via-[#3b2166] to-[#6b245c] text-white p-6 sm:p-8 shadow-lg">
        <div className="max-w-2xl relative z-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs font-bold text-violet-100">
            ✨ 흩어진 코스프레 구인·커미션·친소를 한곳에
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-3 leading-snug tracking-tight">
            팀코 빈자리 확인부터 메쿠·사진·가발·수주 예약까지,{" "}
            <span className="text-rose-300">코스밋</span>에서 한 번에
          </h1>
          <p className="text-xs sm:text-sm text-violet-100/85 mt-2.5 leading-relaxed">
            행사 일정을 클릭하면 그날 모집 중인 팀코 슬롯과 예약 가능한 전문 작업자를 즉시 모아볼 수 있어요. X(트위터) 공유용 모집표 이미지도 1초 만에 생성됩니다.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 mt-5">
            <Link
              href="/team"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-white text-violet-900 font-extrabold text-xs sm:text-sm shadow-sm hover:bg-violet-50 transition-colors"
            >
              <Users className="w-4 h-4" />
              팀코 슬롯 보드 보기
            </Link>
            <Link
              href="/promo"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-xs text-white font-bold text-xs sm:text-sm transition-colors"
            >
              <UserCheck className="w-4 h-4" />
              코스친소 · 내 프로필 홍보
            </Link>
          </div>
        </div>
      </section>

      {/* 4 Independent Specialized Pro Category Cards */}
      <section>
        <div className="flex items-center justify-between mb-3.5">
          <div>
            <h2 className="text-lg font-extrabold">4대 전문 직군 전용관</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              직군별 영업 포트폴리오 카탈로그와 코스어 구인 게시판이 독립 운영됩니다
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {PRO_QUICK_CARDS.map(({ key, icon }) => {
            const meta = PRO_CATEGORY_META[key];
            const proCount = proProfiles.filter((p) => p.category === key).length;
            return (
              <Link
                key={key}
                href={`/pro/${key}`}
                className="group rounded-2xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800 p-4 hover:border-violet-400 dark:hover:border-violet-600 transition-all shadow-2xs"
              >
                <div
                  className={`w-10 h-10 rounded-xl bg-gradient-to-br ${meta.accentBg} text-white flex items-center justify-center shadow-xs`}
                >
                  {icon}
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <h3 className="font-extrabold text-sm sm:text-base group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                    {meta.shortLabel}
                  </h3>
                  <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                  {meta.description}
                </p>
                <span className="inline-block mt-2.5 text-[11px] font-bold text-violet-600 dark:text-violet-400">
                  활성 포트폴리오 {proCount}건 · 구인글 보기
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Interactive Domestic Cosplay Event Calendar Hub */}
      <section className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-violet-600" />
              <h2 className="text-lg font-extrabold">
                국내 행사 일정 캘린더 연동 탐색
              </h2>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              참가할 행사를 선택하면 해당 행사 팀코와 예약 가능한 메쿠·사진·가발·수주 작업자만 바로 추려드립니다
            </p>
          </div>
          {selectedEventId !== "all" && (
            <button
              type="button"
              onClick={() => setSelectedEventId("all")}
              className="text-xs font-bold text-violet-600 dark:text-violet-400 underline self-start sm:self-auto cursor-pointer"
            >
              전체 일정 보기로 초기화
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
                onClick={() =>
                  setSelectedEventId(isSelected ? "all" : ev.id)
                }
                className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
                  isSelected
                    ? "border-violet-600 ring-2 ring-violet-500/30 bg-violet-50/70 dark:bg-violet-950/40"
                    : "border-zinc-200 dark:border-zinc-800 hover:border-violet-300 bg-zinc-50/60 dark:bg-zinc-900/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold text-white bg-gradient-to-r ${ev.accentGradient}`}
                  >
                    {ev.shortName}
                  </span>
                  <span className="text-[11px] font-semibold text-zinc-500">
                    {ev.dateLabel}
                  </span>
                </div>
                <p className="font-bold text-sm mt-2.5 line-clamp-1">
                  {ev.title}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 flex items-center gap-1">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span className="truncate">{ev.venue}</span>
                </p>
                <div className="mt-3 pt-2.5 border-t border-zinc-200/70 dark:border-zinc-800 flex items-center gap-2 text-[11px] font-bold">
                  <span className="text-violet-600 dark:text-violet-400">
                    팀코 {teamCnt}팀
                  </span>
                  <span className="text-zinc-300 dark:text-zinc-700">|</span>
                  <span className="text-rose-600 dark:text-rose-400">
                    예약가능 스태프 {proCnt}명
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filtered Team Cosplay Section */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-extrabold">
              {activeEvent
                ? `🎪 [${activeEvent.shortName}] 모집 중인 팀코`
                : "실시간 인기 팀코 구인 보드"}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              캐릭터별 공석 여부를 확인하고 클릭 한 번으로 지원하거나 모집표 카드를 저장하세요
            </p>
          </div>
          <Link
            href="/team"
            className="inline-flex items-center gap-1 text-xs font-bold text-violet-600 dark:text-violet-400 hover:underline"
          >
            전체 팀코 보기 <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {filteredTeams.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-8 text-center text-sm text-zinc-500">
            선택한 행사의 등록된 팀코가 아직 없습니다. 첫 팀코 모집장이 되어보세요!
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
            <h2 className="text-lg font-extrabold">
              {activeEvent
                ? `✨ [${activeEvent.shortName}] 예약 가능한 전문 작업자`
                : "추천 전문 작업자 포트폴리오"}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              단가표와 매너온도를 한눈에 비교하고 간편 의뢰서로 바로 1:1 채팅을 시작하세요
            </p>
          </div>
          <Link
            href="/pro/makeup"
            className="inline-flex items-center gap-1 text-xs font-bold text-violet-600 dark:text-violet-400 hover:underline"
          >
            직군별 더보기 <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPros.map((pro) => {
            const owner = getUserByHandle(pro.userHandle);
            const meta = PRO_CATEGORY_META[pro.category];
            return (
              <div
                key={pro.id}
                className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800 p-5 flex flex-col justify-between shadow-2xs hover:border-violet-300 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                    <span className="text-sm font-extrabold text-violet-700 dark:text-violet-300">
                      {pro.basePriceLabel}
                    </span>
                  </div>

                  <Link href={`/pro/${pro.category}`} className="block mt-2.5">
                    <h3 className="font-extrabold text-base hover:text-violet-600 transition-colors">
                      {pro.title}
                    </h3>
                  </Link>

                  {/* Mini visual portfolio swatches */}
                  <div className="grid grid-cols-3 gap-2 mt-3">
                    {pro.portfolioSamples.map((sample, i) => (
                      <div
                        key={i}
                        className={`h-20 rounded-2xl bg-gradient-to-br ${sample.gradient} p-2.5 flex flex-col justify-end text-white`}
                      >
                        <span className="text-[10px] font-bold bg-black/35 backdrop-blur-2xs px-1.5 py-0.5 rounded w-fit">
                          {sample.tag}
                        </span>
                        <p className="text-[11px] font-bold leading-tight mt-1 line-clamp-1">
                          {sample.title}
                        </p>
                      </div>
                    ))}
                  </div>

                  <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold mt-3">
                    📅 {pro.availableDatesLabel}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                  {owner && (
                    <Link
                      href={`/@${owner.handle}`}
                      className="inline-flex items-center gap-2 text-xs"
                    >
                      <span
                        className={`w-7 h-7 rounded-full bg-gradient-to-br ${owner.avatarGradient} flex items-center justify-center text-white`}
                      >
                        {owner.avatarEmoji}
                      </span>
                      <span className="font-bold">{owner.nickname}</span>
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
                    className="px-3.5 py-1.5 rounded-xl bg-zinc-900 dark:bg-violet-600 text-white text-xs font-bold hover:opacity-90 cursor-pointer shrink-0"
                  >
                    1:1 예약 문의
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom 2-Column Strip: Account Promo & Community */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Account Promo (코스친소) */}
        <div className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800 p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="font-extrabold text-base">
              🔥 방금 끌올된 코스친소 · 계정 홍보
            </h2>
            <Link
              href="/promo"
              className="text-xs font-bold text-violet-600 dark:text-violet-400 hover:underline"
            >
              전체 보기
            </Link>
          </div>
          <div className="space-y-3">
            {users.slice(0, 3).map((u) => (
              <Link
                key={u.id}
                href={`/@${u.handle}`}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900/70 hover:bg-violet-50/60 dark:hover:bg-violet-950/30 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${u.avatarGradient} flex items-center justify-center text-lg text-white shrink-0`}
                  >
                    {u.avatarEmoji}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-sm">{u.nickname}</span>
                      <span className="text-xs text-zinc-400">@{u.handle}</span>
                      {u.xVerified && <XVerifiedBadge />}
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300 truncate mt-0.5">
                      {u.tendency.headline}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-violet-600 dark:text-violet-400 shrink-0">
                  {u.bumpedAt}
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Community Highlights */}
        <div className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800 p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="font-extrabold text-base">
              💬 커뮤니티 인기 노하우 & 코스 갤러리
            </h2>
            <Link
              href="/community"
              className="text-xs font-bold text-violet-600 dark:text-violet-400 hover:underline"
            >
              게시판 이동
            </Link>
          </div>
          <div className="space-y-3">
            {communityPosts.slice(0, 3).map((post) => (
              <Link
                key={post.id}
                href="/community"
                className="block p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900/70 hover:bg-violet-50/60 dark:hover:bg-violet-950/30 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm line-clamp-1">
                    {post.title}
                  </span>
                  <span className="text-xs font-bold text-rose-500 shrink-0">
                    ♥ {post.likeCount}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1 mt-1">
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
