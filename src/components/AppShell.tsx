"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase,
  CalendarDays,
  ExternalLink,
  LogOut,
  MessageCircle,
  MessageSquare,
  Moon,
  Send,
  Sun,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { UserAvatar } from "@/components/UserBadges";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    isLoggedIn,
    currentUser,
    loginWithProvider,
    logout,
    isLoginModalOpen,
    setLoginModalOpen,
    darkMode,
    toggleDarkMode,
    chatRooms,
    applicationTarget,
    closeApplicationModal,
    submitApplication,
    toast,
  } = useCosMeet();

  const [scheduleInput, setScheduleInput] = useState("12월 서코 토요일(12/26) 오전");
  const [roleOrOptionInput, setRoleOrOptionInput] = useState("");
  const [noteInput, setNoteInput] = useState("");

  const handleApplicationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applicationTarget) return;
    const chosenOption =
      roleOrOptionInput.trim() ||
      applicationTarget.presetRoleOrOption ||
      "기본 지원/문의";
    const summary = `[간편 지원·의뢰서]\n• 대상: ${applicationTarget.contextTitle}\n• 지원 캐릭터/옵션: ${chosenOption}\n• 희망 일정: ${scheduleInput}\n• 메모: ${
      noteInput.trim() || "안녕하세요! 조건 확인 후 조율 희망합니다."
    }`;
    const roomId = submitApplication(summary);
    setRoleOrOptionInput("");
    setNoteInput("");
    if (roomId) {
      router.push(`/chat?room=${roomId}`);
    }
  };

  const primaryNav = [
    {
      href: "/",
      label: "홈",
      icon: <CalendarDays className="w-5 h-5" />,
      active: pathname === "/",
    },
    {
      href: "/team",
      label: "팀코",
      icon: <Users className="w-5 h-5" />,
      active: pathname.startsWith("/team"),
    },
    {
      href: "/pro/makeup",
      label: "작업자",
      icon: <Briefcase className="w-5 h-5" />,
      active: pathname.startsWith("/pro"),
    },
    {
      href: "/events",
      label: "행사 일정",
      icon: <CalendarDays className="w-5 h-5" />,
      active: pathname.startsWith("/events"),
    },
    {
      href: "/promo",
      label: "코스친소",
      icon: <UserCheck className="w-5 h-5" />,
      active: pathname.startsWith("/promo"),
    },
    {
      href: "/community",
      label: "커뮤니티",
      icon: <MessageSquare className="w-5 h-5" />,
      active: pathname.startsWith("/community"),
    },
  ];

  const mobileNav = [
    primaryNav[0],
    primaryNav[1],
    primaryNav[2],
    primaryNav[4],
    primaryNav[5],
  ];

  return (
    <div className="min-h-screen flex flex-col cm-app">
      {/* Global Sticky Header */}
      <header className="sticky top-0 z-40 bg-[var(--surface)]/95 backdrop-blur-md border-b border-[var(--line)]">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-9">
            <Link href="/" className="cm-brand shrink-0" aria-label="코스밋 홈">
              <span className="w-7 h-7 rounded-lg bg-[var(--accent)] text-white inline-flex items-center justify-center">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M12 2.5L14.6 9.4L21.5 12L14.6 14.6L12 21.5L9.4 14.6L2.5 12L9.4 9.4L12 2.5Z"
                    fill="currentColor"
                  />
                </svg>
              </span>
              <span>CosMeet</span>
            </Link>

            <nav className="cm-nav hidden lg:flex items-center gap-6">
              {primaryNav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={item.active ? "page" : undefined}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/partner"
              className={`hidden md:inline-flex items-center px-3 py-1.5 rounded-lg text-[13px] font-semibold border transition-colors ${
                pathname.startsWith("/partner")
                  ? "border-[var(--accent)] bg-[var(--wash)] text-[var(--accent)]"
                  : "border-[var(--line)] text-[var(--sub)] hover:text-[var(--ink)] hover:border-[var(--line-strong)]"
              }`}
            >
              작업자 등록
            </Link>

            <Link
              href="/chat"
              aria-label={`채팅 ${chatRooms.length}개`}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-semibold border transition-colors ${
                pathname.startsWith("/chat")
                  ? "bg-[var(--ink)] text-[var(--surface)] border-[var(--ink)]"
                  : "bg-[var(--surface)] border-[var(--line)] text-[var(--ink)] hover:bg-[var(--quiet)]"
              }`}
            >
              <MessageCircle className="w-4 h-4" />
              <span className="hidden sm:inline">채팅</span>
              <span className="tnum inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--accent)] text-white text-[11px] font-bold">
                {chatRooms.length}
              </span>
            </Link>

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="테마 전환"
              className="p-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--sub)] hover:text-[var(--ink)] hover:bg-[var(--quiet)] transition-colors"
            >
              {darkMode ? (
                <Sun className="w-4 h-4 text-[var(--ink)]" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {isLoggedIn && currentUser ? (
              <div className="flex items-center gap-1">
                <Link
                  href={`/@${currentUser.handle}`}
                  aria-label={`${currentUser.nickname} 프로필`}
                  className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-[var(--quiet)] hover:bg-[var(--line)]/60 text-[13px] font-semibold text-[var(--ink)] transition-colors"
                >
                  <UserAvatar
                    nickname={currentUser.nickname}
                    avatarUrl={currentUser.avatarUrl}
                    size="sm"
                  />
                  <span className="hidden sm:inline">{currentUser.nickname}</span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  title="비회원 열람 모드로 전환"
                  className="p-2 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--quiet)] transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setLoginModalOpen(true)}
                className="px-4 py-1.5 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:opacity-90 text-[13px] font-semibold transition-opacity"
              >
                로그인
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1160px] w-full mx-auto px-4 sm:px-6 pt-7 pb-24 lg:pb-16">
        {children}
      </main>

      {/* Editorial Global Footer (Desktop) */}
      <footer className="hidden lg:block border-t border-[var(--line)] bg-[var(--surface)] text-[var(--sub)]">
        <div className="max-w-[1160px] mx-auto px-6 py-10 grid grid-cols-12 gap-8 text-sm">
          <div className="col-span-5 space-y-2.5">
            <div className="font-bold text-base text-[var(--ink)]">
              코스밋 (CosMeet)
            </div>
            <p className="text-[13px] leading-relaxed text-[var(--sub)] max-w-sm">
              국내 코스프레 팀코 구인, 메쿠사·사진사·가발 세팅·의상/소품 수주 예약, 공식 행사 일정과 코스친소를 한곳에서 연결하는 크리에이터 플랫폼입니다.
            </p>
            <p className="text-xs text-[var(--muted)] pt-1">
              무단 크롤링 없이 공식 행사 정보와 작성자 본인의 직접 등록·동의로만 운영됩니다.
            </p>
          </div>

          <div className="col-span-2 space-y-2">
            <div className="font-semibold text-[13px] text-[var(--ink)]">
              서비스
            </div>
            <ul className="space-y-1.5 text-[13px]">
              <li><Link href="/events" className="hover:text-[var(--ink)]">공식 행사 일정</Link></li>
              <li><Link href="/team" className="hover:text-[var(--ink)]">팀코 구인 보드</Link></li>
              <li><Link href="/promo" className="hover:text-[var(--ink)]">코스친소 · 계정 홍보</Link></li>
              <li><Link href="/community" className="hover:text-[var(--ink)]">커뮤니티</Link></li>
            </ul>
          </div>

          <div className="col-span-2 space-y-2">
            <div className="font-semibold text-[13px] text-[var(--ink)]">
              전문 직군
            </div>
            <ul className="space-y-1.5 text-[13px]">
              <li><Link href="/pro/makeup" className="hover:text-[var(--ink)]">메쿠사</Link></li>
              <li><Link href="/pro/photo" className="hover:text-[var(--ink)]">사진사</Link></li>
              <li><Link href="/pro/wig" className="hover:text-[var(--ink)]">가발 세팅</Link></li>
              <li><Link href="/pro/craft" className="hover:text-[var(--ink)]">의상 · 소품 수주</Link></li>
            </ul>
          </div>

          <div className="col-span-3 space-y-2">
            <div className="font-semibold text-[13px] text-[var(--ink)]">
              작업자 · 안내
            </div>
            <ul className="space-y-1.5 text-[13px]">
              <li><Link href="/partner" className="hover:text-[var(--ink)]">작업자 프로필 등록</Link></li>
              <li><Link href="/chat" className="hover:text-[var(--ink)]">1:1 매칭 채팅</Link></li>
            </ul>
            <p className="text-xs text-[var(--muted)] pt-3">
              © 2026 CosMeet. All rights reserved.
            </p>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed cm-bottom bottom-0 inset-x-0 z-40 bg-[var(--surface)]/95 backdrop-blur-md border-t border-[var(--line)] px-2 py-2">
        <div className="grid grid-cols-5 gap-1">
          {mobileNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1 rounded-lg text-[11px] font-semibold ${
                item.active ? "text-[var(--accent)]" : "text-[var(--sub)]"
              }`}
            >
              {item.icon}
              <span className="mt-1">{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 left-4 lg:left-auto lg:max-w-md z-50 rounded-xl bg-[var(--ink)] text-[var(--surface)] px-5 py-3.5 text-sm font-medium shadow-xl">
          {toast}
        </div>
      )}

      {/* Social Login Modal */}
      {isLoginModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-7 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-[var(--ink)]">
                코스밋 로그인
              </h3>
              <button
                onClick={() => setLoginModalOpen(false)}
                className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-[var(--sub)] mt-2 leading-relaxed">
              X(트위터) 계정으로 로그인하면 프로필에 실계정 연동 배지가 자동 표시됩니다.
            </p>

            <div className="mt-6 space-y-2.5">
              <button
                onClick={() => loginWithProvider("x")}
                className="w-full py-3 px-4 rounded-xl bg-[#141418] hover:opacity-90 dark:bg-white dark:text-[#141418] text-white font-semibold text-sm flex items-center justify-center gap-2"
              >
                <span>𝕏</span>
                <span>X (트위터) 계정으로 계속하기</span>
              </button>
              <button
                onClick={() => loginWithProvider("kakao")}
                className="w-full py-3 px-4 rounded-xl bg-[#FEE500] hover:bg-[#f2da00] text-[#191919] font-semibold text-sm flex items-center justify-center gap-2"
              >
                <span>카카오 계정으로 계속하기</span>
              </button>
              <button
                onClick={() => loginWithProvider("google")}
                className="w-full py-3 px-4 rounded-xl border border-[var(--line-strong)] hover:bg-[var(--quiet)] font-semibold text-sm flex items-center justify-center gap-2"
              >
                <span>Google 계정으로 계속하기</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Application / Inquiry Modal */}
      {applicationTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-7 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold text-[var(--ink)]">
                  @{applicationTarget.partnerHandle}님에게 문의하기
                </h3>
                <p className="text-sm text-[var(--sub)] mt-1">
                  {applicationTarget.contextTitle}
                </p>
              </div>
              <button
                onClick={closeApplicationModal}
                className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleApplicationSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[var(--ink)] mb-1.5">
                  지원 캐릭터 또는 희망 작업 옵션
                </label>
                <input
                  type="text"
                  value={
                    roleOrOptionInput ||
                    applicationTarget.presetRoleOrOption ||
                    ""
                  }
                  onChange={(e) => setRoleOrOptionInput(e.target.value)}
                  placeholder="예: 느비예트 코스어 지원 / 여캐 기본 메이크업 예약"
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[var(--ink)] mb-1.5">
                  희망 행사 · 날짜 · 시간대
                </label>
                <input
                  type="text"
                  value={scheduleInput}
                  onChange={(e) => setScheduleInput(e.target.value)}
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[var(--ink)] mb-1.5">
                  요청 메모
                </label>
                <textarea
                  rows={3}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="의상·가발 보유 여부나 요청 사항을 적어주세요. 비용 정산은 당사자 간 직접 입금으로 진행됩니다."
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                />
              </div>

              {applicationTarget.openChatUrl && (
                <div className="rounded-xl bg-[var(--quiet)] px-4 py-3 flex items-center justify-between gap-2 text-sm">
                  <span className="text-[var(--sub)]">
                    작성자의 외부 카카오 오픈채팅도 이용할 수 있습니다.
                  </span>
                  <a
                    href={applicationTarget.openChatUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] shrink-0"
                  >
                    열기 <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={closeApplicationModal}
                  className="px-4 py-2.5 rounded-xl border border-[var(--line-strong)] text-sm font-semibold"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold"
                >
                  <Send className="w-4 h-4" />
                  1:1 채팅으로 보내기
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
