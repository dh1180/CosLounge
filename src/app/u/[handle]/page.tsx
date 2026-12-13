"use client";

import React, { use } from "react";
import Link from "next/link";
import {
  ArrowUpCircle,
  Copy,
  ExternalLink,
  Flame,
  Globe,
  Lock,
  MapPin,
  MessageCircleHeart,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { PRO_CATEGORY_META, ROLE_LABEL_MAP } from "@/lib/types";
import {
  MannerTempPill,
  MembersOnlyLockCard,
  ReportButton,
  XVerifiedBadge,
} from "@/components/UserBadges";
import { TeamCard } from "@/components/TeamCard";

export default function UserHandleProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = use(params);
  const cleanHandle = decodeURIComponent(handle).replace(/^@/, "");

  const {
    isLoggedIn,
    currentUser,
    getUserByHandle,
    teamPosts,
    proProfiles,
    bumpUserPromo,
    updateUserVisibility,
    openApplicationModal,
    showToast,
  } = useCosMeet();

  const profileUser = getUserByHandle(cleanHandle);

  if (!profileUser) {
    return (
      <div className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200 dark:border-zinc-800 p-10 text-center">
        <p className="font-extrabold text-base">
          @{cleanHandle} 사용자를 찾을 수 없습니다.
        </p>
        <Link
          href="/promo"
          className="inline-block mt-4 px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-bold"
        >
          계정 홍보 디렉토리 보기
        </Link>
      </div>
    );
  }

  const isMe = currentUser?.handle === profileUser.handle;
  const isLocked =
    profileUser.visibility === "members_only" && !isLoggedIn && !isMe;

  const userTeams = teamPosts.filter(
    (t) => t.authorHandle === profileUser.handle
  );
  const userPros = proProfiles.filter(
    (p) => p.userHandle === profileUser.handle
  );

  const handleCopyProfileLink = async () => {
    const url = `${window.location.origin}/@${profileUser.handle}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`고유 프로필 링크(${url})가 복사되었습니다!`);
    } catch {
      showToast(`/@${profileUser.handle}`);
    }
  };

  if (isLocked) {
    return (
      <div className="max-w-3xl mx-auto py-8">
        <MembersOnlyLockCard
          label={`@${profileUser.handle}님의 프로필과 성향표는 로그인 회원에게만 공개되어 있습니다`}
        />
      </div>
    );
  }

  const tempPercent = Math.min(
    100,
    Math.max(15, ((profileUser.mannerTemp - 30) / 20) * 100)
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Main Creator Profile Card */}
      <section className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800 overflow-hidden shadow-xs">
        <div
          className={`h-24 sm:h-28 bg-gradient-to-r ${profileUser.avatarGradient}`}
        />
        <div className="px-6 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-10">
            <div className="flex items-end gap-4">
              <div
                className={`w-20 h-20 rounded-3xl bg-gradient-to-br ${profileUser.avatarGradient} border-4 border-white dark:border-[#161424] flex items-center justify-center text-3xl text-white shadow-md`}
              >
                {profileUser.avatarEmoji}
              </div>
              <div className="pb-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-extrabold">
                    {profileUser.nickname}
                  </h1>
                  <span className="text-sm font-semibold text-zinc-400">
                    @{profileUser.handle}
                  </span>
                  {profileUser.xVerified && (
                    <XVerifiedBadge handle={profileUser.xHandle} />
                  )}
                </div>
                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                  {profileUser.roles.map((r) => (
                    <span
                      key={r}
                      className="px-2.5 py-0.5 rounded-full bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 text-xs font-extrabold"
                    >
                      {ROLE_LABEL_MAP[r]}
                    </span>
                  ))}
                  <span className="px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold">
                    {profileUser.ageGroup === "adult" ? "성인" : "학생(미성년)"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
                    <MapPin className="w-3.5 h-3.5 text-rose-500" />
                    {profileUser.region}
                  </span>
                </div>
              </div>
            </div>

            {/* Profile Action Buttons */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleCopyProfileLink}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-bold hover:border-violet-400 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                /@{profileUser.handle} 복사
              </button>

              {isMe ? (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      updateUserVisibility(
                        profileUser.handle,
                        profileUser.visibility === "public"
                          ? "members_only"
                          : "public"
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-bold cursor-pointer"
                  >
                    {profileUser.visibility === "public" ? (
                      <>
                        <Globe className="w-3.5 h-3.5 text-emerald-500" />
                        전체 공개 중
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5 text-amber-500" />
                        회원만 공개 중
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => bumpUserPromo(profileUser.handle)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-600 text-white text-xs font-extrabold cursor-pointer"
                  >
                    <ArrowUpCircle className="w-3.5 h-3.5" />
                    코스친소 끌올
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    openApplicationModal({
                      contextType: "promo",
                      contextTitle: `[프로필 1:1 문의] @${profileUser.handle}님에게 연락`,
                      contextLink: `/@${profileUser.handle}`,
                      partnerHandle: profileUser.handle,
                      presetRoleOrOption: "코스친소 교류 / 작업·팀코 문의",
                      openChatUrl: profileUser.openChatUrl,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-xs font-extrabold shadow-xs cursor-pointer"
                >
                  <MessageCircleHeart className="w-3.5 h-3.5" />
                  1:1 채팅 보내기
                </button>
              )}
            </div>
          </div>

          <p className="mt-4 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
            {profileUser.bio}
          </p>

          {/* External SNS Links */}
          <div className="mt-4 flex items-center justify-between flex-wrap gap-3 pt-3 border-t border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center gap-3 flex-wrap text-xs font-semibold text-zinc-600 dark:text-zinc-300">
              {profileUser.xHandle && (
                <span className="px-3 py-1 rounded-xl bg-zinc-100 dark:bg-zinc-800">
                  𝕏 {profileUser.xHandle}
                </span>
              )}
              {profileUser.instaHandle && (
                <span className="px-3 py-1 rounded-xl bg-zinc-100 dark:bg-zinc-800">
                  📸 Instagram {profileUser.instaHandle}
                </span>
              )}
              {profileUser.openChatUrl && (
                <a
                  href={profileUser.openChatUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300"
                >
                  오픈채팅 <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {!isMe && <ReportButton targetLabel={`@${profileUser.handle}`} />}
          </div>
        </div>
      </section>

      {/* 2-Column: Manner Temperature + Structured Tendency Sheet (성향표) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Manner Temp & Keyword Badges */}
        <div className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-extrabold flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-rose-500" />
              매너온도 & 받은 매너 배지
            </span>
            <MannerTempPill temp={profileUser.mannerTemp} />
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
              <span>첫 온도 36.5°C</span>
              <span className="font-bold text-violet-600 dark:text-violet-400">
                현재 {profileUser.mannerTemp.toFixed(1)}°C
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-rose-500 transition-all"
                style={{ width: `${tempPercent}%` }}
              />
            </div>
          </div>

          <div className="space-y-2">
            {profileUser.mannerBadges.map((b) => (
              <div
                key={b.label}
                className="flex items-center justify-between px-3.5 py-2 rounded-2xl bg-zinc-50 dark:bg-zinc-900/70 text-xs"
              >
                <span className="font-semibold">✨ {b.label}</span>
                <span className="font-extrabold text-violet-600 dark:text-violet-400">
                  {b.count}회
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Cosplay Tendency Sheet (성향표) */}
        <div className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800 p-5 space-y-3.5">
          <h2 className="text-sm font-extrabold">📋 코스친소 성향표</h2>
          <p className="text-xs font-bold text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/50 px-3.5 py-2.5 rounded-2xl">
            “{profileUser.tendency.headline}”
          </p>

          <div className="text-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-zinc-500 font-bold">추구 스타일</span>
              <span className="font-extrabold">
                {profileUser.tendency.playStyle}
              </span>
            </div>
            <div>
              <span className="text-zinc-500 font-bold block mb-1">
                주력 장르
              </span>
              <div className="flex flex-wrap gap-1.5">
                {profileUser.mainGenres.map((g) => (
                  <span
                    key={g}
                    className="px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 font-bold"
                  >
                    {g}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <span className="text-zinc-500 font-bold block mb-1">
                교류 방식
              </span>
              <div className="flex flex-wrap gap-1.5">
                {profileUser.tendency.socialTags.map((t) => (
                  <span
                    key={t}
                    className="px-2.5 py-0.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 font-semibold"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            </div>
            <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <span className="text-zinc-500 font-bold block mb-0.5">
                참고 · 지뢰/주의 안내
              </span>
              <p className="text-zinc-600 dark:text-zinc-400">
                {profileUser.tendency.avoidNotes}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Representative Cosplay / Work Showcase */}
      {profileUser.showcasePhotos.length > 0 && (
        <section className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800 p-5">
          <h2 className="font-extrabold text-base mb-3.5">
            대표 코스 · 작업 갤러리
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {profileUser.showcasePhotos.map((photo, idx) => (
              <div
                key={idx}
                className={`h-44 rounded-2xl bg-gradient-to-br ${photo.gradient} p-5 flex flex-col justify-between text-white shadow-xs`}
              >
                <span className="px-2.5 py-0.5 rounded-full bg-black/30 backdrop-blur-xs text-xs font-bold w-fit">
                  {photo.genre}
                </span>
                <div>
                  <h3 className="font-extrabold text-base">{photo.title}</h3>
                  <p className="text-xs text-white/85 mt-0.5">{photo.caption}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* User's Active Pro Portfolios */}
      {userPros.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-extrabold text-base">운영 중인 전문 영업 프로필</h2>
          {userPros.map((pro) => {
            const meta = PRO_CATEGORY_META[pro.category];
            return (
              <Link
                key={pro.id}
                href={`/pro/${pro.category}`}
                className="block rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200 dark:border-zinc-800 p-5 hover:border-violet-400 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${meta.badgeClass}`}
                  >
                    {meta.label}
                  </span>
                  <span className="font-extrabold text-sm text-violet-600 dark:text-violet-400">
                    {pro.basePriceLabel}
                  </span>
                </div>
                <h3 className="font-extrabold text-base mt-2">{pro.title}</h3>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-1">
                  📅 {pro.availableDatesLabel}
                </p>
              </Link>
            );
          })}
        </section>
      )}

      {/* User's Hosted Team Cosplays */}
      {userTeams.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-extrabold text-base">모집 중인 팀코 슬롯</h2>
          <div className="grid grid-cols-1 gap-4">
            {userTeams.map((post) => (
              <TeamCard key={post.id} post={post} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
