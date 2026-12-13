"use client";

import React, { use } from "react";
import Link from "next/link";
import Image from "next/image";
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
  UserAvatar,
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
      <div className="cm-panel p-12 text-center">
        <p className="font-bold text-base">
          @{cleanHandle} 사용자를 찾을 수 없습니다.
        </p>
        <Link
          href="/promo"
          className="inline-block mt-4 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--surface)] text-sm font-semibold"
        >
          코스친소 목록 보기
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

  const coverUrl =
    profileUser.showcasePhotos.find((p) => p.imageUrl)?.imageUrl ||
    userPros.find((p) => p.coverImage)?.coverImage ||
    "/images/gallery-rooftop.jpg";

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
      {/* Postype-style Editorial Profile Header */}
      <section className="cm-panel overflow-hidden">
        <div className="relative h-36 sm:h-44 bg-[var(--quiet)]">
          <Image
            src={coverUrl}
            alt={`${profileUser.nickname} 커버`}
            fill
            sizes="(max-width: 960px) 100vw, 896px"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
        </div>

        <div className="p-6 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="-mt-12 relative z-10 rounded-full p-1 bg-[var(--surface)]">
                <UserAvatar nickname={profileUser.nickname} size="lg" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl font-bold text-[var(--ink)]">
                    {profileUser.nickname}
                  </h1>
                  <span className="text-sm text-[var(--muted)]">
                    @{profileUser.handle}
                  </span>
                  {profileUser.xVerified && (
                    <XVerifiedBadge handle={profileUser.xHandle} />
                  )}
                </div>
                <div className="flex items-center gap-2 mt-1 flex-wrap text-[13.5px] text-[var(--sub)]">
                  <span className="font-semibold text-[var(--accent)]">
                    {profileUser.roles.map((r) => ROLE_LABEL_MAP[r]).join(" · ")}
                  </span>
                  <span>·</span>
                  <span>
                    {profileUser.ageGroup === "adult" ? "성인" : "학생(미성년)"}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[var(--muted)]" />
                    {profileUser.region}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleCopyProfileLink}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--line)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--ink)] transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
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
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--line)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--ink)]"
                  >
                    {profileUser.visibility === "public" ? (
                      <>
                        <Globe className="w-3.5 h-3.5 text-emerald-600" />
                        전체 공개
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5 text-amber-600" />
                        회원만 공개
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => bumpUserPromo(profileUser.handle)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-xs font-semibold transition-colors"
                  >
                    <ArrowUpCircle className="w-3.5 h-3.5" />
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
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-xs font-semibold transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  1:1 채팅
                </button>
              )}
            </div>
          </div>

          <p className="mt-4 text-[14.5px] text-[var(--ink)] leading-relaxed">
            {profileUser.bio}
          </p>

          <div className="mt-4 pt-4 border-t border-[var(--line)] flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2 flex-wrap text-xs font-medium text-[var(--sub)]">
              {profileUser.xHandle && (
                <span className="px-2.5 py-1 rounded-md bg-[var(--quiet)]">
                  X {profileUser.xHandle}
                </span>
              )}
              {profileUser.instaHandle && (
                <span className="px-2.5 py-1 rounded-md bg-[var(--quiet)]">
                  Instagram {profileUser.instaHandle}
                </span>
              )}
              {profileUser.openChatUrl && (
                <a
                  href={profileUser.openChatUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--quiet)] hover:text-[var(--ink)]"
                >
                  오픈채팅 <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {!isMe && <ReportButton targetLabel={`@${profileUser.handle}`} />}
          </div>
        </div>
      </section>

      {/* Manner Temp & Tendency */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="cm-panel p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-bold text-[var(--ink)] flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-amber-500" />
              매너온도
            </span>
            <MannerTempPill temp={profileUser.mannerTemp} />
          </div>

          <div>
            <div className="tnum flex justify-between text-xs text-[var(--muted)] mb-1.5">
              <span>기본 36.5°C</span>
              <span className="font-semibold text-[var(--ink)]">
                현재 {profileUser.mannerTemp.toFixed(1)}°C
              </span>
            </div>
            <div className="h-2 rounded-full bg-[var(--quiet)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--accent)]"
                style={{ width: `${tempPercent}%` }}
              />
            </div>
          </div>

          <div className="divide-y divide-[var(--line)]">
            {profileUser.mannerBadges.map((b) => (
              <div
                key={b.label}
                className="py-2.5 first:pt-1 last:pb-0 flex items-center justify-between text-[13.5px]"
              >
                <span className="text-[var(--ink)]">{b.label}</span>
                <span className="tnum font-bold text-[var(--accent)]">
                  {b.count}회
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="cm-panel p-5 sm:p-6 space-y-3.5">
          <h2 className="text-[15px] font-bold text-[var(--ink)]">
            코스친소 성향표
          </h2>
          <p className="text-sm font-semibold text-[var(--ink)] leading-snug">
            {profileUser.tendency.headline}
          </p>

          <dl className="pt-2 border-t border-[var(--line)] text-[13.5px] space-y-2.5">
            <div className="flex items-center justify-between">
              <dt className="text-[var(--muted)]">추구 스타일</dt>
              <dd className="font-semibold text-[var(--ink)]">
                {profileUser.tendency.playStyle}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--muted)] mb-1.5">주력 장르</dt>
              <dd className="flex flex-wrap gap-1.5">
                {profileUser.mainGenres.map((g) => (
                  <span
                    key={g}
                    className="px-2.5 py-0.5 rounded-md bg-[var(--quiet)] text-xs font-medium text-[var(--ink)]"
                  >
                    {g}
                  </span>
                ))}
              </dd>
            </div>
            <div className="pt-2 border-t border-[var(--line)]">
              <dt className="text-[var(--muted)] mb-1">참고 · 주의 안내</dt>
              <dd className="text-[var(--sub)] leading-relaxed">
                {profileUser.tendency.avoidNotes}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Representative Photography Showcase (Real Images Only) */}
      {profileUser.showcasePhotos.some((p) => p.imageUrl) && (
        <section className="space-y-3">
          <h2 className="font-bold text-base text-[var(--ink)]">
            대표 촬영 · 작업 갤러리
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {profileUser.showcasePhotos
              .filter((p) => p.imageUrl)
              .map((photo, idx) => (
                <figure key={idx} className="cm-panel overflow-hidden">
                  <div className="relative aspect-[16/10] bg-[var(--quiet)]">
                    <Image
                      src={photo.imageUrl!}
                      alt={photo.title}
                      fill
                      sizes="(max-width: 640px) 100vw, 440px"
                      className="object-cover"
                    />
                  </div>
                  <figcaption className="p-4">
                    <span className="text-xs font-semibold text-[var(--accent)]">
                      {photo.genre}
                    </span>
                    <p className="font-bold text-sm text-[var(--ink)] mt-0.5">
                      {photo.title}
                    </p>
                    <p className="text-xs text-[var(--sub)] mt-0.5">
                      {photo.caption}
                    </p>
                  </figcaption>
                </figure>
              ))}
          </div>
        </section>
      )}

      {/* Active Pro Portfolios */}
      {userPros.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-bold text-base text-[var(--ink)]">
            운영 중인 영업 프로필
          </h2>
          {userPros.map((pro) => {
            const meta = PRO_CATEGORY_META[pro.category];
            return (
              <Link
                key={pro.id}
                href={`/pro/${pro.category}`}
                className="cm-panel p-5 flex items-center justify-between gap-4 hover:border-[var(--line-strong)] transition-colors"
              >
                <div className="min-w-0">
                  <span className="text-xs font-bold text-[var(--accent)]">
                    {meta.shortLabel}
                  </span>
                  <h3 className="font-bold text-[15px] text-[var(--ink)] mt-1 truncate">
                    {pro.title}
                  </h3>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium mt-1">
                    {pro.availableDatesLabel}
                  </p>
                </div>
                <span className="tnum font-extrabold text-[15px] text-[var(--ink)] shrink-0">
                  {pro.basePriceLabel}
                </span>
              </Link>
            );
          })}
        </section>
      )}

      {/* Hosted Team Cosplays */}
      {userTeams.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-bold text-base text-[var(--ink)]">
            모집 중인 팀코
          </h2>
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
