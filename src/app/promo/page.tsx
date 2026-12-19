"use client";

import { BoardHeading } from "@/components/BoardHeading";
import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowUpCircle,
  ClipboardPaste,
  Copy,
  ExternalLink,
  Lock,
  MapPin,
  MessageCircle,
  Search,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { buildXProfileUrl } from "@/lib/security";
import { ActivityRole, ROLE_LABEL_MAP, ROLE_OPTIONS } from "@/lib/types";
import {
  MannerTempPill,
  MembersOnlyLockCard,
  UserAvatar,
  XVerifiedBadge,
} from "@/components/UserBadges";
import { EditProfileModal } from "@/components/EditProfileModal";
import { QuickImportModal } from "@/components/QuickImportModal";
import { ImageLightbox, LightboxItem } from "@/components/ImageLightbox";

export default function AccountPromoPage() {
  const {
    users,
    isLoggedIn,
    isBlocked,
    setLoginModalOpen,
    currentUser,
    bumpUserPromo,
    openApplicationModal,
    showToast,
  } = useCosMeet();

  const [editing, setEditing] = useState(false);
  const [quickImportOpen, setQuickImportOpen] = useState(false);
  const [lightboxItem, setLightboxItem] = useState<LightboxItem | null>(null);
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [ageFilter, setAgeFilter] = useState<string>("all");
  const [styleFilter, setStyleFilter] = useState<string>("all");
  const [genreQuery, setGenreQuery] = useState<string>("");

  const filtering = !!genreQuery.trim() || [roleFilter, ageFilter, styleFilter].some(value => value !== "all");
  const filteredUsers = users.filter((u) => {
    if (isBlocked(u.handle)) return false;
    if (filtering && !isLoggedIn && u.visibility === "members_only") return false;
    if (
      roleFilter !== "all" &&
      !u.roles.includes(roleFilter as ActivityRole)
    ) {
      return false;
    }
    if (ageFilter !== "all" && u.ageGroup !== ageFilter) return false;
    if (styleFilter !== "all" && (u.roles.includes("spectator") || u.tendency.playStyle !== styleFilter)) {
      return false;
    }
    if (genreQuery.trim()) {
      const q = genreQuery.toLowerCase();
      const matchGenre = u.mainGenres.some((g) => g.toLowerCase().includes(q));
      const matchName =
        u.nickname.toLowerCase().includes(q) ||
        u.handle.toLowerCase().includes(q) ||
        u.tendency.headline.toLowerCase().includes(q);
      if (!matchGenre && !matchName) return false;
    }
    return true;
  });

  const handleCopyMyUrl = async () => {
    if (!currentUser) {
      setLoginModalOpen(true);
      return;
    }
    const handle = currentUser.handle;
    const url = `${window.location.origin}/@${handle}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`내 고유 프로필 주소(${url})가 복사되었습니다.`);
    } catch {
      showToast(`내 고유 프로필: /@${handle}`);
    }
  };

  return (
    <div className="promo-board space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[var(--line)]">
        <BoardHeading art="coa">
          <h1 className="text-2xl font-bold text-[var(--ink)] tracking-tight">
            코스친소
          </h1>
          <p className="text-sm text-[var(--sub)] mt-1">
            같은 작품을 좋아하는 코스어와 작업자를 만나보세요.
          </p>
        </BoardHeading>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!isLoggedIn) {
                setLoginModalOpen(true);
                return;
              }
              setQuickImportOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] hover:bg-[var(--quiet)] text-[13.5px] font-semibold text-[var(--ink)] transition-colors"
          >
            <ClipboardPaste className="w-4 h-4 text-[var(--accent)]" />
            X 글 불러오기
          </button>
          {currentUser && (
            <>
              <button
                type="button"
                onClick={handleCopyMyUrl}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--quiet)] text-[13.5px] font-semibold text-[var(--sub)] hover:text-[var(--ink)] transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
                내 링크 복사
              </button>
              <button
                type="button"
                onClick={() => bumpUserPromo(currentUser.handle)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-[13.5px] font-semibold transition-colors"
              >
                <ArrowUpCircle className="w-4 h-4" />
                끌어올리기
              </button>
            </>
          )}
        </div>
      </div>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--wash)] p-4 sm:p-5">
        <div className="min-w-0">
          <h2 className="font-bold">어떤 코스 친구를 만나고 싶나요?</h2>
          <p className="mt-1 text-sm text-[var(--sub)]">프로필에 좋아하는 작품과 한 줄 소개를 적어보세요. 구경만 해도 좋아요.</p>
        </div>
        <button type="button" className="rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white"
          onClick={() => currentUser && isLoggedIn ? setEditing(true) : setLoginModalOpen(true)}>
          내 코스친소 쓰기
        </button>
      </section>
      {editing && currentUser && <EditProfileModal user={currentUser} onClose={() => setEditing(false)} />}

      {/* Filters */}
      <div className="promo-filters cm-panel p-4">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={genreQuery}
              onChange={(e) => setGenreQuery(e.target.value)}
              placeholder="주력 장르 또는 닉네임 검색"
              className="w-full pl-10 pr-4 py-2 rounded-lg bg-[var(--quiet)] border border-transparent focus:border-[var(--ink)] focus:bg-[var(--surface)] text-sm focus:outline-none transition-colors"
            />
          </div>

          <select
            aria-label="역할" value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-sm font-medium text-[var(--ink)]"
          >
            <option value="all">역할 전체</option>
            {ROLE_OPTIONS.map((role) => (
              <option key={role} value={role}>{ROLE_LABEL_MAP[role]}</option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="성향" value={styleFilter}
              onChange={(e) => setStyleFilter(e.target.value)}
              className="px-2.5 py-2 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-sm font-medium text-[var(--ink)]"
            >
              <option value="all">성향</option>
              <option value="즐코 위주">즐코</option>
              <option value="즐코·퀄코 밸런스">밸런스</option>
              <option value="퀄코·싱크 중심">퀄코</option>
            </select>

            <select
              aria-label="연령" value={ageFilter}
              onChange={(e) => setAgeFilter(e.target.value)}
              className="px-2.5 py-2 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-sm font-medium text-[var(--ink)]"
            >
              <option value="all">연령</option>
              <option value="adult">성인</option>
              <option value="minor">학생</option>
            </select>
          </div>
        </div>
      </div>

      {!filteredUsers.length && filtering && (
        <div className="empty-results">
          <p>조건에 맞는 친구를 찾지 못했어요.</p>
          <button type="button" onClick={() => {
            setGenreQuery(""); setRoleFilter("all"); setAgeFilter("all"); setStyleFilter("all");
          }}>조건 초기화</button>
        </div>
      )}

      {/* Cards Grid (Flat hierarchy, zero card-ception) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredUsers.map((user) => {
          const isLocked = user.visibility === "members_only" && !isLoggedIn;

          if (isLocked) {
            return (
              <MembersOnlyLockCard
                key={user.id}
                label={`@${user.handle}님의 회원 전용 코스친소 카드입니다`}
              />
            );
          }

          const featuredPhoto = user.showcasePhotos.find((p) => p.imageUrl);

          return (
            <article
              key={user.id}
              className="cm-panel overflow-hidden flex flex-col justify-between hover:border-[var(--line-strong)] transition-colors"
            >
              <div>
                {/* Representative Cosplay / Work Photo (1 per profile card) */}
                {featuredPhoto?.imageUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxItem({
                        imageUrl: featuredPhoto.imageUrl!,
                        title: `${user.nickname} · ${featuredPhoto.title}`,
                        genre: featuredPhoto.genre,
                        caption: featuredPhoto.caption,
                      })
                    }
                    className="relative aspect-[4/4] w-full bg-[var(--quiet)] overflow-hidden group block text-left"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={featuredPhoto.imageUrl}
                      alt={`${user.nickname} 대표 코스프레 사진`}
                      className="w-full h-full object-cover object-[50%_20%] group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent px-4 py-3 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-block px-2 py-0.5 rounded bg-black/50 text-white text-[11px] font-semibold">
                          {featuredPhoto.genre}
                        </span>
                        <p className="text-white text-xs font-semibold truncate mt-1">
                          {featuredPhoto.title}
                        </p>
                      </div>
                    </div>
                  </button>
                )}

                <div className="p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      href={`/@${user.handle}`}
                      className="flex items-center gap-3 group min-w-0"
                    >
                      <UserAvatar
                        nickname={user.nickname}
                        avatarUrl={user.avatarUrl}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-[15px] text-[var(--ink)] group-hover:text-[var(--accent)] truncate">
                            {user.nickname}
                          </span>
                          <span className="text-xs text-[var(--muted)]">
                            @{user.handle}
                          </span>
                          {user.xVerified && (
                            <XVerifiedBadge handle={user.xHandle} nestedInLink />
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap text-xs text-[var(--sub)]">
                          <span className="font-semibold text-[var(--accent)]">
                            {user.roles.map((r) => ROLE_LABEL_MAP[r]).join(" · ")}
                          </span>
                          <span>·</span>
                          <span>
                            {user.ageGroup === "adult" ? "성인" : "학생(미성년)"}
                          </span>
                          <MannerTempPill temp={user.mannerTemp} />
                          {user.visibility === "members_only" && (
                            <Lock className="w-3 h-3 text-[var(--muted)]" />
                          )}
                        </div>
                      </div>
                    </Link>

                    <span className="text-xs text-[var(--muted)] shrink-0">
                      {user.bumpedAt}
                    </span>
                  </div>

                  <p className="mt-4 font-semibold text-[15px] text-[var(--ink)] leading-snug">
                    {user.tendency.headline}
                  </p>

                  {/* Clean Key-Value Tendency Rows */}
                  <dl className="mt-4 pt-3.5 border-t border-[var(--line)] space-y-2 text-[13px]">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[var(--muted)]">활동 성향</dt>
                      <dd className="font-semibold text-[var(--ink)]">
                        {user.roles.includes("spectator") ? "관람 위주" : user.tendency.playStyle}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[var(--muted)]">활동 지역</dt>
                      <dd className="inline-flex items-center gap-1 font-medium text-[var(--sub)]">
                        <MapPin className="w-3.5 h-3.5 text-[var(--muted)]" />
                        {user.region}
                      </dd>
                    </div>
                    <div className="pt-1.5 flex flex-wrap gap-1.5">
                      {user.mainGenres.map((g) => (
                        <span
                          key={g}
                          className="px-2 py-0.5 rounded-md bg-[var(--quiet)] text-xs font-medium text-[var(--ink)]"
                        >
                          {g}
                        </span>
                      ))}
                    </div>
                  </dl>
                </div>
              </div>

              <div className="px-5 sm:px-6 py-3.5 border-t border-[var(--line)] flex items-center justify-between gap-2">
                {user.xHandle && buildXProfileUrl(user.xHandle) ? (
                  <a
                    href={buildXProfileUrl(user.xHandle)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[var(--muted)] hover:text-[var(--accent)] truncate transition-colors"
                  >
                    <span>𝕏 {user.xHandle}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ) : (
                  <span className="text-xs text-[var(--muted)] truncate">
                    {user.xHandle ? `𝕏 ${user.xHandle}` : ""}
                  </span>
                )}

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/@${user.handle}`}
                    className="px-3 py-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--ink)] transition-colors"
                  >
                    프로필
                  </Link>
                  {user.handle !== currentUser?.handle && <button
                    type="button"
                    onClick={() =>
                      openApplicationModal({
                        contextType: "promo",
                        contextTitle: `[코스친소 인사] @${user.handle}`,
                        contextLink: `/@${user.handle}`,
                        partnerHandle: user.handle,
                        presetRoleOrOption: "코스친소 · 트윈/팀코 교류 희망",
                        openChatUrl: user.openChatUrl,
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-xs font-semibold transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    인사하기
                  </button>}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {quickImportOpen && (
        <QuickImportModal
          mode="promo"
          onClose={() => setQuickImportOpen(false)}
        />
      )}

      {lightboxItem && (
        <ImageLightbox
          items={[lightboxItem]}
          index={0}
          onChangeIndex={() => {}}
          onClose={() => setLightboxItem(null)}
        />
      )}
    </div>
  );
}
