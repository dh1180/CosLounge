"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, Flame, Flag, Lock } from "lucide-react";
import { CosUser } from "@/lib/types";
import { useCosMeet } from "@/context/CosMeetContext";

export function MannerTempPill({ temp }: { temp: number }) {
  return (
    <span
      className="tnum inline-flex items-center gap-1 rounded-md bg-[var(--quiet)] px-2 py-0.5 text-xs font-semibold text-[var(--ink)]"
      title="매칭 확정 후 받은 키워드 매너 후기로 산정된 매너온도"
    >
      <Flame className="w-3.5 h-3.5 text-amber-500" />
      {temp.toFixed(1)}°C
    </span>
  );
}

export function XVerifiedBadge({ handle }: { handle?: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 px-1.5 py-0.5 text-[11px] font-semibold"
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
      className="inline-flex items-center gap-3 group"
    >
      <div className="w-9 h-9 rounded-full bg-[var(--ink)] text-[var(--surface)] flex items-center justify-center text-sm font-bold shrink-0">
        {user.nickname.slice(0, 1)}
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-semibold text-sm text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
            {user.nickname}
          </span>
          <span className="text-xs text-[var(--muted)]">@{user.handle}</span>
          {user.xVerified && <XVerifiedBadge handle={user.xHandle} />}
        </div>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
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
      <div className="flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-[var(--quiet)] text-[var(--sub)] flex items-center justify-center shrink-0">
          <Lock className="w-4.5 h-4.5" />
        </div>
        <div>
          <p className="font-semibold text-[15px] text-[var(--ink)]">{label}</p>
          <p className="text-sm text-[var(--sub)] mt-0.5">
            작성자가 비회원 스크래핑 방지를 위해 회원 전용 공개로 설정했습니다.
          </p>
        </div>
      </div>
      <button
        onClick={() => setLoginModalOpen(true)}
        className="px-4 py-2.5 rounded-xl bg-[var(--ink)] text-[var(--surface)] hover:opacity-90 text-sm font-semibold shrink-0 transition-opacity"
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
