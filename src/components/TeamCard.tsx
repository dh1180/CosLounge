"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Calendar, Lock, MapPin, Share2, Users } from "lucide-react";
import { TeamPost } from "@/lib/types";
import { useCosMeet } from "@/context/CosMeetContext";
import { MembersOnlyLockCard, MannerTempPill, XVerifiedBadge } from "./UserBadges";
import { ShareCardModal } from "./ShareCardModal";

export function TeamCard({ post }: { post: TeamPost }) {
  const { isLoggedIn, events, getUserByHandle } = useCosMeet();
  const [shareOpen, setShareOpen] = useState(false);

  const author = getUserByHandle(post.authorHandle);
  const linkedEvent = events.find((e) => e.id === post.eventId);
  const openSlots = post.slots.filter((s) => s.status === "open");
  const totalSlots = post.slots.length;

  const isLocked = post.visibility === "members_only" && !isLoggedIn;

  return (
    <>
      <div className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800/90 overflow-hidden shadow-xs hover:shadow-md hover:border-violet-300 dark:hover:border-violet-700 transition-all">
        {/* Top Accent Strip */}
        <div
          className={`h-2 w-full bg-gradient-to-r ${post.bannerGradient}`}
        />

        <div className="p-5">
          {/* Badges Row */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                {post.genre}
              </span>
              {linkedEvent && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-600 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800">
                  🎪 {linkedEvent.shortName}
                </span>
              )}
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                {post.purpose === "event"
                  ? "행사 팀코"
                  : post.purpose === "studio"
                  ? "스튜디오 촬영"
                  : "야외 로케이션"}
              </span>
              {post.ageLimit === "adult_only" && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800">
                  성인 한정
                </span>
              )}
              {post.visibility === "members_only" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                  <Lock className="w-3 h-3" /> 회원만 공개
                </span>
              )}
            </div>

            <span
              className={`text-xs font-extrabold px-2.5 py-1 rounded-full ${
                openSlots.length > 0
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800"
              }`}
            >
              공석 {openSlots.length} / {totalSlots}
            </span>
          </div>

          {isLocked ? (
            <div className="mt-4">
              <MembersOnlyLockCard label={`[${post.genre}] 회원 전용으로 등록된 팀코 모집글입니다`} />
            </div>
          ) : (
            <>
              <Link href={`/team/${post.id}`} className="block mt-3 group">
                <h3 className="font-extrabold text-base sm:text-lg text-zinc-900 dark:text-zinc-100 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                  {post.title}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 line-clamp-2 leading-relaxed">
                  {post.description}
                </p>
              </Link>

              {/* Date & Region */}
              <div className="flex items-center gap-4 mt-3 text-xs text-zinc-500 dark:text-zinc-400 flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-violet-500" />
                  {post.targetDate}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" />
                  {post.region}
                </span>
              </div>

              {/* Character Slots Chips */}
              <div className="mt-4 pt-3.5 border-t border-zinc-100 dark:border-zinc-800/80">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> 캐릭터 · 스태프 슬롯 현황
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {post.slots.map((slot) => (
                    <Link
                      key={slot.id}
                      href={`/team/${post.id}`}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold border transition-colors ${
                        slot.status === "open"
                          ? "bg-violet-50/80 text-violet-700 border-violet-200 hover:bg-violet-100 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800"
                          : slot.status === "pending"
                          ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800"
                          : "bg-zinc-100/80 text-zinc-400 border-zinc-200 line-through dark:bg-zinc-900 dark:text-zinc-500 dark:border-zinc-800"
                      }`}
                    >
                      <span>
                        {slot.roleType === "photographer"
                          ? "📸 "
                          : slot.roleType === "supporter"
                          ? "🎒 "
                          : ""}
                        {slot.characterName}
                      </span>
                      <span className="text-[10px] font-extrabold">
                        {slot.status === "open"
                          ? "공석"
                          : slot.status === "pending"
                          ? "조율중"
                          : "확정"}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Footer: Author & Actions */}
              <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-2 flex-wrap">
                {author ? (
                  <Link
                    href={`/@${author.handle}`}
                    className="inline-flex items-center gap-2 text-xs hover:text-violet-600"
                  >
                    <span
                      className={`w-6 h-6 rounded-full bg-gradient-to-br ${author.avatarGradient} flex items-center justify-center text-white text-xs`}
                    >
                      {author.avatarEmoji}
                    </span>
                    <span className="font-bold">{author.nickname}</span>
                    {author.xVerified && <XVerifiedBadge />}
                    <MannerTempPill temp={author.mannerTemp} />
                  </Link>
                ) : (
                  <span className="text-xs text-zinc-500">@{post.authorHandle}</span>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShareOpen(true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:border-violet-400 text-xs font-bold text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5 text-violet-500" />
                    모집표 이미지
                  </button>
                  <Link
                    href={`/team/${post.id}`}
                    className="px-3.5 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold transition-colors"
                  >
                    슬롯 지원하기
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {shareOpen && (
        <ShareCardModal
          post={post}
          event={linkedEvent}
          onClose={() => setShareOpen(false)}
        />
      )}
    </>
  );
}
