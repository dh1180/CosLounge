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

  const navItems = [
    {
      href: "/",
      label: "홈",
      icon: <CalendarDays className="w-5 h-5" />,
      active: pathname === "/",
    },
    {
      href: "/events",
      label: "행사 일정",
      icon: <CalendarDays className="w-5 h-5" />,
      active: pathname.startsWith("/events"),
    },
    {
      href: "/team",
      label: "팀코 구인",
      icon: <Users className="w-5 h-5" />,
      active: pathname.startsWith("/team"),
    },
    {
      href: "/pro/makeup",
      label: "작업자 찾기",
      icon: <Briefcase className="w-5 h-5" />,
      active: pathname.startsWith("/pro"),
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
    {
      href: "/partner",
      label: "작업자 입점",
      icon: <Briefcase className="w-5 h-5" />,
      active: pathname.startsWith("/partner"),
    },
  ];

  const mobileNavItems = navItems.filter(
    (item) => item.href !== "/events" && item.href !== "/partner"
  );

  return (
    <div className="min-h-screen flex flex-col cm-app text-gray-900 dark:text-gray-100">
      {/* Primary navigation */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#181b23]/95 backdrop-blur-md border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-12">
            <Link href="/" className="cm-brand" aria-label="코스밋 홈">
              <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true">
                <path fill="currentColor" d="M19 0C20 13 25 18 39 20C25 22 21 26 19 40C17 26 13 22 0 20C13 18 17 13 19 0Z"/>
                <circle cx="33" cy="6" r="4" fill="currentColor"/>
              </svg>
              CosMeet
            </Link>

            <nav className="cm-nav hidden lg:flex items-center gap-7">
              {navItems.map((item) => (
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

          <div className="cm-tools flex items-center gap-2">
            <Link
              href="/chat"
              aria-label={`채팅 ${chatRooms.length}개`}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold border transition-colors ${
                pathname.startsWith("/chat")
                  ? "bg-gray-900 text-white border-gray-900 dark:bg-indigo-600 dark:border-indigo-600"
                  : "bg-white dark:bg-[#181b23] border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              <MessageCircle className="w-4 h-4" />
              <span className="hidden sm:inline">채팅</span>
              <span className="inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-full bg-indigo-600 text-white text-xs font-bold">
                {chatRooms.length}
              </span>
            </Link>

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="테마 전환"
              className="p-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#181b23] text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer"
            >
              {darkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {isLoggedIn && currentUser ? (
              <div className="flex items-center gap-1">
                <Link
                  href={`/@${currentUser.handle}`}
                  aria-label={`${currentUser.nickname} 프로필`}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#181b23] hover:bg-gray-50 dark:hover:bg-gray-800 text-sm font-semibold transition-colors"
                >
                  <span className="w-7 h-7 rounded-full bg-indigo-600 dark:bg-gray-100 text-white dark:text-gray-900 flex items-center justify-center text-xs font-bold">
                    {currentUser.nickname.slice(0, 1)}
                  </span>
                  <span className="hidden sm:inline">{currentUser.nickname}</span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  title="비회원 열람 모드로 전환"
                  className="p-2 rounded-lg text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setLoginModalOpen(true)}
                className="px-4 py-2 rounded-lg bg-gray-900 hover:bg-gray-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-sm font-semibold cursor-pointer"
              >
                로그인
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1180px] w-full mx-auto px-4 sm:px-6 pt-7 pb-24 lg:pb-16">
        {children}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="lg:hidden fixed cm-bottom bottom-0 inset-x-0 z-40 bg-white dark:bg-[#181b23] border-t border-gray-200 dark:border-gray-800 px-2 py-2">
        <div className="grid grid-cols-5 gap-1">
          {mobileNavItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1 rounded-lg text-xs font-semibold ${
                item.active
                  ? "text-indigo-600 dark:text-indigo-400"
                  : "text-gray-500 dark:text-gray-400"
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
        <div className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto md:max-w-md z-50 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-5 py-3.5 text-sm font-medium shadow-xl">
          {toast}
        </div>
      )}

      {/* Social Login Modal */}
      {isLoginModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-7 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-950 dark:text-white">
                코스밋 로그인
              </h3>
              <button
                onClick={() => setLoginModalOpen(false)}
                className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 leading-relaxed">
              X(트위터) 계정으로 로그인하면 프로필에 실계정 연동 배지가 자동 표시됩니다.
            </p>

            <div className="mt-6 space-y-3">
              <button
                onClick={() => loginWithProvider("x")}
                className="w-full py-3 px-4 rounded-xl bg-gray-950 hover:bg-gray-800 dark:bg-white dark:text-gray-950 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>𝕏</span>
                <span>X (트위터) 계정으로 계속하기</span>
              </button>
              <button
                onClick={() => loginWithProvider("kakao")}
                className="w-full py-3 px-4 rounded-xl bg-[#FEE500] hover:bg-[#f2da00] text-[#191919] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>카카오 계정으로 계속하기</span>
              </button>
              <button
                onClick={() => loginWithProvider("google")}
                className="w-full py-3 px-4 rounded-xl border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Google 계정으로 계속하기</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Lightweight Application / Inquiry Modal */}
      {applicationTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-7 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold text-gray-950 dark:text-white">
                  @{applicationTarget.partnerHandle}님에게 문의하기
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {applicationTarget.contextTitle}
                </p>
              </div>
              <button
                onClick={closeApplicationModal}
                className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleApplicationSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1.5">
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
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-600"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1.5">
                  희망 행사 · 날짜 · 시간대
                </label>
                <input
                  type="text"
                  value={scheduleInput}
                  onChange={(e) => setScheduleInput(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-600"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1.5">
                  요청 메모
                </label>
                <textarea
                  rows={3}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="의상·가발 보유 여부나 요청 사항을 적어주세요. 비용 정산은 채팅 조율 후 당사자 간 직접 입금으로 진행됩니다."
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-600"
                />
              </div>

              {applicationTarget.openChatUrl && (
                <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between gap-2 text-sm">
                  <span className="text-gray-700 dark:text-gray-300">
                    작성자의 외부 카카오 오픈채팅도 이용할 수 있습니다.
                  </span>
                  <a
                    href={applicationTarget.openChatUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400 shrink-0"
                  >
                    열기 <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={closeApplicationModal}
                  className="px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-sm font-semibold cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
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
