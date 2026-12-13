"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, Flame, Flag, Lock } from "lucide-react";
import { CosUser } from "@/lib/types";
import { useCosMeet } from "@/context/CosMeetContext";

const AVATAR_TONES = [
  "bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-200",
  "bg-sky-100 text-sky-800 dark:bg-sky-950/80 dark:text-sky-200",
  "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-200",
  "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-200",
  "bg-violet-100 text-violet-800 dark:bg-violet-950/80 dark:text-violet-200",
];

export function UserAvatar({
  nickname,
  size = "md",
}: {
  nickname: string;
  size?: "sm" | "md" | "lg";
}) {
  const code = nickname.charCodeAt(0) || 0;
  const tone = AVATAR_TONES[code % AVATAR_TONES.length];
  const dims =
    size === "lg"
      ? "w-14 h-14 text-lg"
      : size === "sm"
      ? "w-7 h-7 text-xs"
      : "w-9 h-9 text-sm";

  return (
    <span
      className={`${dims} ${tone} rounded-full inline-flex items-center justify-center font-bold shrink-0 ring-1 ring-black/5 dark:ring-white/10`}
    >
      {nickname.slice(0, 1)}
    </span>
  );
}

export function MannerTempPill({ temp }: { temp: number }) {
  return (
    <span
      className="tnum inline-flex items-center gap-1 rounded-md bg-[var(--quiet)] px-2 py-0.5 text-xs font-semibold text-[var(--ink)] shrink-0"
      title="매칭 확정 후 받은 키워드 매너 후기로 산정된 매너온도"
    >
      <Flame className="w-3 h-3 text-amber-500" />
      {temp.toFixed(1)}°C
    </span>
  );
}

export function XVerifiedBadge({ handle }: { handle?: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 px-1.5 py-0.5 text-[11px] font-semibold shrink-0"
      title={handle ? `X 실계정 연동됨 (${handle})` : "X 실계정 연동됨"}
    >
      <CheckCircle2 className="w-3 h-3" />
      X 인증
    </span>
  );
}

export function UserInlineCard({
  user,
  showAge = true,
}: {
  user: CosUser;
  showAge?: boolean;
}) {
  return (
    <Link
      href={`/@${user.handle}`}
      className="inline-flex items-center gap-2.5 group min-w-0"
    >
      <UserAvatar nickname={user.nickname} size="md" />
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-semibold text-sm text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors truncate">
            {user.nickname}
          </span>
          <span className="text-xs text-[var(--muted)]">@{user.handle}</span>
          {user.xVerified && <XVerifiedBadge handle={user.xHandle} />}
        </div>
        <div className="flex items-center gap-1.5 mt-0.5">
          <MannerTempPill temp={user.mannerTemp} />
          {showAge && (
            <span className="text-xs text-[var(--sub)]">
              {user.ageGroup === "adult" ? "성인" : "학생(미성년)"}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function MembersOnlyLockCard({
  label = "로그인한 회원에게만 공개된 콘텐츠입니다",
}: {
  label?: string;
}) {
  const { setLoginModalOpen } = useCosMeet();
  return (
    <div className="cm-panel p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-[var(--quiet)] text-[var(--sub)] flex items-center justify-center shrink-0">
          <Lock className="w-4 h-4" />
        </div>
        <div>
          <p className="font-semibold text-sm text-[var(--ink)]">{label}</p>
          <p className="text-[13px] text-[var(--sub)] mt-0.5">
            작성자가 비회원 열람을 제한한 콘텐츠입니다.
          </p>
        </div>
      </div>
      <button
        onClick={() => setLoginModalOpen(true)}
        className="px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:opacity-90 text-[13px] font-semibold shrink-0 transition-opacity"
      >
        로그인하고 보기
      </button>
    </div>
  );
}

export function ReportButton({ targetLabel }: { targetLabel: string }) {
  const { showToast } = useCosMeet();
  return (
    <button
      type="button"
      onClick={() =>
        showToast(
          `'${targetLabel}' 신고가 비공개 접수되었습니다. 운영팀이 검토합니다.`
        )
      }
      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--muted)] hover:text-rose-600 transition-colors"
    >
      <Flag className="w-3.5 h-3.5" />
      신고
    </button>
  );
}
