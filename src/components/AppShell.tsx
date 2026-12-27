"use client";

import { mascotImage } from "@/lib/mascots";
import { useDraftSubmit } from "@/context/useDraftSubmit";
import { MESSAGE_LIMIT, remaining } from "@/lib/conversations";
import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  House,
  Menu,
  Bookmark,
  Briefcase,
  CalendarDays,
  ExternalLink,
  LogOut,
  MessageCircle,
  MessageSquare,
  Moon,
  Send,
  Settings,
  Sun,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { UserAvatar } from "@/components/UserBadges";
import { Modal } from "@/components/Modal";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const menu = React.useRef<HTMLDialogElement>(null);
  const closeMenu = () => menu.current?.close();
  React.useEffect(closeMenu, [pathname]);
  const {
    backendMode,
    unavailable,
    retrySnapshot,
    isLoggedIn,
    currentUser,
    loginWithProvider,
    logout,
    isLoginModalOpen,
    setLoginModalOpen,
    darkMode,
    toggleDarkMode,
    chatRooms,
    isBlocked,
    applicationTarget,
    closeApplicationModal,
    submitApplication,
    toast,
    storageFailed,
  } = useCosMeet();

  const visibleChatCount = isLoggedIn ? chatRooms.filter(room => !isBlocked(room.partnerHandle)).length : 0;

  const application = useDraftSubmit();
  const [applicationLeft, setApplicationLeft] = React.useState<number | null>(null);
  const [applicationFailed, setApplicationFailed] = React.useState(false);
  const dismissApplication = () => {
    if (application.busy) return;
    setApplicationLeft(null);
    setApplicationFailed(false);
    closeApplicationModal();
  };
  const applicationSummary = (form: HTMLFormElement) => {
    if (!applicationTarget) return "";
    const data = new FormData(form);
    const chosenOption = String(data.get("option") ?? "").trim();
    const scheduleInput = String(data.get("schedule") ?? "").trim();
    const noteInput = String(data.get("note") ?? "").trim();
    return `[간편 지원·의뢰서]\n• 대상: ${applicationTarget.contextTitle}\n• 지원 캐릭터/옵션: ${chosenOption}\n• 희망 일정: ${scheduleInput}\n• 메모: ${
      noteInput.trim() || "안녕하세요! 조건 확인 후 조율 희망합니다."
    }`;
  };
  const handleApplicationSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const summary = applicationSummary(e.currentTarget);
    if (!summary || remaining(summary, MESSAGE_LIMIT) < 0) return;
    setApplicationFailed(false);
    await application.submit([currentUser?.id, applicationTarget, summary], async (id) => {
      const roomId = await submitApplication(summary, id);
      if (!roomId) {
        setApplicationFailed(true);
        return false;
      }
      setApplicationLeft(null);
      router.push("/chat?room=" + encodeURIComponent(roomId));
      return true;
    });
  };

  const primaryNav = [
    {
      href: "/",
      label: "홈",
      icon: <House className="w-5 h-5" />,
      active: pathname === "/",
    },
    {
      href: "/team",
      label: "팀코 모집",
      icon: <Users className="w-5 h-5" />,
      active: pathname.startsWith("/team"),
    },
    {
      href: "/pro/makeup",
      label: "작업자 찾기",
      icon: <Briefcase className="w-5 h-5" />,
      active: pathname.startsWith("/pro/"),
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


  return (
    <div className="min-h-screen flex flex-col cm-app">
      {/* Global Sticky Header */}
      <header className="site-head">
        <div className="site-row">
          <div className="site-links">
            <Link href="/" className="cm-brand" aria-label="코스라운지 홈">
              <Image
                src={darkMode ? "/brand/coslounge-logo-dark.svg" : "/brand/coslounge-logo.svg"}
                width={204}
                height={38}
                alt="CosLounge"
                loading="eager"
                unoptimized
              />
            </Link>
            <nav className="cm-nav" aria-label="주 메뉴">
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

          <div className="site-tools">
            <Link href="/partner" className="register-link">작업자 등록</Link>
            <button type="button" className="theme-toggle" onClick={toggleDarkMode} aria-label="테마 전환">
              {darkMode ? <Sun size={21} /> : <Moon size={21} />}
            </button>
            <Link href="/saved" aria-label="보관함" title="보관함"
              aria-current={pathname === "/saved" ? "page" : undefined} className="saved-link">
              <Bookmark size={21} fill={pathname === "/saved" ? "currentColor" : "none"} />
            </Link>
            <Link href="/chat" aria-label={`채팅 ${visibleChatCount}개`} className="chat-link">
              <MessageCircle size={22} />
              {visibleChatCount > 0 && <b>{visibleChatCount}</b>}
            </Link>
            {isLoggedIn ? (
              <div className="site-user">
                {currentUser && <Link
                  href={`/@${currentUser.handle}`}
                  aria-label={`${currentUser.nickname} 프로필`}
                  className="site-profile"
                >
                  <UserAvatar
                    nickname={currentUser.nickname}
                    avatarUrl={currentUser.avatarUrl}
                    size="sm"
                  />
                  <span className="site-name">{currentUser.nickname}</span>
                </Link>}
                <Link
                  href="/settings"
                  aria-label="계정 설정"
                  title="계정 · 프라이버시 설정"
                  className="p-2 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--quiet)] transition-colors"
                >
                  <Settings className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  title={
                    backendMode === "supabase"
                      ? "로그아웃"
                      : "비회원 열람 모드로 전환"
                  }
                  aria-label="로그아웃"
                  className="p-2 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--quiet)] transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setLoginModalOpen(true)}
                className="login-link px-4 py-1.5 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:opacity-90 text-[13px] font-semibold transition-opacity"
              >
                로그인
              </button>
            )}
            <button type="button" className="menu-toggle" aria-label="내 메뉴" aria-haspopup="dialog"
              onClick={() => menu.current?.showModal()}>
              {isLoggedIn && currentUser
                ? <UserAvatar nickname={currentUser.nickname} avatarUrl={currentUser.avatarUrl} size="sm" />
                : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      <dialog ref={menu} className="account-sheet" aria-labelledby="account-title"
        onClick={e => { if (e.target === e.currentTarget) closeMenu(); }}>
        <div>
          <div className="sheet-head">
            <h2 id="account-title">내 메뉴</h2>
            <button type="button" onClick={closeMenu} aria-label="메뉴 닫기"><X size={21} /></button>
          </div>
          {isLoggedIn && currentUser ? (
            <Link href={`/@${currentUser.handle}`} onClick={closeMenu} className="sheet-profile">
              <UserAvatar nickname={currentUser.nickname} avatarUrl={currentUser.avatarUrl} size="md" />
              <span>{currentUser.nickname}<small>@{currentUser.handle}</small></span>
              <span>내 프로필</span>
            </Link>
          ) : !isLoggedIn && (
            <button type="button" onClick={() => { closeMenu(); setLoginModalOpen(true); }}>로그인</button>
          )}
          <Link href="/partner" onClick={closeMenu}><Briefcase />작업자 등록</Link>
          <Link href="/settings" onClick={closeMenu}><Settings />계정 설정</Link>
          <button type="button" onClick={toggleDarkMode} aria-pressed={darkMode}>
            {darkMode ? <Moon /> : <Sun />}다크 모드<span className="theme-track" aria-hidden="true" />
          </button>
          {isLoggedIn && <button type="button" onClick={() => { closeMenu(); logout(); }}>
            <LogOut />{backendMode === "demo" ? "체험 로그아웃" : "로그아웃"}
          </button>}
        </div>
      </dialog>

      {/* Main Content */}
      <main className="site-main">
        {unavailable.length > 0 && (
          <p role="alert" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
            {[...new Set(unavailable.map(key => ({
              users: "프로필", profileExtras: "활동 성향·사진", reviews: "후기", teams: "팀코", pros: "작업자", requests: "의뢰",
              community: "게시글", likes: "좋아요", reposts: "재게시", saved: "보관함", chat: "채팅", blocks: "차단 목록",
            } as Record<string, string>)[key] ?? "일부 자료"))].join(" · ")} 정보를 불러오지 못했어요.{" "}
            <button type="button" className="font-semibold underline" onClick={retrySnapshot}>다시 시도</button>
          </p>
        )}
        {storageFailed && (
          <p role="alert" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
            브라우저 저장 공간이 부족하거나 차단돼 일부 변경 사항이 새로고침 후 사라질 수 있어요.
          </p>
        )}
        {children}
      </main>

      {/* Editorial Global Footer (Desktop) */}
      <footer className="hidden lg:block border-t border-[var(--line)] bg-[var(--surface)] text-[var(--sub)]">
        <div className="max-w-[1264px] mx-auto px-6 py-10 grid grid-cols-12 gap-8 text-sm">
          <div className="col-span-5 space-y-2.5">
            <div className="font-bold text-base text-[var(--ink)]">
              코스라운지 (CosLounge)
            </div>
            <p className="text-[13px] leading-relaxed text-[var(--sub)] max-w-sm">
              국내 코스프레 팀코 구인, 메쿠사·사진사·가발 세팅·의상/소품 수주 예약, 공식 행사 일정과 코스친소를 한곳에서 연결하는 크리에이터 플랫폼입니다.
            </p>
            <p className="text-xs text-[var(--muted)] pt-1">
              회원 프로필은 본인이 직접 등록합니다. 팀코 모집과 작업자 찾기에서는 외부에 공개된 글도 링크로 안내합니다.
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
              작업자 · 정책
            </div>
            <ul className="space-y-1.5 text-[13px]">
              <li><Link href="/partner" className="hover:text-[var(--ink)]">작업자 프로필 등록</Link></li>
              <li><Link href="/chat" className="hover:text-[var(--ink)]">1:1 매칭 채팅</Link></li>
              <li><Link href="/settings" className="hover:text-[var(--ink)]">계정 · 프라이버시 설정</Link></li>
              <li><Link href="/mascots" className="hover:text-[var(--ink)]">코아와 라온</Link></li>
              <li><Link href="/guidelines" className="hover:text-[var(--ink)]">커뮤니티 안전 가이드라인</Link></li>
            </ul>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted)] pt-2">
              <Link href="/terms" className="hover:text-[var(--ink)] underline">이용약관</Link>
              <span>·</span>
              <Link href="/privacy" className="hover:text-[var(--ink)] underline font-semibold">개인정보처리방침</Link>
            </div>
            <p className="text-xs text-[var(--muted)] pt-1">
              © 2026 CosLounge. All rights reserved.
            </p>
          </div>
        </div>
      </footer>

      {/* Compact Mobile Legal Footer */}
      <div className="mobile-legal lg:hidden border-t border-[var(--line)] bg-[var(--surface)] px-4 pt-4 pb-24 text-center text-xs text-[var(--muted)] space-y-2">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link href="/terms" className="hover:text-[var(--ink)]">이용약관</Link>
          <span>·</span>
          <Link href="/privacy" className="hover:text-[var(--ink)] font-semibold">개인정보처리방침</Link>
          <span>·</span>
          <Link href="/guidelines" className="hover:text-[var(--ink)]">안전 가이드라인</Link>
          <span>·</span>
          <Link href="/settings" className="hover:text-[var(--ink)]">설정</Link>
        </div>
        <p><Link href="/mascots" className="font-semibold text-[var(--sub)]">코아와 라온</Link>　© 2026 CosLounge</p>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav aria-label="모바일 메뉴" className="lg:hidden fixed cm-bottom bottom-0 inset-x-0 z-40 bg-[var(--surface)]/95 backdrop-blur-md border-t border-[var(--line)] px-2 py-2">
        <div className="grid grid-cols-6 gap-1">
          {primaryNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`flex flex-col items-center justify-center py-1 rounded-lg text-[11px] font-semibold ${
                item.active ? "text-[var(--accent)]" : "text-[var(--sub)]"
              }`}
            >
              {item.icon}
              <span className="mt-1">{item.label.split(" ")[0]}</span>
            </Link>
          ))}
        </div>
      </nav>

      {/* Toast */}
      {toast && (
        <div role="status" className="site-toast fixed bottom-20 lg:bottom-6 right-4 left-4 lg:left-auto lg:max-w-md z-50 rounded-xl bg-[var(--ink)] text-[var(--surface)] px-5 py-3.5 text-sm font-medium shadow-xl">
          {toast}
        </div>
      )}

      {/* Social Login Modal */}
      {isLoginModalOpen && (
        <Modal
          label={backendMode === "supabase" ? "코스라운지 로그인" : "코스라운지 체험 로그인"}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClose={() => setLoginModalOpen(false)}
        >
          <div
            className="login-panel w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-7 shadow-2xl"
          >
            <Image className="login-art" src={mascotImage("together")} width={1216} height={832} alt="" />
            <div className="flex items-center justify-between">
              <h3 id="login-modal-title" className="text-xl font-bold text-[var(--ink)]">
                {backendMode === "supabase" ? "코스라운지 로그인" : "코스라운지 체험 로그인"}
              </h3>
              <button
                onClick={() => setLoginModalOpen(false)}
                aria-label="닫기"
                className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-[var(--sub)] mt-2 leading-relaxed">
              {backendMode === "supabase"
                ? "소셜 계정으로 간편하게 시작하고 팀코 모집·작업자 예약·실시간 1:1 채팅을 이용해 보세요."
                : "예시 계정으로 로그인합니다. 글과 대화는 이 탭에만 남고 보관함은 같은 브라우저에서 공유됩니다."}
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
              <Link
                href="/login"
                onClick={() => setLoginModalOpen(false)}
                className="w-full py-2.5 px-4 rounded-xl bg-[var(--quiet)] hover:bg-[var(--line)] text-[var(--ink)] font-semibold text-sm flex items-center justify-center transition-colors"
              >
                이메일로 로그인 · 회원가입
              </Link>
            </div>

            <p className="mt-4 text-[11px] leading-relaxed text-[var(--muted)] text-center">
              계속 진행하면{" "}
              <Link
                href="/terms"
                onClick={() => setLoginModalOpen(false)}
                className="underline hover:text-[var(--ink)]"
              >
                이용약관
              </Link>{" "}
              및{" "}
              <Link
                href="/privacy"
                onClick={() => setLoginModalOpen(false)}
                className="underline hover:text-[var(--ink)]"
              >
                개인정보처리방침
              </Link>
              에 동의하게 됩니다.
            </p>
          </div>
        </Modal>
      )}

      {applicationTarget && (
        <dialog className="application-dialog" aria-labelledby="inquiry-title"
          ref={openDialog} onCancel={(e) => { e.preventDefault(); dismissApplication(); }}>
          <div className="w-full max-w-lg rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-7 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="inquiry-title" className="text-xl font-bold text-[var(--ink)]">
                  @{applicationTarget.partnerHandle}님에게 문의하기
                </h3>
                <p className="text-sm text-[var(--sub)] mt-1">
                  {applicationTarget.contextTitle}
                </p>
              </div>
              <button
                disabled={application.busy}
                onClick={dismissApplication}
                aria-label="닫기"
                className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="mt-3 text-sm text-[var(--sub)]">
              {backendMode === "supabase"
                ? "입력한 내용은 상대방과의 1:1 채팅방으로 즉시 전송됩니다."
                : "체험용 채팅으로 현재 탭에만 저장돼요. 상대방에게 실제로 전송되지 않습니다."}
            </p>
            <form onSubmit={handleApplicationSubmit} className="mt-5"
              onInput={(e) => {
                setApplicationLeft(remaining(applicationSummary(e.currentTarget), MESSAGE_LIMIT));
                setApplicationFailed(false);
              }}>
              <fieldset disabled={application.busy} className="space-y-4">
              <div>
                <label htmlFor="option" className="block text-sm font-semibold text-[var(--ink)] mb-1.5">
                  지원 캐릭터 또는 희망 작업 옵션
                </label>
                <input
                  type="text"
                  name="option" id="option" pattern=".*\S.*"
                  defaultValue={applicationTarget.presetRoleOrOption ?? ""}
                  placeholder="예: 느비예트 코스어 지원 / 여캐 기본 메이크업 예약"
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                  required
                />
              </div>

              <div>
                <label htmlFor="schedule" className="block text-sm font-semibold text-[var(--ink)] mb-1.5">
                  희망 행사 · 날짜 · 시간대
                </label>
                <input
                  type="text"
                  name="schedule" id="schedule" pattern=".*\S.*"
                  defaultValue={applicationTarget.schedule ?? ""}
                  placeholder="행사나 희망 날짜와 시간대를 입력하세요"
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                  required
                />
              </div>

              <div>
                <label htmlFor="note" className="block text-sm font-semibold text-[var(--ink)] mb-1.5">
                  요청 메모
                </label>
                <textarea
                  rows={3}
                  name="note" id="note"
                  placeholder="의상·가발 보유 여부나 요청 사항을 적어주세요. 비용 정산은 당사자 간 직접 입금으로 진행됩니다."
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                />
              </div>

              {applicationLeft !== null && <p className="text-right text-xs text-[var(--sub)]">
                지원서 전체 기준 {applicationLeft < 0 ? -applicationLeft + "자 초과" : applicationLeft + "자 남음"}
              </p>}
              {applicationFailed && <p className="text-sm text-red-600" role="alert">
                {toast ?? "전송을 확인할 수 없어요. 내용을 확인하고 다시 시도해 주세요."}
              </p>}
              {applicationTarget.openChatUrl && (
                <div className="rounded-xl bg-[var(--quiet)] px-4 py-3 flex items-center justify-between gap-2 text-sm">
                  <span className="text-[var(--sub)]">
                    작성자의 외부 카카오 오픈채팅도 이용할 수 있습니다.
                  </span>
                  <a
                    href={applicationTarget.openChatUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] shrink-0"
                  >
                    열기 <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={dismissApplication}
                  className="px-4 py-2.5 rounded-xl border border-[var(--line-strong)] text-sm font-semibold"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={applicationLeft !== null && applicationLeft < 0}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold"
                >
                  <Send className="w-4 h-4" />
                  {application.busy ? "전송 중…" : backendMode === "supabase" ? "문의 전송하기" : "채팅방에 추가"}
                </button>
              </div>
              </fieldset>
            </form>
          </div>
        </dialog>
      )}
    </div>
  );
}

function openDialog(dialog: HTMLDialogElement | null) {
  if (dialog && !dialog.open) dialog.showModal();
}
