"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarHeart,
  Camera,
  ExternalLink,
  Hammer,
  LogOut,
  MessageCircle,
  MessageSquareHeart,
  Moon,
  Scissors,
  Send,
  Sparkles,
  Sun,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { PRO_CATEGORY_META, ProCategory } from "@/lib/types";

const PRO_TABS: { key: ProCategory; icon: React.ReactNode }[] = [
  { key: "makeup", icon: <Sparkles className="w-3.5 h-3.5" /> },
  { key: "photo", icon: <Camera className="w-3.5 h-3.5" /> },
  { key: "wig", icon: <Scissors className="w-3.5 h-3.5" /> },
  { key: "craft", icon: <Hammer className="w-3.5 h-3.5" /> },
];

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

  // Application form local fields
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
    const summary = `[간편 지원·의뢰서]\n• 대상: ${applicationTarget.contextTitle}\n• 지원 캐릭터/옵션: ${chosenOption}\n• 희망 일정: ${scheduleInput}\n• 한마디/메모: ${
      noteInput.trim() || "안녕하세요! 조건 확인 후 조율 희망합니다 😊"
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
      label: "홈·캘린더",
      icon: <CalendarHeart className="w-5 h-5" />,
      active: pathname === "/",
    },
    {
      href: "/team",
      label: "팀코 구인",
      icon: <Users className="w-5 h-5" />,
      active: pathname.startsWith("/team"),
    },
    {
      href: "/pro/makeup",
      label: "전문 직군",
      icon: <Sparkles className="w-5 h-5" />,
      active: pathname.startsWith("/pro"),
    },
    {
      href: "/promo",
      label: "계정 홍보",
      icon: <UserCheck className="w-5 h-5" />,
      active: pathname.startsWith("/promo"),
    },
    {
      href: "/community",
      label: "커뮤니티",
      icon: <MessageSquareHeart className="w-5 h-5" />,
      active: pathname.startsWith("/community"),
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#faf9fd] dark:bg-[#0d0c14] text-zinc-900 dark:text-zinc-100 transition-colors">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-white/85 dark:bg-[#141220]/85 border-b border-zinc-200/80 dark:border-zinc-800/80">
        <div className="max-w-6xl mx-auto px-4 h-15 flex items-center justify-between gap-3">
          {/* Brand Logo */}
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5 shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-600 via-fuchsia-500 to-rose-400 flex items-center justify-center text-white font-extrabold text-base shadow-sm">
                C
              </div>
              <div className="leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-violet-700 via-fuchsia-600 to-rose-500 dark:from-violet-300 dark:via-fuchsia-300 dark:to-rose-300 bg-clip-text text-transparent">
                    코스밋
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300">
                    CosMeet
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 hidden sm:block">
                  팀코 · 메쿠 · 사진 · 가발 · 수주 · 코스친소
                </p>
              </div>
            </Link>

            {/* Desktop Primary Nav */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors ${
                    item.active
                      ? "bg-violet-100/90 text-violet-700 dark:bg-violet-950/80 dark:text-violet-300"
                      : "text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100/80 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800/60"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Right Actions: Chat, Dark Mode, Profile / Auth Toggle */}
          <div className="flex items-center gap-2">
            <Link
              href="/chat"
              className={`relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                pathname.startsWith("/chat")
                  ? "bg-violet-600 text-white border-violet-600"
                  : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200 hover:border-violet-300"
              }`}
            >
              <MessageCircle className="w-4 h-4" />
              <span className="hidden sm:inline">1:1 채팅</span>
              <span className="inline-flex items-center justify-center w-4.5 h-4.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                {chatRooms.length}
              </span>
            </Link>

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="테마 전환"
              className="p-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:border-violet-300 transition-colors cursor-pointer"
            >
              {darkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {isLoggedIn && currentUser ? (
              <div className="flex items-center gap-1.5">
                <Link
                  href={`/@${currentUser.handle}`}
                  className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-violet-300 transition-colors"
                >
                  <span
                    className={`w-6 h-6 rounded-full bg-gradient-to-br ${currentUser.avatarGradient} flex items-center justify-center text-xs text-white`}
                  >
                    {currentUser.avatarEmoji}
                  </span>
                  <span className="text-xs font-semibold hidden sm:inline">
                    @{currentUser.handle}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  title="비회원 열람 상태 체험하기"
                  className="p-2 rounded-xl text-zinc-400 hover:text-rose-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setLoginModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:opacity-95 text-white text-xs font-bold shadow-sm cursor-pointer"
              >
                소셜 로그인
              </button>
            )}
          </div>
        </div>

        {/* Dedicated 4 Pro Categories Quick Bar (Always separated & one-tap reachable) */}
        <div className="border-t border-zinc-100 dark:border-zinc-800/70 bg-zinc-50/80 dark:bg-[#110f1b]/90">
          <div className="max-w-6xl mx-auto px-4 py-1.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
            <span className="text-[11px] font-bold text-zinc-400 dark:text-zinc-500 shrink-0 mr-1">
              전문 직군 바로가기
            </span>
            {PRO_TABS.map(({ key, icon }) => {
              const meta = PRO_CATEGORY_META[key];
              const isActive = pathname === `/pro/${key}`;
              return (
                <Link
                  key={key}
                  href={`/pro/${key}`}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border shrink-0 transition-all ${
                    isActive
                      ? `bg-gradient-to-r ${meta.accentBg} text-white border-transparent shadow-xs`
                      : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-violet-300"
                  }`}
                >
                  {icon}
                  {meta.shortLabel}
                </Link>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 pt-5 pb-24 md:pb-12">
        {children}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#141220]/95 backdrop-blur-lg border-t border-zinc-200 dark:border-zinc-800 px-2 py-1.5">
        <div className="grid grid-cols-5 gap-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1 rounded-xl text-[11px] font-semibold transition-colors ${
                item.active
                  ? "text-violet-600 dark:text-violet-400 bg-violet-50/80 dark:bg-violet-950/50"
                  : "text-zinc-500 dark:text-zinc-400"
              }`}
            >
              {item.icon}
              <span className="mt-0.5">{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto md:max-w-md z-50 rounded-2xl bg-zinc-900 dark:bg-violet-600 text-white px-4 py-3 text-xs font-semibold shadow-xl flex items-center justify-between gap-3">
          <span>{toast}</span>
        </div>
      )}

      {/* Social Login Modal */}
      {isLoginModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#181526] border border-zinc-200 dark:border-zinc-800 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300">
                코스밋 간편 시작
              </span>
              <button
                onClick={() => setLoginModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <h3 className="text-xl font-extrabold mt-3">
              3초 만에 로그인하고 매칭을 시작하세요
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 leading-relaxed">
              X(트위터) 계정으로 연동하면 프로필에{" "}
              <strong className="text-sky-600 dark:text-sky-400">
                &lsquo;X 실제 계정 인증됨&rsquo;
              </strong>{" "}
              배지가 자동 부여되어 팀코·커미션 신뢰도가 높아집니다.
            </p>

            <div className="mt-5 space-y-2.5">
              <button
                onClick={() => loginWithProvider("x")}
                className="w-full py-3 px-4 rounded-2xl bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>𝕏</span>
                <span>X (트위터) 계정으로 계속하기 (인증 배지 부여)</span>
              </button>
              <button
                onClick={() => loginWithProvider("kakao")}
                className="w-full py-3 px-4 rounded-2xl bg-[#FEE500] hover:bg-[#f5dc00] text-[#191919] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>💬</span>
                <span>카카오 계정으로 계속하기</span>
              </button>
              <button
                onClick={() => loginWithProvider("google")}
                className="w-full py-3 px-4 rounded-2xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>G</span>
                <span>Google 계정으로 계속하기</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Lightweight Application / Inquiry Modal -> Opens 1:1 Chat */}
      {applicationTarget && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#181526] border border-zinc-200 dark:border-zinc-800 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300">
                  간편 지원 · 의뢰 폼 → 1:1 채팅 연결
                </span>
                <h3 className="text-lg font-extrabold mt-2">
                  @{applicationTarget.partnerHandle}님에게 문의 보내기
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {applicationTarget.contextTitle}
                </p>
              </div>
              <button
                onClick={closeApplicationModal}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleApplicationSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  지원 캐릭터 / 희망 작업 옵션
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
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 py-2.5 text-sm focus:outline-none focus:border-violet-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  희망 행사 / 날짜 · 시간대
                </label>
                <input
                  type="text"
                  value={scheduleInput}
                  onChange={(e) => setScheduleInput(e.target.value)}
                  placeholder="예: 12월 서코 토요일 오전 8시 타임"
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 py-2.5 text-sm focus:outline-none focus:border-violet-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  의상·가발 준비 상태 또는 요청 메모
                </label>
                <textarea
                  rows={3}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="키/의상 보유 여부, 원하시는 분위기나 레퍼런스 등을 자유롭게 적어주세요. (비용 정산은 채팅 조율 후 당사자 간 직접 입금으로 진행됩니다)"
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 py-2.5 text-sm focus:outline-none focus:border-violet-500"
                />
              </div>

              {applicationTarget.openChatUrl && (
                <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs text-amber-800 dark:text-amber-200">
                    작성자가 외부 카카오 오픈채팅 링크도 함께 등록해 두었습니다.
                  </span>
                  <a
                    href={applicationTarget.openChatUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-300 underline shrink-0"
                  >
                    오픈채팅 <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeApplicationModal}
                  className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  1:1 채팅으로 지원·문의 보내기
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
