"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[CosLounge RouteError]", error);
  }, [error]);

  return (
    <div className="max-w-xl mx-auto py-16 px-4">
      <div className="cm-panel p-8 text-center space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-[var(--wash)] text-[var(--accent)] mx-auto flex items-center justify-center">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-bold text-[var(--ink)]">
            일시적인 오류가 발생했어요
          </h1>
          <p className="text-sm text-[var(--sub)] leading-relaxed">
            화면을 불러오는 중 예상치 못한 문제가 발생했습니다. 잠시 후 다시 시도하거나
            홈으로 이동해 주세요.
          </p>
          {error.digest && (
            <p className="text-xs text-[var(--muted)] pt-1">
              오류 코드: <code>{error.digest}</code>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold"
          >
            <RotateCcw className="w-4 h-4" />
            다시 시도
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-sm font-semibold text-[var(--ink)]"
          >
            <Home className="w-4 h-4" />
            홈으로 이동
          </Link>
        </div>
      </div>
    </div>
  );
}
