"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Calendar, Lock, MapPin, Share2 } from "lucide-react";
import { TeamPost } from "@/lib/types";
import { useCosMeet } from "@/context/CosMeetContext";
import {
  MannerTempPill,
  MembersOnlyLockCard,
  XVerifiedBadge,
} from "./UserBadges";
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
      <article className="cm-team">
        {isLocked ? (
          <MembersOnlyLockCard
            label={`[${post.genre}] 회원 전용으로 등록된 팀코 모집글입니다`}
          />
        ) : (
          <>
            {/* Top Metadata Bar */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap text-[13px]">
                <span className="px-2 py-0.5 rounded-md bg-[var(--wash)] text-[var(--accent)] font-bold">
                  {post.genre}
                </span>
                <span className="font-medium text-[var(--sub)]">
                  {linkedEvent?.shortName ??
                    (post.purpose === "studio" ? "스튜디오 촬영" : "야외 촬영")}
                </span>
                {post.ageLimit === "adult_only" && (
                  <>
                    <span className="text-[var(--line-strong)]">·</span>
                    <span className="font-medium text-amber-700 dark:text-amber-400">
                      성인 한정
                    </span>
                  </>
                )}
                {post.visibility === "members_only" && (
                  <span
                    className="inline-flex items-center gap-1 text-[var(--muted)]"
                    title="로그인 회원 공개"
                  >
                    <Lock className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>

              <span
                className={`tnum text-xs font-bold px-2.5 py-1 rounded-md ${
                  openSlots.length > 0
                    ? "bg-[var(--quiet)] text-[var(--ink)]"
                    : "bg-[var(--quiet)] text-[var(--muted)]"
                }`}
              >
                {openSlots.length > 0
                  ? `공석 ${openSlots.length} / ${totalSlots}`
                  : "모집 마감"}
              </span>
            </div>

            {/* Title & Summary */}
            <Link href={`/team/${post.id}`} className="group block">
              <h3 className="text-[17px] font-bold text-[var(--ink)] leading-snug group-hover:text-[var(--accent)] transition-colors">
                {post.title}
              </h3>
              <p className="text-sm text-[var(--sub)] mt-1.5 line-clamp-1">
                {post.description}
              </p>
            </Link>

            {/* Date & Region */}
            <div className="tnum flex items-center gap-4 flex-wrap text-[13px] text-[var(--sub)]">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[var(--muted)]" />
                {post.targetDate}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[var(--muted)]" />
                {post.region}
              </span>
            </div>

            {/* Structured Character Slot Pills (Crepe-style clear status indicators) */}
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {post.slots.map((slot) => (
                <Link
                  key={slot.id}
                  href={`/team/${post.id}`}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[13px] transition-colors ${
                    slot.status === "open"
                      ? "bg-[var(--surface)] border-[var(--line-strong)] text-[var(--ink)] hover:border-[var(--accent)] font-semibold"
                      : slot.status === "pending"
                      ? "bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-300 font-medium"
                      : "bg-[var(--quiet)] border-transparent text-[var(--muted)] line-through"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      slot.status === "open"
                        ? "bg-[var(--accent)]"
                        : slot.status === "pending"
                        ? "bg-amber-500"
                        : "bg-[var(--muted)]/50"
                    }`}
                  />
                  <span>{slot.characterName}</span>
                  <span
                    className={`text-[11px] font-bold ${
                      slot.status === "open"
                        ? "text-[var(--accent)]"
                        : slot.status === "pending"
                        ? "text-amber-700 dark:text-amber-300"
                        : "text-[var(--muted)]"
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

            {/* Footer */}
            <footer className="mt-auto pt-3.5 border-t border-[var(--line)] flex items-center justify-between gap-3 flex-wrap">
              {author ? (
                <Link
                  href={`/@${author.handle}`}
                  className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--ink)] hover:text-[var(--accent)] transition-colors"
                >
                  <span>{author.nickname}</span>
                  {author.xVerified && <XVerifiedBadge />}
                  <MannerTempPill temp={author.mannerTemp} />
                </Link>
              ) : (
                <span className="text-[13px] text-[var(--sub)]">
                  @{post.authorHandle}
                </span>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--quiet)] text-[13px] font-semibold text-[var(--sub)] hover:text-[var(--ink)] transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  모집표
                </button>
                <Link
                  href={`/team/${post.id}`}
                  className="px-3.5 py-1.5 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-[13px] font-semibold transition-colors"
                >
                  {openSlots.length ? "지원하기" : "상세 보기"}
                </Link>
              </div>
            </footer>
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
