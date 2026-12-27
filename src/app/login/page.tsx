"use client";

import { mascotImage } from "@/lib/mascots";
import React, { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Lock, Mail } from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { getBrowserSupabaseClient } from "@/lib/supabase/client";
import { emailSignupResult } from "@/lib/email-signup";
import { resolveSignInDestination, sanitizeRedirectPath, signInDestination } from "@/lib/security";

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeRedirectPath(searchParams.get("next"));
  const authErrorParam = searchParams.get("auth_error");
  const { backendMode, loginWithProvider, showToast } = useCosMeet();

  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    authErrorParam
      ? "인증 처리 중 문제가 발생했습니다. 다시 로그인해 주세요."
      : null
  );
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setNoticeMsg(null);

    if (backendMode === "demo") {
      loginWithProvider("google");
      router.push(nextPath);
      return;
    }

    const supabase = getBrowserSupabaseClient();
    if (!supabase) {
      setErrorMsg("인증 서버 설정을 확인할 수 없습니다.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: `${window.location.origin}/auth/confirm?next=/auth/reset-password`,
          }
        );
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        setNoticeMsg(
          `${email.trim()} 주소로 비밀번호 재설정 링크를 보냈습니다. 메일함에서 링크를 클릭해 새 비밀번호를 설정해 주세요.`
        );
        return;
      }

      if (mode === "signin") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorMsg(
            error.message.includes("Invalid login credentials")
              ? "이메일 또는 비밀번호가 올바르지 않습니다."
              : error.message.includes("Email not confirmed")
              ? "이메일 인증이 완료되지 않았습니다. 받은편지함의 인증 링크를 먼저 눌러 주세요."
              : error.message
          );
          return;
        }
        const destination = await resolveSignInDestination(supabase, data.user.id, nextPath);
        showToast("코스라운지에 로그인했습니다.");
        router.replace(destination);
        router.refresh();
      } else {
        if (password.length < 8) {
          setErrorMsg("비밀번호는 8자 이상으로 입력해 주세요.");
          return;
        }
        const response = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
          },
        });
        switch (emailSignupResult(response)) {
          case "duplicate":
            setMode("signin");
            setPassword("");
            setErrorMsg("이미 가입된 이메일입니다. 기존 가입 방식으로 로그인해 주세요.");
            return;
          case "signed-in":
            showToast("회원가입이 완료되었습니다! 프로필을 설정해 주세요.");
            router.replace(signInDestination(nextPath, false));
            router.refresh();
            return;
          case "confirmation-sent":
            setNoticeMsg(
              `${email.trim()} 주소로 인증 메일을 보냈습니다. 메일함의 링크를 클릭하면 자동으로 프로필 설정으로 이동합니다.`
            );
            return;
          case "error":
          case "unconfirmed":
            setErrorMsg(response.error?.message || "가입 요청을 확인할 수 없습니다. 잠시 후 다시 시도해 주세요.");
            return;
        }
      }
    } catch {
      setErrorMsg("인증 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto sm:py-6">
      <div className="cm-panel p-5 sm:p-8 space-y-5">
        <Image className="login-art" src={mascotImage("together")} width={1216} height={832} alt="" />
        <div className="space-y-1.5 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--wash)] text-[var(--accent)] text-xs font-bold">
            <Lock className="w-3.5 h-3.5" />
            {backendMode === "supabase" ? "코스라운지 회원 인증" : "로컬 프리뷰 모드"}
          </div>
          <h1 className="text-2xl font-bold text-[var(--ink)] tracking-tight pt-1">
            {mode === "signin"
              ? "코스라운지 로그인"
              : mode === "signup"
              ? "코스라운지 회원가입"
              : "비밀번호 재설정"}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--sub)]">
            {nextPath !== "/"
              ? "요청하신 페이지를 이용하려면 로그인이 필요합니다."
              : "팀코 구인, 작업자 예약, 1:1 실시간 채팅을 이용하려면 로그인해 주세요."}
          </p>
        </div>

        {/* Signin / Signup Switch */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--quiet)]">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setErrorMsg(null);
              setNoticeMsg(null);
            }}
            className={`py-2 rounded-lg text-sm font-semibold transition-colors ${
              mode === "signin"
                ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm"
                : "text-[var(--sub)] hover:text-[var(--ink)]"
            }`}
          >
            로그인
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setErrorMsg(null);
              setNoticeMsg(null);
            }}
            className={`py-2 rounded-lg text-sm font-semibold transition-colors ${
              mode === "signup"
                ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm"
                : "text-[var(--sub)] hover:text-[var(--ink)]"
            }`}
          >
            이메일 가입
          </button>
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

        {noticeMsg && (
          <div
            role="status"
            className="rounded-xl border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-3 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200 flex items-start gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{noticeMsg}</span>
          </div>
        )}

        {/* Email Form */}
        <form onSubmit={handleEmailSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-semibold text-[var(--ink)] mb-1"
            >
              이메일
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                readOnly={submitting}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrorMsg(null);
                  setNoticeMsg(null);
                }}
                placeholder="you@example.com"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
              />
            </div>
          </div>

          {mode !== "reset" && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-[var(--ink)]"
                >
                  비밀번호{" "}
                  {mode === "signup" && (
                    <span className="text-[var(--muted)] font-normal">
                      (8자 이상)
                    </span>
                  )}
                </label>
                {mode === "signin" && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("reset");
                      setErrorMsg(null);
                      setNoticeMsg(null);
                    }}
                    className="text-[11px] font-semibold text-[var(--sub)] hover:text-[var(--accent)] underline"
                  >
                    비밀번호를 잊으셨나요?
                  </button>
                )}
              </div>
              <input
                id="login-password"
                type="password"
                autoComplete={
                  mode === "signin" ? "current-password" : "new-password"
                }
                required
                minLength={mode === "signup" ? 8 : 6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 text-white text-sm font-bold transition-colors"
          >
            {submitting
              ? "처리 중..."
              : mode === "signin"
              ? "이메일로 로그인"
              : mode === "signup"
              ? "이메일로 회원가입"
              : "재설정 링크 이메일 받기"}
          </button>

          {mode === "reset" && (
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setErrorMsg(null);
                setNoticeMsg(null);
              }}
              className="w-full py-1.5 text-xs font-semibold text-[var(--sub)] hover:text-[var(--ink)]"
            >
              ← 로그인 화면으로 돌아가기
            </button>
          )}
        </form>

        {/* Divider */}
        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[var(--line)]" />
          <span className="shrink-0 px-3 text-xs text-[var(--muted)]">
            또는 소셜 계정으로 간편 시작
          </span>
          <div className="flex-grow border-t border-[var(--line)]" />
        </div>

        {/* OAuth Buttons */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => loginWithProvider("x", nextPath)}
            className="w-full py-2.5 px-4 rounded-xl bg-[#141418] hover:opacity-90 dark:bg-white dark:text-[#141418] text-white font-semibold text-sm flex items-center justify-center gap-2"
          >
            <span>𝕏</span>
            <span>X (트위터) 계정으로 계속하기</span>
          </button>
          <button
            type="button"
            onClick={() => loginWithProvider("kakao", nextPath)}
            className="w-full py-2.5 px-4 rounded-xl bg-[#FEE500] hover:bg-[#f2da00] text-[#191919] font-semibold text-sm flex items-center justify-center gap-2"
          >
            <span>카카오 계정으로 계속하기</span>
          </button>
          <button
            type="button"
            onClick={() => loginWithProvider("google", nextPath)}
            className="w-full py-2.5 px-4 rounded-xl border border-[var(--line-strong)] hover:bg-[var(--quiet)] font-semibold text-sm flex items-center justify-center gap-2"
          >
            <span>Google 계정으로 계속하기</span>
          </button>
        </div>

        <p className="text-[11px] leading-relaxed text-[var(--muted)] text-center">
          계속 진행하면{" "}
          <Link href="/terms" className="underline hover:text-[var(--ink)]">
            이용약관
          </Link>{" "}
          및{" "}
          <Link href="/privacy" className="underline hover:text-[var(--ink)]">
            개인정보처리방침
          </Link>
          에 동의하게 됩니다.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-sm text-[var(--sub)]">
          로그인 화면을 불러오는 중...
        </div>
      }
    >
      <LoginInner />
    </Suspense>
  );
}
