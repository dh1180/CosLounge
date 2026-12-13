"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowUpCircle,
  ClipboardPaste,
  Copy,
  Lock,
  MapPin,
  MessageCircle,
  Search,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { ProCategory, ROLE_LABEL_MAP } from "@/lib/types";
import {
  MannerTempPill,
  MembersOnlyLockCard,
  XVerifiedBadge,
} from "@/components/UserBadges";
import { QuickImportModal } from "@/components/QuickImportModal";

export default function AccountPromoPage() {
  const {
    users,
    isLoggedIn,
    setLoginModalOpen,
    currentUser,
    bumpUserPromo,
    openApplicationModal,
    showToast,
  } = useCosMeet();

  const [quickImportOpen, setQuickImportOpen] = useState(false);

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
      showToast(`내 고유 프로필 주소(${url})가 복사되었습니다.`);
    } catch {
      showToast(`내 고유 프로필: /@${handle}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-gray-200 dark:border-gray-800">
        <div>
          <h1 className="text-2xl font-bold text-gray-950 dark:text-white">
            계정 홍보 · 코스친소
          </h1>
          <p className="text-[15px] text-gray-600 dark:text-gray-400 mt-1.5">
            성향표와 주력 장르로 잘 맞는 코스어와 작업자를 찾고 내 고유 프로필 링크를 홍보하세요.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (!isLoggedIn) {
                setLoginModalOpen(true);
                return;
              }
              setQuickImportOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-indigo-300 dark:border-indigo-700 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/70 text-sm font-semibold cursor-pointer"
          >
            <ClipboardPaste className="w-4 h-4" />
            X 트친소 10초 등록
          </button>
          <button
            type="button"
            onClick={handleCopyMyUrl}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#181b23] text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
          >
            <Copy className="w-4 h-4" />
            /@{currentUser?.handle || "yuna_cos"} 복사
          </button>
          <button
            type="button"
            onClick={() => bumpUserPromo(currentUser?.handle || "yuna_cos")}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
          >
            <ArrowUpCircle className="w-4 h-4" />
            내 카드 상단 끌올
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={genreQuery}
              onChange={(e) => setGenreQuery(e.target.value)}
              placeholder="주력 장르 또는 닉네임 검색"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-gray-50 dark:bg-[#111318] border border-gray-200 dark:border-gray-700 text-sm focus:outline-none focus:border-indigo-600"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-[#111318] border border-gray-200 dark:border-gray-700 text-sm font-medium"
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
              className="px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-[#111318] border border-gray-200 dark:border-gray-700 text-sm font-medium"
            >
              <option value="all">성향 전체</option>
              <option value="즐코 위주">즐코</option>
              <option value="즐코·퀄코 밸런스">밸런스</option>
              <option value="퀄코·싱크 중심">퀄코</option>
            </select>

            <select
              value={ageFilter}
              onChange={(e) => setAgeFilter(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-[#111318] border border-gray-200 dark:border-gray-700 text-sm font-medium"
            >
              <option value="all">연령 전체</option>
              <option value="adult">성인</option>
              <option value="minor">학생</option>
            </select>
          </div>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

          return (
            <div
              key={user.id}
              className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <Link
                    href={`/@${user.handle}`}
                    className="flex items-center gap-3.5 group"
                  >
                    <div className="w-12 h-12 rounded-full bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 flex items-center justify-center text-base font-bold shrink-0">
                      {user.nickname.slice(0, 1)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-base text-gray-950 dark:text-white group-hover:text-indigo-600">
                          {user.nickname}
                        </span>
                        <span className="text-[13px] text-gray-500">
                          @{user.handle}
                        </span>
                        {user.xVerified && (
                          <XVerifiedBadge handle={user.xHandle} />
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1 flex-wrap text-[13px] text-gray-600 dark:text-gray-400">
                        <span className="font-semibold text-indigo-700 dark:text-indigo-400">
                          {user.roles.map((r) => ROLE_LABEL_MAP[r]).join(" · ")}
                        </span>
                        <span>·</span>
                        <span>
                          {user.ageGroup === "adult" ? "성인" : "학생(미성년)"}
                        </span>
                        <MannerTempPill temp={user.mannerTemp} />
                        {user.visibility === "members_only" && (
                          <Lock className="w-3.5 h-3.5 text-gray-400" />
                        )}
                      </div>
                    </div>
                  </Link>

                  <span className="text-[13px] text-gray-500 shrink-0">
                    {user.bumpedAt}
                  </span>
                </div>

                <p className="mt-4 font-semibold text-[15px] text-gray-950 dark:text-white leading-snug">
                  {user.tendency.headline}
                </p>

                <div className="mt-4 rounded-xl bg-gray-50 dark:bg-[#111318] border border-gray-100 dark:border-gray-800 p-4 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">활동 성향</span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {user.tendency.playStyle}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">활동 지역</span>
                    <span className="inline-flex items-center gap-1 font-medium text-gray-800 dark:text-gray-200">
                      <MapPin className="w-3.5 h-3.5 text-gray-400" />
                      {user.region}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-gray-200/70 dark:border-gray-800">
                    <span className="text-xs font-semibold text-gray-500 block mb-1.5">
                      주력 장르
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {user.mainGenres.map((g) => (
                        <span
                          key={g}
                          className="px-2.5 py-0.5 rounded-md bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-700 text-[13px] font-medium"
                        >
                          {g}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-2">
                <span className="text-[13px] text-gray-500 truncate">
                  {user.xHandle ? `X ${user.xHandle}` : ""}
                </span>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/@${user.handle}`}
                    className="px-3.5 py-2 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-[13px] font-semibold"
                  >
                    프로필 보기
                  </Link>
                  <button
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-indigo-600 text-white text-[13px] font-semibold cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    인사하기
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {quickImportOpen && (
        <QuickImportModal
          mode="promo"
          onClose={() => setQuickImportOpen(false)}
        />
      )}
    </div>
  );
}
