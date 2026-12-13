"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, Flame, Lock, Flag } from "lucide-react";
import { CosUser } from "@/lib/types";
import { useCosMeet } from "@/context/CosMeetContext";

export function MannerTempPill({ temp }: { temp: number }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-[13px] font-semibold text-gray-800 dark:text-gray-200"
      title="매칭 확정 후 받은 키워드 매너 후기로 산정된 매너온도"
    >
      <Flame className="w-3.5 h-3.5 text-orange-500" />
      {temp.toFixed(1)}°C
    </span>
  );
}

export function XVerifiedBadge({ handle }: { handle?: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 px-2 py-0.5 text-xs font-semibold"
      title={handle ? `X(트위터) 실계정 연동됨 (${handle})` : "X 연동 인증됨"}
    >
      <CheckCircle2 className="w-3.5 h-3.5" />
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
      <div className="w-10 h-10 rounded-full bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 flex items-center justify-center text-sm font-bold shrink-0">
        {user.nickname.slice(0, 1)}
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-[15px] text-gray-900 dark:text-gray-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
            {user.nickname}
          </span>
          <span className="text-[13px] text-gray-500 dark:text-gray-400">
            @{user.handle}
          </span>
          {user.xVerified && <XVerifiedBadge handle={user.xHandle} />}
        </div>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          <MannerTempPill temp={user.mannerTemp} />
          {showAge && (
            <span className="text-[13px] text-gray-600 dark:text-gray-400">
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
    <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#181b23] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 flex items-center justify-center shrink-0">
          <Lock className="w-5 h-5" />
        </div>
        <div>
          <p className="font-bold text-[15px] text-gray-900 dark:text-gray-100">
            {label}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            작성자가 비회원 노출 방지를 위해 회원 전용 공개로 설정했습니다.
          </p>
        </div>
      </div>
      <button
        onClick={() => setLoginModalOpen(true)}
        className="px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-sm font-semibold shrink-0 transition-colors cursor-pointer"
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
      className="inline-flex items-center gap-1 text-[13px] text-gray-500 hover:text-rose-600 transition-colors cursor-pointer"
    >
      <Flag className="w-3.5 h-3.5" />
      신고
    </button>
  );
}
