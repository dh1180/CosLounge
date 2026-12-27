"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, KeyRound } from "lucide-react";
import { getBrowserSupabaseClient } from "@/lib/supabase/client";
import { useCosMeet } from "@/context/CosMeetContext";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { showToast } = useCosMeet();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password.length < 8) {
      setErrorMsg("새 비밀번호는 8자 이상으로 입력해 주세요.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("비밀번호 확인이 일치하지 않습니다.");
      return;
    }

    const supabase = getBrowserSupabaseClient();
    if (!supabase) {
      setErrorMsg("인증 서버 설정을 확인할 수 없습니다.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMsg(
          error.message.includes("session")
            ? "재설정 링크가 만료되었거나 유효하지 않습니다. 로그인 화면에서 다시 요청해 주세요."
            : error.message
        );
        return;
      }
      setDone(true);
      showToast("비밀번호가 성공적으로 변경되었습니다.");
      setTimeout(() => {
        router.push("/");
        router.refresh();
      }, 1200);
    } catch {
      setErrorMsg("인증 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-12">
      <div className="cm-panel p-6 sm:p-8 space-y-5">
        <div className="space-y-1.5 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--wash)] text-[var(--accent)] text-xs font-bold">
            <KeyRound className="w-3.5 h-3.5" />
            비밀번호 재설정
          </div>
          <h1 className="text-2xl font-bold text-[var(--ink)] pt-1">
            새 비밀번호 설정
          </h1>
          <p className="text-xs sm:text-sm text-[var(--sub)]">
            앞으로 코스라운지 로그인에 사용할 새 비밀번호를 입력해 주세요.
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--accent)]/30 bg-[var(--wash)] px-4 py-3 text-xs sm:text-sm text-[var(--accent)] flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {done ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-4 text-sm text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>비밀번호 변경이 완료되었습니다! 홈으로 이동합니다...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="new-password"
                className="block text-xs font-semibold text-[var(--ink)] mb-1"
              >
                새 비밀번호 (8자 이상)
              </label>
              <input
                id="new-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="block text-xs font-semibold text-[var(--ink)] mb-1"
              >
                새 비밀번호 확인
              </label>
              <input
                id="confirm-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 text-white text-sm font-bold"
            >
              {submitting ? "변경 중..." : "새 비밀번호 저장"}
            </button>
          </form>
        )}

        <div className="text-center pt-1">
          <Link
            href="/login"
            className="text-xs font-semibold text-[var(--sub)] hover:text-[var(--ink)] underline"
          >
            로그인 화면으로 돌아가기
          </Link>
        </div>
      </div>
    </div>
  );
}
