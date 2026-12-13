"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, Flame, Flag, Lock } from "lucide-react";
import { CosUser } from "@/lib/types";
import { useCosMeet } from "@/context/CosMeetContext";

const AVATAR_TONES = [
  "bg-[var(--wash)] text-[var(--accent)]",
  "bg-[var(--quiet)] text-[var(--ink)]",
  "bg-[#f5ecf1] text-[#7a1e47] dark:bg-[#2a1a23] dark:text-[#f5a8c8]",
];

export function UserAvatar({
  nickname,
  avatarUrl,
  size = "md",
}: {
  nickname: string;
  avatarUrl?: string;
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

  if (avatarUrl) {
    return (
      <span
        className={`${dims} rounded-full overflow-hidden inline-flex items-center justify-center shrink-0 ring-1 ring-black/10 dark:ring-white/15 bg-[var(--quiet)]`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={avatarUrl}
          alt={nickname}
          className="w-full h-full object-cover"
        />
      </span>
    );
  }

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
      <Flame className="w-3 h-3 text-[var(--accent)]" />
      {temp.toFixed(1)}°C
    </span>
  );
}

export function XVerifiedBadge({ handle }: { handle?: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md bg-[var(--quiet)] text-[var(--sub)] px-1.5 py-0.5 text-[11px] font-semibold shrink-0"
      title={handle ? `X 실계정 연동됨 (${handle})` : "X 실계정 연동됨"}
    >
      <CheckCircle2 className="w-3 h-3 text-[var(--ink)]" />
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
      <UserAvatar nickname={user.nickname} avatarUrl={user.avatarUrl} size="md" />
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
      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--muted)] hover:text-[var(--accent)] transition-colors"
    >
      <Flag className="w-3.5 h-3.5" />
      신고
    </button>
  );
}
