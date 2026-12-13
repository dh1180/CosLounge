"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Calendar, Lock, MapPin, Share2 } from "lucide-react";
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
      <article className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-6 flex flex-col justify-between gap-5 hover:border-gray-300 dark:hover:border-gray-700 transition-colors">
        {isLocked ? (
          <MembersOnlyLockCard
            label={`[${post.genre}] 회원 전용으로 등록된 팀코 모집글입니다`}
          />
        ) : (
          <>
            <div>
              {/* Clean Top Meta Row */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap text-[13px] font-semibold">
                  <span className="text-indigo-700 dark:text-indigo-400">
                    {post.genre}
                  </span>
                  <span className="text-gray-300 dark:text-gray-700">·</span>
                  <span className="text-gray-700 dark:text-gray-300">
                    {linkedEvent
                      ? linkedEvent.shortName
                      : post.purpose === "studio"
                      ? "스튜디오 촬영"
                      : "야외 촬영"}
                  </span>
                  {post.ageLimit === "adult_only" && (
                    <>
                      <span className="text-gray-300 dark:text-gray-700">·</span>
                      <span className="text-amber-700 dark:text-amber-400">
                        성인 한정
                      </span>
                    </>
                  )}
                  {post.visibility === "members_only" && (
                    <span className="inline-flex items-center gap-1 text-gray-500">
                      <Lock className="w-3.5 h-3.5" /> 회원공개
                    </span>
                  )}
                </div>

                <span
                  className={`text-[13px] font-bold px-2.5 py-1 rounded-lg shrink-0 ${
                    openSlots.length > 0
                      ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                      : "bg-gray-100 text-gray-500 dark:bg-gray-800"
                  }`}
                >
                  공석 {openSlots.length} / {totalSlots}
                </span>
              </div>

              {/* Title & Description */}
              <Link href={`/team/${post.id}`} className="block mt-3 group">
                <h3 className="text-[17px] font-bold text-gray-950 dark:text-white leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                  {post.title}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 line-clamp-2 leading-relaxed">
                  {post.description}
                </p>
              </Link>

              {/* Date & Region */}
              <div className="flex items-center gap-4 mt-3.5 text-[13px] text-gray-600 dark:text-gray-400 flex-wrap">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  {post.targetDate}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-gray-400" />
                  {post.region}
                </span>
              </div>

              {/* Clean Scannable Slot Grid */}
              <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 grid grid-cols-2 gap-2">
                {post.slots.map((slot) => (
                  <Link
                    key={slot.id}
                    href={`/team/${post.id}`}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-[13px] transition-colors ${
                      slot.status === "open"
                        ? "bg-white dark:bg-[#111318] border-indigo-200 dark:border-indigo-900 hover:border-indigo-400"
                        : slot.status === "pending"
                        ? "bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900"
                        : "bg-gray-50 dark:bg-gray-900/60 border-gray-200 dark:border-gray-800 text-gray-400"
                    }`}
                  >
                    <span
                      className={`font-semibold truncate ${
                        slot.status === "filled"
                          ? "line-through text-gray-400"
                          : "text-gray-900 dark:text-gray-100"
                      }`}
                    >
                      {slot.characterName}
                    </span>
                    <span
                      className={`text-xs font-bold shrink-0 ${
                        slot.status === "open"
                          ? "text-indigo-600 dark:text-indigo-400"
                          : slot.status === "pending"
                          ? "text-amber-700 dark:text-amber-400"
                          : "text-gray-400"
                      }`}
                    >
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

            {/* Footer */}
            <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-3 flex-wrap">
              {author ? (
                <Link
                  href={`/@${author.handle}`}
                  className="inline-flex items-center gap-2 text-sm hover:text-indigo-600"
                >
                  <span className="font-semibold text-gray-900 dark:text-gray-100">
                    {author.nickname}
                  </span>
                  {author.xVerified && <XVerifiedBadge />}
                  <MannerTempPill temp={author.mannerTemp} />
                </Link>
              ) : (
                <span className="text-sm text-gray-500">
                  @{post.authorHandle}
                </span>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-[13px] font-semibold text-gray-700 dark:text-gray-200 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  모집표
                </button>
                <Link
                  href={`/team/${post.id}`}
                  className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-[13px] font-semibold transition-colors"
                >
                  지원하기
                </Link>
              </div>
            </div>
          </>
        )}
      </article>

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
