"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Globe,
  Link2,
  Lock,
  Moon,
  RotateCcw,
  ShieldAlert,
  Sun,
  Trash2,
  UserX,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { buildXProfileUrl } from "@/lib/security";

function SettingsInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    backendMode,
    isLoggedIn,
    isHydrating,
    unavailable,
    currentUser,
    setLoginModalOpen,
    linkXIdentity,
    retrySnapshot,
    darkMode,
    toggleDarkMode,
    updateUserVisibility,
    blockedHandles,
    unblockUser,
    saved,
    resetDemoSession,
    logout,
    showToast,
  } = useCosMeet();

  const [linkingX, setLinkingX] = useState(false);
  const syncFailed = searchParams.get("x_linked") === "0";

  useEffect(() => {
    if (searchParams.get("x_linked") === "1" && currentUser?.xVerified) {
      showToast("X 계정 인증이 완료되었습니다.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, currentUser?.xVerified]);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  const handleExportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      service: "CosLounge",
      profile: currentUser
        ? {
            handle: currentUser.handle,
            nickname: currentUser.nickname,
            region: currentUser.region,
            roles: currentUser.roles,
            mainGenres: currentUser.mainGenres,
            visibility: currentUser.visibility,
            bio: currentUser.bio,
          }
        : null,
      savedItems: saved,
      blockedHandles,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `coslounge-backup-${currentUser?.handle || "guest"}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("내 계정 설정과 보관함 데이터를 JSON으로 내보냈습니다.");
  };

  const handleDeleteAccount = async () => {
    if (confirmText.trim() !== "탈퇴합니다") {
      showToast("확인 문구 '탈퇴합니다'를 정확히 입력해 주세요.");
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch("/api/account/delete", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || data.ok !== true || data.mode !== backendMode) {
        showToast(data.error || "회원 탈퇴 처리에 실패했습니다.");
        return;
      }
      if (backendMode === "demo") {
        resetDemoSession();
      }
      logout();
      setConfirmDeleteOpen(false);
      setConfirmText("");
      showToast(data.message || "회원 탈퇴가 완료되었습니다.");
      router.push("/");
    } catch {
      showToast("네트워크 오류로 회원 탈퇴를 처리하지 못했습니다.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="account-settings max-w-2xl mx-auto py-8 space-y-6">
      <header className="border-b border-[var(--line)] pb-5 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--ink)] tracking-tight">
            계정 · 프라이버시 설정
          </h1>
          <p className="text-sm text-[var(--sub)] mt-1">
            공개 범위, 차단 목록, 데이터 백업 및 계정 관리를 한곳에서 설정합니다.
          </p>
        </div>
        {backendMode === "demo" && <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-[var(--quiet)] text-[var(--sub)] shrink-0">체험 모드</span>}
      </header>

      {/* 1. Profile Visibility */}
      <section className="cm-panel p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[var(--ink)]">
              프로필 공개 범위
            </h2>
            <p className="text-xs text-[var(--sub)] mt-0.5">
              회원만 공개하면 검색엔진에 색인 제외를 요청해요. 외부 서비스의 기존 미리보기는 갱신될 때까지 남을 수 있어요.
            </p>
          </div>
          {!isLoggedIn && !isHydrating && (
            <button
              type="button"
              onClick={() => setLoginModalOpen(true)}
              className="px-3.5 py-2 rounded-lg bg-[var(--ink)] text-[var(--surface)] text-xs font-semibold shrink-0"
            >
              로그인
            </button>
          )}
        </div>

        {isHydrating ? (
          <p role="status" className="text-sm text-[var(--sub)]">공개 범위를 확인하고 있어요.</p>
        ) : unavailable.includes("users") || unavailable.includes("snapshot") || (isLoggedIn && !currentUser) ? (
          <button type="button" onClick={retrySnapshot} className="text-sm text-[var(--accent)]">
            공개 범위를 불러오지 못했어요. 다시 시도
          </button>
        ) : isLoggedIn && currentUser && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              aria-pressed={currentUser.visibility === "public"}
              onClick={() => updateUserVisibility(currentUser.handle, "public")}
              className={`p-4 rounded-xl border text-left transition-colors ${
                currentUser.visibility === "public"
                  ? "border-[var(--accent)] bg-[var(--wash)]"
                  : "border-[var(--line)] bg-[var(--surface)] hover:border-[var(--ink)]"
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-sm text-[var(--ink)]">
                <Globe className="w-4 h-4 text-[var(--accent)]" />
                전체 공개
              </div>
              <p className="text-xs text-[var(--sub)] mt-1">
                비회원도 코스친소와 프로필을 볼 수 있어요. 검색과 링크 미리보기도 허용해요.
              </p>
            </button>

            <button
              type="button"
              aria-pressed={currentUser.visibility === "members_only"}
              onClick={() =>
                updateUserVisibility(currentUser.handle, "members_only")
              }
              className={`p-4 rounded-xl border text-left transition-colors ${
                currentUser.visibility === "members_only"
                  ? "border-[var(--accent)] bg-[var(--wash)]"
                  : "border-[var(--line)] bg-[var(--surface)] hover:border-[var(--ink)]"
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-sm text-[var(--ink)]">
                <Lock className="w-4 h-4 text-[var(--accent)]" />
                로그인 회원만 공개
              </div>
              <p className="text-xs text-[var(--sub)] mt-1">
                로그인한 회원에게만 코스친소와 프로필이 보여요.
              </p>
            </button>
          </div>
        )}
      </section>

      {/* 1.5 X Account Verification Linking */}
      {isLoggedIn && currentUser && (
        <section className="cm-panel p-6 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[var(--ink)] flex items-center gap-2">
                <span>𝕏</span>
                <span>X (트위터) 실계정 인증</span>
                {currentUser.xVerified && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    인증 완료
                  </span>
                )}
              </h2>
              <p className="text-xs text-[var(--sub)]">
                {currentUser.xVerified
                  ? "X 계정 연동을 확인했습니다. 코스라운지 프로필과 게시글에 연동 배지가 표시됩니다."
                  : "본인 X 계정을 연동하면 코스라운지에 연동 배지와 프로필 링크가 표시됩니다."}
              </p>
            </div>

            {currentUser.xVerified ? (
              buildXProfileUrl(currentUser.xHandle) ? (
                <a
                  href={buildXProfileUrl(currentUser.xHandle)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--line-strong)] text-xs font-semibold text-[var(--ink)] hover:bg-[var(--quiet)] shrink-0"
                >
                  {currentUser.xHandle}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : null
            ) : (
              <button
                type="button"
                disabled={linkingX}
                onClick={async () => {
                  setLinkingX(true);
                  try {
                    await linkXIdentity("/settings");
                  } finally {
                    setLinkingX(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#141418] hover:opacity-90 dark:bg-white dark:text-[#141418] text-white text-xs font-semibold shrink-0 disabled:opacity-60"
              >
                <Link2 className="w-3.5 h-3.5" />
                {linkingX ? "연결 중..." : "X 계정 연동 · 인증하기"}
              </button>
            )}
          </div>
          {syncFailed && (
            <div role="alert" className="text-sm text-[var(--sub)]">
              X 계정 인증 정보를 저장하지 못했습니다.{" "}
              <button type="button" disabled={linkingX} className="font-semibold underline"
                onClick={async () => {
                  setLinkingX(true);
                  try {
                    const response = await fetch("/api/auth/sync-x", { method: "POST" });
                    if (!response.ok || !(await response.json()).verified) {
                      showToast("연동된 계정 정보를 확인할 수 없어요. X 계정 연동을 다시 진행해 주세요.");
                      return;
                    }
                    retrySnapshot();
                    router.replace("/settings?x_linked=1");
                  } catch {
                    showToast("인증 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.");
                  } finally {
                    setLinkingX(false);
                  }
                }}
              >
                연동 정보 다시 저장
              </button>
            </div>
          )}
        </section>
      )}

      {/* 2. Theme & Data Backup */}
      <section className="cm-panel p-6 space-y-4">
        <h2 className="text-base font-bold text-[var(--ink)]">화면 및 데이터</h2>

        <div className="flex items-center justify-between py-2 border-b border-[var(--line)]">
          <div>
            <div className="text-sm font-semibold text-[var(--ink)]">
              화면 테마
            </div>
            <div className="text-xs text-[var(--sub)]">
              현재 {darkMode ? "다크 모드" : "라이트 모드"} 적용 중
            </div>
          </div>
          <button
            type="button"
            onClick={toggleDarkMode}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--line-strong)] text-xs font-semibold text-[var(--ink)] hover:bg-[var(--quiet)]"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {darkMode ? "라이트 모드로" : "다크 모드로"}
          </button>
        </div>

        <div className="flex items-center justify-between py-2 border-b border-[var(--line)]">
          <div>
            <div className="text-sm font-semibold text-[var(--ink)]">
              내 데이터 백업 (JSON)
            </div>
            <div className="text-xs text-[var(--sub)]">
              프로필 정보, 보관함({saved.length}건), 차단 목록을 파일로 저장합니다.
            </div>
          </div>
          <button
            type="button"
            onClick={handleExportData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--line-strong)] text-xs font-semibold text-[var(--ink)] hover:bg-[var(--quiet)]"
          >
            <Download className="w-3.5 h-3.5" />
            내보내기
          </button>
        </div>

        {backendMode === "demo" && (
          <div className="flex items-center justify-between py-2">
            <div>
              <div className="text-sm font-semibold text-[var(--ink)]">
                로컬 프리뷰 데이터 초기화
              </div>
              <div className="text-xs text-[var(--sub)]">
                브라우저에 저장된 테스트 글·채팅·보관함을 초기 상태로 되돌립니다.
              </div>
            </div>
            <button
              type="button"
              onClick={resetDemoSession}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--line-strong)] text-xs font-semibold text-[var(--ink)] hover:bg-[var(--quiet)]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              초기화
            </button>
          </div>
        )}
      </section>

      {/* 3. Blocked Users */}
      <section className="cm-panel p-6 space-y-3">
        <div className="flex items-center gap-2">
          <UserX className="w-4 h-4 text-[var(--accent)]" />
          <h2 className="text-base font-bold text-[var(--ink)]">
            차단한 사용자 ({blockedHandles.length})
          </h2>
        </div>

        {blockedHandles.length === 0 ? (
          <p className="text-xs text-[var(--sub)]">
            차단한 사용자가 없습니다. 불쾌한 이용자는 프로필이나 게시물 신고 창에서 차단할 수 있습니다.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {blockedHandles.map((handle) => (
              <li
                key={handle}
                className="py-2.5 flex items-center justify-between text-sm"
              >
                <span className="font-medium text-[var(--ink)]">@{handle}</span>
                <button
                  type="button"
                  onClick={() => unblockUser(handle)}
                  className="px-3 py-1 rounded-lg border border-[var(--line-strong)] text-xs font-semibold text-[var(--sub)] hover:text-[var(--ink)]"
                >
                  차단 해제
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 4. Legal & Danger Zone */}
      <section className="cm-panel p-6 space-y-4">
        <div className="flex flex-wrap gap-3 text-xs text-[var(--sub)] pb-3 border-b border-[var(--line)]">
          <Link href="/terms" className="underline hover:text-[var(--ink)]">
            서비스 이용약관
          </Link>
          <span>·</span>
          <Link href="/privacy" className="underline hover:text-[var(--ink)]">
            개인정보처리방침
          </Link>
          <span>·</span>
          <Link href="/guidelines" className="underline hover:text-[var(--ink)]">
            커뮤니티 안전 가이드라인
          </Link>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-bold text-[var(--ink)] flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-[var(--accent)]" />
                회원 탈퇴
              </div>
              <p className="text-xs text-[var(--sub)] mt-0.5">
                업로드한 파일부터 삭제한 뒤 계정을 삭제합니다. 중간에 실패해도 이미 삭제한 파일은 복구할 수 없습니다.
              </p>
            </div>
            {isLoggedIn && !confirmDeleteOpen && (
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--accent)] text-[var(--accent)] text-xs font-semibold hover:bg-[var(--wash)] shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                탈퇴 진행
              </button>
            )}
          </div>

          {confirmDeleteOpen && (
            <div className="rounded-xl bg-[var(--quiet)] border border-[var(--line-strong)] p-4 space-y-3">
              <p className="text-xs text-[var(--ink)] font-medium">
                정말 탈퇴하시려면 아래 입력란에{" "}
                <strong className="text-[var(--accent)]">탈퇴합니다</strong>를 입력해 주세요.
              </p>
              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="탈퇴합니다"
                className="w-full px-3 py-2 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteOpen(false);
                    setConfirmText("");
                  }}
                  className="px-3.5 py-1.5 rounded-lg border border-[var(--line-strong)] text-xs font-semibold"
                >
                  취소
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteAccount}
                  className="px-4 py-1.5 rounded-lg bg-[var(--accent)] text-white text-xs font-semibold disabled:opacity-60"
                >
                  {deleting ? "처리 중..." : "영구 탈퇴 확인"}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-sm text-[var(--sub)]">
          설정을 불러오는 중...
        </div>
      }
    >
      <SettingsInner />
    </Suspense>
  );
}
