"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowUpCircle,
  ExternalLink,
  Lock,
  MapPin,
  MessageCircleHeart,
  Search,
  UserCheck,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { ProCategory, ROLE_LABEL_MAP } from "@/lib/types";
import {
  MannerTempPill,
  MembersOnlyLockCard,
  XVerifiedBadge,
} from "@/components/UserBadges";

export default function AccountPromoPage() {
  const {
    users,
    isLoggedIn,
    currentUser,
    bumpUserPromo,
    openApplicationModal,
    showToast,
  } = useCosMeet();

  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [ageFilter, setAgeFilter] = useState<string>("all");
  const [styleFilter, setStyleFilter] = useState<string>("all");
  const [genreQuery, setGenreQuery] = useState<string>("");

  const filteredUsers = users.filter((u) => {
    if (
      roleFilter !== "all" &&
      !u.roles.includes(roleFilter as "cosplayer" | ProCategory)
    ) {
      return false;
    }
    if (ageFilter !== "all" && u.ageGroup !== ageFilter) return false;
    if (styleFilter !== "all" && u.tendency.playStyle !== styleFilter) {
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
    const handle = currentUser?.handle || "yuna_cos";
    const url = `${window.location.origin}/@${handle}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`내 고유 프로필 주소(${url})가 복사되었습니다! X 바이오에 걸어보세요.`);
    } catch {
      showToast(`내 고유 프로필: /@${handle}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Quick Bump / My Link Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-violet-600" />
            <h1 className="text-2xl font-extrabold">
              계정 홍보 · 코스친소 디렉토리
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            성향표·주력 장르·활동 지역으로 잘 맞는 코스어와 작업자를 찾고, 내 고유 링크(/@아이디)를 홍보하세요.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyMyUrl}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-bold hover:border-violet-400 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-violet-500" />
            내 고유 링크(/@{currentUser?.handle || "yuna_cos"}) 복사
          </button>
          <button
            type="button"
            onClick={() => bumpUserPromo(currentUser?.handle || "yuna_cos")}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-xs font-extrabold shadow-sm hover:opacity-95 cursor-pointer"
          >
            <ArrowUpCircle className="w-4 h-4" />
            내 홍보 카드 상단 끌올(UP)
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={genreQuery}
              onChange={(e) => setGenreQuery(e.target.value)}
              placeholder="주력 장르(원신, 하이큐, 프세카 등) 또는 닉네임 검색..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs sm:text-sm focus:outline-none focus:border-violet-500"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold"
          >
            <option value="all">역할 전체</option>
            <option value="cosplayer">코스어</option>
            <option value="makeup">메쿠사</option>
            <option value="photo">사진사</option>
            <option value="wig">가발 세팅사</option>
            <option value="craft">의상·소품 수주사</option>
          </select>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={styleFilter}
              onChange={(e) => setStyleFilter(e.target.value)}
              className="px-2.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold"
            >
              <option value="all">성향 전체</option>
              <option value="즐코 위주">즐코 위주</option>
              <option value="즐코·퀄코 밸런스">밸런스형</option>
              <option value="퀄코·싱크 중심">퀄코·싱크</option>
            </select>

            <select
              value={ageFilter}
              onChange={(e) => setAgeFilter(e.target.value)}
              className="px-2.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold"
            >
              <option value="all">연령 전체</option>
              <option value="adult">성인</option>
              <option value="minor">학생(미성년)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Profile Promo Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredUsers.map((user) => {
          const isLocked = user.visibility === "members_only" && !isLoggedIn;

          if (isLocked) {
            return (
              <MembersOnlyLockCard
                key={user.id}
                label={`[@${user.handle}] 로그인 회원에게만 공개된 코스친소 프로필 카드입니다`}
              />
            );
          }

          return (
            <div
              key={user.id}
              className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800 p-5 flex flex-col justify-between gap-4 shadow-2xs hover:border-violet-300 transition-all"
            >
              <div>
                {/* Top User Row */}
                <div className="flex items-start justify-between gap-3">
                  <Link
                    href={`/@${user.handle}`}
                    className="flex items-center gap-3 group"
                  >
                    <div
                      className={`w-13 h-13 rounded-2xl bg-gradient-to-br ${user.avatarGradient} flex items-center justify-center text-2xl text-white shadow-xs shrink-0`}
                    >
                      {user.avatarEmoji}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-extrabold text-base group-hover:text-violet-600 transition-colors">
                          {user.nickname}
                        </span>
                        <span className="text-xs text-zinc-400">
                          @{user.handle}
                        </span>
                        {user.xVerified && (
                          <XVerifiedBadge handle={user.xHandle} />
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        {user.roles.map((r) => (
                          <span
                            key={r}
                            className="px-2 py-0.5 rounded-md bg-violet-50 dark:bg-violet-950/70 text-violet-700 dark:text-violet-300 text-[11px] font-bold"
                          >
                            {ROLE_LABEL_MAP[r]}
                          </span>
                        ))}
                        <span className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-[11px] font-semibold">
                          {user.ageGroup === "adult" ? "성인" : "학생(미성년)"}
                        </span>
                        <MannerTempPill temp={user.mannerTemp} />
                        {user.visibility === "members_only" && (
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-zinc-400">
                            <Lock className="w-3 h-3" /> 회원공개
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>

                  <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400 shrink-0">
                    {user.bumpedAt}
                  </span>
                </div>

                {/* Headline */}
                <p className="mt-3.5 font-extrabold text-sm text-zinc-900 dark:text-zinc-100">
                  “{user.tendency.headline}”
                </p>

                {/* Structured Tendency Sheet Box (성향표) */}
                <div className="mt-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-100 dark:border-zinc-800 p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-zinc-500">활동 성향</span>
                    <span className="font-extrabold text-violet-700 dark:text-violet-300">
                      {user.tendency.playStyle}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-zinc-500">활동 지역</span>
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <MapPin className="w-3 h-3 text-rose-500" />
                      {user.region}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-zinc-500 block mb-1">
                      주력 장르
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {user.mainGenres.map((g) => (
                        <span
                          key={g}
                          className="px-2 py-0.5 rounded-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[11px] font-bold"
                        >
                          {g}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="font-bold text-zinc-500 block mb-1">
                      교류 태그
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {user.tendency.socialTags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-[11px] font-semibold"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Bottom Actions */}
              <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  {user.xHandle && <span>𝕏 {user.xHandle}</span>}
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/@${user.handle}`}
                    className="px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:border-violet-400 text-xs font-bold"
                  >
                    /@{user.handle} 프로필
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      openApplicationModal({
                        contextType: "promo",
                        contextTitle: `[코스친소/교류 인사] @${user.handle}님에게 인사하기`,
                        contextLink: `/@${user.handle}`,
                        partnerHandle: user.handle,
                        presetRoleOrOption: "코스친소 · 트윈/팀코 교류 희망",
                        openChatUrl: user.openChatUrl,
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <MessageCircleHeart className="w-3.5 h-3.5" />
                    친소 인사
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
