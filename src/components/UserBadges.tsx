"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, Flame, Lock, ShieldAlert } from "lucide-react";
import { CosUser } from "@/lib/types";
import { useCosMeet } from "@/context/CosMeetContext";

export function MannerTempPill({ temp }: { temp: number }) {
  const isHot = temp >= 39.5;
  const isWarm = temp >= 37.5;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold border ${
        isHot
          ? "bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800"
          : isWarm
          ? "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800"
          : "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700"
      }`}
      title="매칭 확정 후 받은 키워드 매너 후기로 산정된 매너온도"
    >
      <Flame className="w-3 h-3" />
      {temp.toFixed(1)}°C
    </span>
  );
}

export function XVerifiedBadge({ handle }: { handle?: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 px-2 py-0.5 text-[11px] font-medium"
      title={handle ? `X(트위터) OAuth 실계정 연동됨 (${handle})` : "X 연동 인증됨"}
    >
      <CheckCircle2 className="w-3 h-3" />
      X 인증됨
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
      className="inline-flex items-center gap-2.5 group"
    >
      <div
        className={`w-9 h-9 rounded-full bg-gradient-to-br ${user.avatarGradient} flex items-center justify-center text-white text-base shadow-sm shrink-0`}
      >
        {user.avatarEmoji}
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
            {user.nickname}
          </span>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            @{user.handle}
          </span>
          {user.xVerified && <XVerifiedBadge handle={user.xHandle} />}
        </div>
        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
          <MannerTempPill temp={user.mannerTemp} />
          {showAge && (
            <span className="text-[11px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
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
    <div className="rounded-2xl border border-dashed border-violet-300 dark:border-violet-800 bg-violet-50/60 dark:bg-violet-950/25 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-violet-900/60 text-violet-600 dark:text-violet-300 flex items-center justify-center shrink-0">
          <Lock className="w-5 h-5" />
        </div>
        <div>
          <p className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
            {label}
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            작성자가 외부 스크래핑 및 비회원 노출 방지를 위해 &lsquo;회원만 공개&rsquo; 옵션을 설정했습니다.
          </p>
        </div>
      </div>
      <button
        onClick={() => setLoginModalOpen(true)}
        className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold shrink-0 transition-colors cursor-pointer"
      >
        3초 소셜 로그인하고 열람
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
          `'${targetLabel}' 신고가 비공개 접수되었습니다. 운영팀이 노쇼/사기 여부를 검토합니다.`
        )
      }
      className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-rose-500 transition-colors cursor-pointer"
    >
      <ShieldAlert className="w-3.5 h-3.5" />
      신고/차단
    </button>
  );
}
