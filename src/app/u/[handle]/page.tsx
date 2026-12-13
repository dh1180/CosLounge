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
  MessageCircle,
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
      <div className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-10 text-center">
        <p className="font-bold text-base">
          @{cleanHandle} 사용자를 찾을 수 없습니다.
        </p>
        <Link
          href="/promo"
          className="inline-block mt-4 px-4 py-2.5 rounded-xl bg-gray-900 text-white text-sm font-semibold"
        >
          계정 홍보 목록 보기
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
      showToast(`고유 프로필 링크(${url})가 복사되었습니다.`);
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
      <section className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-full bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 flex items-center justify-center text-2xl font-bold shrink-0">
              {profileUser.nickname.slice(0, 1)}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-gray-950 dark:text-white">
                  {profileUser.nickname}
                </h1>
                <span className="text-sm font-medium text-gray-500">
                  @{profileUser.handle}
                </span>
                {profileUser.xVerified && (
                  <XVerifiedBadge handle={profileUser.xHandle} />
                )}
              </div>
              <div className="flex items-center gap-2 mt-1.5 flex-wrap text-sm text-gray-600 dark:text-gray-400">
                <span className="font-semibold text-indigo-700 dark:text-indigo-400">
                  {profileUser.roles.map((r) => ROLE_LABEL_MAP[r]).join(" · ")}
                </span>
                <span>·</span>
                <span>
                  {profileUser.ageGroup === "adult" ? "성인" : "학생(미성년)"}
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-gray-400" />
                  {profileUser.region}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleCopyProfileLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-300 dark:border-gray-700 text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
            >
              <Copy className="w-4 h-4" />
              링크 복사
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
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-300 dark:border-gray-700 text-sm font-semibold cursor-pointer"
                >
                  {profileUser.visibility === "public" ? (
                    <>
                      <Globe className="w-4 h-4 text-emerald-600" />
                      전체 공개
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 text-amber-600" />
                      회원만 공개
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => bumpUserPromo(profileUser.handle)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-900 dark:bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
                >
                  <ArrowUpCircle className="w-4 h-4" />
                  상단 끌올
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() =>
                  openApplicationModal({
                    contextType: "promo",
                    contextTitle: `[프로필 문의] @${profileUser.handle}`,
                    contextLink: `/@${profileUser.handle}`,
                    partnerHandle: profileUser.handle,
                    presetRoleOrOption: "코스친소 교류 / 작업·팀코 문의",
                    openChatUrl: profileUser.openChatUrl,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-900 dark:bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                1:1 채팅
              </button>
            )}
          </div>
        </div>

        <p className="mt-5 text-[15px] text-gray-800 dark:text-gray-200 leading-relaxed">
          {profileUser.bio}
        </p>

        <div className="mt-5 pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2.5 flex-wrap text-sm font-medium text-gray-700 dark:text-gray-300">
            {profileUser.xHandle && (
              <span className="px-3 py-1 rounded-lg bg-gray-100 dark:bg-gray-800">
                X {profileUser.xHandle}
              </span>
            )}
            {profileUser.instaHandle && (
              <span className="px-3 py-1 rounded-lg bg-gray-100 dark:bg-gray-800">
                Instagram {profileUser.instaHandle}
              </span>
            )}
            {profileUser.openChatUrl && (
              <a
                href={profileUser.openChatUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 hover:underline"
              >
                오픈채팅 <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          {!isMe && <ReportButton targetLabel={`@${profileUser.handle}`} />}
        </div>
      </section>

      {/* Manner Temp & Tendency Sheet */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-base font-bold flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-orange-500" />
              매너온도
            </span>
            <MannerTempPill temp={profileUser.mannerTemp} />
          </div>

          <div>
            <div className="flex justify-between text-xs text-gray-500 mb-1.5">
              <span>기본 36.5°C</span>
              <span className="font-semibold text-gray-900 dark:text-white">
                현재 {profileUser.mannerTemp.toFixed(1)}°C
              </span>
            </div>
            <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-600"
                style={{ width: `${tempPercent}%` }}
              />
            </div>
          </div>

          <div className="space-y-2">
            {profileUser.mannerBadges.map((b) => (
              <div
                key={b.label}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-[#111318] text-sm"
              >
                <span className="font-medium text-gray-800 dark:text-gray-200">
                  {b.label}
                </span>
                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                  {b.count}회
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-6 space-y-4">
          <h2 className="text-base font-bold">코스친소 성향표</h2>
          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-[#111318] px-4 py-3 rounded-xl border border-gray-100 dark:border-gray-800">
            {profileUser.tendency.headline}
          </p>

          <div className="text-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-gray-500">추구 스타일</span>
              <span className="font-semibold">
                {profileUser.tendency.playStyle}
              </span>
            </div>
            <div>
              <span className="text-gray-500 block mb-1.5">주력 장르</span>
              <div className="flex flex-wrap gap-1.5">
                {profileUser.mainGenres.map((g) => (
                  <span
                    key={g}
                    className="px-2.5 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-[13px] font-medium"
                  >
                    {g}
                  </span>
                ))}
              </div>
            </div>
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
              <span className="text-gray-500 block mb-1">참고 · 주의 안내</span>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                {profileUser.tendency.avoidNotes}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Active Pro Portfolios */}
      {userPros.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-bold text-lg">운영 중인 전문 영업 프로필</h2>
          {userPros.map((pro) => {
            const meta = PRO_CATEGORY_META[pro.category];
            return (
              <Link
                key={pro.id}
                href={`/pro/${pro.category}`}
                className="block rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-6 hover:border-indigo-400 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[13px] font-semibold border ${meta.badgeClass}`}
                  >
                    {meta.shortLabel}
                  </span>
                  <span className="font-bold text-base text-gray-950 dark:text-white">
                    {pro.basePriceLabel}
                  </span>
                </div>
                <h3 className="font-bold text-[17px] mt-3">{pro.title}</h3>
                <p className="text-sm text-emerald-700 dark:text-emerald-400 font-medium mt-1.5">
                  예약 가능: {pro.availableDatesLabel}
                </p>
              </Link>
            );
          })}
        </section>
      )}

      {/* Hosted Team Cosplays */}
      {userTeams.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-bold text-lg">모집 중인 팀코</h2>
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
