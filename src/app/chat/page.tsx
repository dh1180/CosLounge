"use client";

import React, { Suspense, useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Flame,
  ImagePlus,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { useDraftSubmit } from "@/context/useDraftSubmit";
import { MESSAGE_LIMIT, remaining, selectedRoom } from "@/lib/conversations";
import { sanitizeRedirectPath } from "@/lib/security";
import { IMAGE_ACCEPT, imageFileError } from "@/lib/media-limits";
import { Modal } from "@/components/Modal";
import { MANNER_KEYWORD_OPTIONS } from "@/lib/types";
import {
  MannerTempPill,
  MembersOnlyLockCard,
  ReportButton,
  UserAvatar,
  XVerifiedBadge,
} from "@/components/UserBadges";
import { ImageLightbox, LightboxItem } from "@/components/ImageLightbox";

function ChatRoomInner() {
  const searchParams = useSearchParams();
  const initialRoomParam = searchParams.get("room");

  const {
    backendMode,
    isHydrating,
    isLoggedIn,
    isBlocked,
    currentUser,
    chatRooms,
    getUserByHandle,
    sendChatMessage,
    loadChatMessages,
    confirmChatMatch,
    submitMannerReview,
    showToast,
  } = useCosMeet();

  const visibleRooms = chatRooms.filter((r) => !isBlocked(r.partnerHandle));
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [attachments, setAttachments] = useState<Record<string, string | undefined>>({});
  const thread = useRef<HTMLElement>(null);
  const [lightboxItem, setLightboxItem] = useState<LightboxItem | null>(null);
  const [reviewRoom, setReviewRoom] = useState<string | null>(null);
  const messageList = useRef<HTMLDivElement>(null);
  const chatImageRef = useRef<HTMLInputElement>(null);
  const sending = useDraftSubmit();
  const [readingPhoto, setReadingPhoto] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [pinnedRoom, setPinnedRoom] = useState<string | null>(null);
  const activeRoom = selectedRoom(visibleRooms, initialRoomParam, pinnedRoom);
  const inThread = Boolean(initialRoomParam && activeRoom?.id === initialRoomParam);
  const pendingImage = activeRoom ? attachments[activeRoom.id] : undefined;
  function setPendingImage(value: string | null) {
    if (activeRoom) setAttachments(prev => ({ ...prev, [activeRoom.id]: value ?? undefined }));
  }

  // iOS resizes the visual viewport when the keyboard opens.
  useEffect(() => {
    const viewport = window.visualViewport;
    const pane = thread.current;
    if (!viewport || !inThread || !pane) return;
    function resize() {
      if (!viewport || !pane || viewport.scale !== 1) return;
      pane.style.setProperty("--chat-height", viewport.height + "px");
      pane.style.setProperty("--chat-top", viewport.offsetTop + "px");
    }
    resize();
    viewport.addEventListener("resize", resize);
    viewport.addEventListener("scroll", resize);
    return () => {
      viewport.removeEventListener("resize", resize);
      viewport.removeEventListener("scroll", resize);
    };
  }, [inThread, isLoggedIn, currentUser?.id]);

  const messageInput = activeRoom ? drafts[activeRoom.id] ?? "" : "";
  const left = remaining(messageInput, MESSAGE_LIMIT);
  function setMessageInput(value: string) {
    if (!activeRoom) return;
    if (!initialRoomParam) setPinnedRoom(activeRoom.id);
    setDrafts((prev) => ({ ...prev, [activeRoom.id]: value }));
  }
  const openThread = React.useEffectEvent((roomId: string) => void loadChatMessages(roomId, true));
  useEffect(() => {
    if (!activeRoom?.id || !isLoggedIn) return;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const loadVisible = () => {
      if (inThread || desktop.matches) openThread(activeRoom.id);
    };
    loadVisible();
    if (inThread) return;
    desktop.addEventListener("change", loadVisible);
    return () => desktop.removeEventListener("change", loadVisible);
  }, [activeRoom?.id, isLoggedIn, inThread]);
  const olderAnchor = useRef<{ id: string; height: number; first?: string } | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  React.useLayoutEffect(() => {
    const list = messageList.current;
    if (!list || !activeRoom) return;
    const anchor = olderAnchor.current;
    if (anchor?.id === activeRoom.id && !loadingOlder) {
      if (anchor.first !== activeRoom.messages[0]?.id) list.scrollTop += list.scrollHeight - anchor.height;
      olderAnchor.current = null;
    } else if (!anchor || anchor.id !== activeRoom.id) {
      list.scrollTop = list.scrollHeight;
    }
  }, [activeRoom, loadingOlder, inThread]);

  const handleAttachChatImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const error = imageFileError(file);
    if (error) return showToast(error);
    if (!initialRoomParam && activeRoom) setPinnedRoom(activeRoom.id);
    setReadingPhoto(true);
    const reader = new FileReader();
    reader.onerror = () => showToast("사진을 읽지 못했어요. 파일을 다시 선택해 주세요.");
    reader.onloadend = () => setReadingPhoto(false);
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPendingImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const [selectedKeywords, setSelectedKeywords] = useState<string[]>([]);

  if (!isLoggedIn || !currentUser) {
    return (
      <MembersOnlyLockCard label="1:1 채팅과 매칭 관리는 로그인 후 이용할 수 있습니다" />
    );
  }


  const partner = activeRoom?.partnerHandle
    ? getUserByHandle(activeRoom.partnerHandle)
    : undefined;
  const partnerName = activeRoom?.partnerHandle ? `@${activeRoom.partnerHandle}` : "회원";

  const toggleKeyword = (kw: string) => {
    setSelectedKeywords((prev) =>
      prev.includes(kw) ? prev.filter((item) => item !== kw) : [...prev, kw]
    );
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || activeRoom.id !== reviewRoom || !selectedKeywords.length || reviewing) return;
    setReviewing(true);
    const saved = await submitMannerReview(activeRoom.id, selectedKeywords);
    setReviewing(false);
    if (saved) setReviewRoom(null);
  };

  return (
    <div data-thread={inThread} className="chat-panel cm-panel overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[72vh]">
      {/* Left Room List */}
      <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[var(--line)] flex flex-col">
        <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between">
          <h1 className="font-bold text-base text-[var(--ink)]">
            1:1 채팅
          </h1>
          <span className="tnum text-xs font-bold px-2 py-0.5 rounded-md bg-[var(--quiet)] text-[var(--sub)]">
            {visibleRooms.length}
          </span>
        </div>

        <div className="divide-y divide-[var(--line)] flex-1 overflow-y-auto">
          {!visibleRooms.length && <p className="lg:hidden p-8 text-center text-sm text-[var(--sub)]">진행 중인 채팅방이 없어요.</p>}
          {visibleRooms.map((room) => {
            const p = room.partnerHandle ? getUserByHandle(room.partnerHandle) : undefined;
            const isActive = activeRoom?.id === room.id;
            const lastMsg = room.messages[room.messages.length - 1];
            return (
              <Link
                key={room.id}
                href={`/chat?room=${encodeURIComponent(room.id)}`}
                scroll={false}
                aria-current={isActive ? "page" : undefined}
                className={`room-row w-full text-left px-5 py-4 flex items-start gap-3 transition-colors ${
                  isActive ? "bg-[var(--wash)]/70" : "hover:bg-[var(--quiet)]/70"
                }`}
              >
                <UserAvatar
                  nickname={p?.nickname || room.partnerHandle || "회원"}
                  avatarUrl={p?.avatarUrl}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-[var(--ink)] truncate">
                      {p?.nickname || (room.partnerHandle ? `@${room.partnerHandle}` : "회원")}
                    </span>
                    {room.matchConfirmed && (
                      <span className="px-1.5 py-0.5 rounded bg-[var(--wash)] text-[var(--accent)] text-[11px] font-bold shrink-0">
                        확정
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-[var(--accent)] truncate mt-0.5">
                    {room.contextTitle}
                  </p>
                  {lastMsg && (
                    <p className="text-xs text-[var(--sub)] truncate mt-1">
                      {lastMsg.body || (lastMsg.imageUrl ? "📷 사진" : "")}
                    </p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </aside>

      {/* Right Active Conversation */}
      <section ref={thread} className="chat-thread lg:col-span-8 flex flex-col min-w-0">
        {!activeRoom ? (
          <div className="flex-1 flex items-center justify-center p-10 text-sm text-[var(--sub)]">
            {isHydrating ? "채팅방을 불러오는 중…" : initialRoomParam !== null
              ? "해당 채팅방을 열 수 없어요. 목록에서 채팅방을 선택해 주세요."
              : "진행 중인 채팅방이 없습니다."}
          </div>
        ) : (
          <>
            <div className="thread-head px-5 py-4 border-b border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Link href="/chat" replace className="thread-back" aria-label="채팅 목록으로 돌아가기">
                  <ArrowLeft size={22} />
                </Link>
                {partner && (
                  <UserAvatar
                    nickname={partner.nickname}
                    avatarUrl={partner.avatarUrl}
                    size="md"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {partner ? (
                      <Link
                        href={`/@${partner.handle}`}
                        className="font-bold text-[15px] text-[var(--ink)] hover:text-[var(--accent)]"
                      >
                        {partner.nickname}
                      </Link>
                    ) : <span className="font-bold">{partnerName}</span>}
                    {partner?.xVerified && (
                      <XVerifiedBadge handle={partner.xHandle} />
                    )}
                    {partner && <MannerTempPill temp={partner.mannerTemp} />}
                  </div>
                  <Link
                    href={sanitizeRedirectPath(activeRoom.contextLink)}
                    className="text-xs text-[var(--sub)] hover:text-[var(--accent)] truncate block mt-0.5"
                  >
                    {activeRoom.contextTitle} →
                  </Link>
                </div>
              </div>

              <div className="thread-actions flex items-center gap-2 flex-wrap shrink-0">
                {activeRoom.openChatUrl && (
                  <a
                    href={activeRoom.openChatUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--ink)]"
                  >
                    오픈채팅 <ExternalLink className="w-3 h-3" />
                  </a>
                )}

                {!activeRoom.matchConfirmed ? (
                  <button
                    type="button"
                    onClick={() => confirmChatMatch(activeRoom.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-xs font-semibold transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    매칭 확정
                  </button>
                ) : activeRoom.reviewedByMe ? (
                  <span className="px-3 py-1.5 rounded-lg bg-[var(--quiet)] text-[var(--sub)] text-xs font-semibold">
                    후기 완료
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!initialRoomParam) setPinnedRoom(activeRoom.id);
                      setSelectedKeywords([]);
                      setReviewRoom(activeRoom.id);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    매너 후기
                  </button>
                )}

                <ReportButton
                  key={activeRoom.id}
                  targetType="chat"
                  targetId={activeRoom.id}
                  targetHandle={partner?.handle}
                  targetLabel={`${partnerName} 채팅`}
                />
              </div>
            </div>

            {backendMode === "demo" ? (
              <div className="chat-notice px-5 py-2.5 bg-[var(--quiet)]/70 border-b border-[var(--line)] text-xs text-[var(--sub)]">
                체험용 채팅입니다. 메시지는 현재 탭에만 저장되며 상대방에게 전송되지 않습니다.
              </div>
            ) : (
              <div className="chat-notice px-5 py-2 bg-[var(--quiet)]/50 border-b border-[var(--line)] text-xs text-[var(--sub)] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                <span>
                  실시간 1:1 채팅입니다. 안전한 매칭을 위해 일정·장소·비용 조건을 대화로 명확히 확인해 주세요.
                </span>
              </div>
            )}

            <div ref={messageList} role="log" aria-label="대화 내용" className="flex-1 p-5 space-y-3.5 overflow-y-auto max-h-[460px]">
              {activeRoom.hasEarlier && (
                <button type="button" disabled={loadingOlder}
                  className="block mx-auto text-sm underline text-[var(--sub)]"
                  onClick={async () => {
                    const list = messageList.current;
                    if (!list) return;
                    olderAnchor.current = { id: activeRoom.id, height: list.scrollHeight, first: activeRoom.messages[0]?.id };
                    setLoadingOlder(true);
                    await loadChatMessages(activeRoom.id);
                    setLoadingOlder(false);
                  }}>
                  {loadingOlder ? "불러오는 중…" : "이전 메시지 보기"}
                </button>
              )}
              {activeRoom.messages.map((msg) => {
                const isMe = msg.senderHandle === currentUser.handle;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      isMe ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-full sm:max-w-md break-words rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed space-y-2 ${
                        msg.isApplicationForm
                          ? "bg-[var(--wash)] border border-[var(--accent)]/25 text-[var(--ink)]"
                          : isMe
                          ? "bg-[var(--ink)] text-[var(--surface)]"
                          : "bg-[var(--quiet)] text-[var(--ink)]"
                      }`}
                    >
                      {msg.imageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxItem({
                              imageUrl: msg.imageUrl!,
                              title: msg.body || "채팅 첨부 사진",
                            })
                          }
                          className="block rounded-xl overflow-hidden bg-black/10"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={msg.imageUrl}
                            loading="lazy"
                            alt="채팅 첨부 사진"
                            className="max-h-64 max-w-full object-contain rounded-xl"
                          />
                        </button>
                      )}
                      {msg.body && <div className="whitespace-pre-wrap break-words">{msg.body}</div>}
                    </div>
                    <span className="tnum text-[11px] text-[var(--muted)] mt-1 px-1">
                      {msg.createdAt}
                    </span>
                  </div>
                );
              })}
            </div>

            {pendingImage && (
              <div className="px-4 pt-3 border-t border-[var(--line)] flex items-center gap-3">
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={pendingImage}
                    alt="전송할 사진 미리보기"
                    className="h-16 w-16 rounded-lg object-cover border border-[var(--line)]"
                  />
                  <button
                    type="button"
                    onClick={() => setPendingImage(null)}
                    disabled={sending.busy}
                    aria-label="첨부 취소"
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-black/80 text-white flex items-center justify-center"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <span className="text-xs text-[var(--sub)]">
                  참고 이미지가 첨부되었습니다. 전송 버튼을 누르면 바로 전달돼요.
                </span>
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (readingPhoto || left < 0 || (!messageInput.trim() && !pendingImage)) return;
                const saved = await sending.submit(
                  [currentUser.id, activeRoom.id, messageInput, pendingImage],
                  (id) => sendChatMessage(activeRoom.id, messageInput, id, pendingImage)
                );
                if (!saved) return;
                setMessageInput("");
                setPendingImage(null);
              }}
              className="chat-composer p-4 border-t border-[var(--line)] flex items-center gap-2"
            >
              <input
                ref={chatImageRef}
                type="file"
                accept={IMAGE_ACCEPT}
                onChange={handleAttachChatImage}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => chatImageRef.current?.click()}
                disabled={readingPhoto || sending.busy}
                aria-label="사진 첨부"
                title="참고 이미지 첨부 (최대 5MB)"
                className="p-2.5 rounded-xl border border-[var(--line-strong)] hover:bg-[var(--quiet)] text-[var(--sub)] hover:text-[var(--accent)] transition-colors shrink-0"
              >
                <ImagePlus className="w-4 h-4" />
              </button>
              <div className="flex-1 min-w-0">
              <textarea
                rows={1}
                disabled={sending.busy}
                onFocus={() => { if (!initialRoomParam) setPinnedRoom(activeRoom.id); }}
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder="메시지 입력" aria-label="메시지 입력"
                className="block w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-4 py-2.5 text-sm"
              />
              {messageInput && <p className="text-right text-xs text-[var(--sub)]" role={left < 0 ? "alert" : undefined}>
                {left < 0 ? -left + "자 초과" : left + "자 남음"}
              </p>}
              </div>
              <button
                type="submit"
                aria-label="메시지 전송"
                disabled={readingPhoto || sending.busy || left < 0 || (!messageInput.trim() && !pendingImage)}
                className="px-4 py-2.5 rounded-xl bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white disabled:opacity-40 text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>{sending.busy ? "전송 중…" : "전송"}</span>
              </button>
            </form>
          </>
        )}
      </section>

      {/* Keyword Manner Review Modal */}
      {activeRoom && reviewRoom === activeRoom.id && (
        <Modal label="매너 후기" onClose={() => !reviewing && setReviewRoom(null)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-7 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[var(--ink)]">
                매너 키워드 후기
              </h3>
              <button
                onClick={() => setReviewRoom(null)}
                aria-label="매너 후기 닫기"
                disabled={reviewing}
                className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-[var(--sub)] mt-2">
              {partnerName}님과 함께한 매칭에서 좋았던 점을 선택해 주세요.
            </p>

            <form onSubmit={handleReviewSubmit} className="mt-5 space-y-2">
              {MANNER_KEYWORD_OPTIONS.map((kw) => {
                const checked = selectedKeywords.includes(kw);
                return (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => toggleKeyword(kw)}
                    aria-pressed={checked}
                    disabled={reviewing}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-semibold flex items-center justify-between transition-colors ${
                      checked
                        ? "border-[var(--accent)] bg-[var(--wash)] text-[var(--accent)]"
                        : "border-[var(--line)] hover:bg-[var(--quiet)] text-[var(--ink)]"
                    }`}
                  >
                    <span>{kw}</span>
                    <span>{checked ? "✓" : "+"}</span>
                  </button>
                );
              })}

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewRoom(null)}
                  disabled={reviewing}
                  className="px-4 py-2.5 rounded-xl border border-[var(--line-strong)] text-sm font-semibold"
                >
                  닫기
                </button>
                <button
                  type="submit"
                  disabled={reviewing || selectedKeywords.length === 0}
                  className="tnum px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold disabled:opacity-40"
                >
                  후기 등록 (+{(selectedKeywords.length * 0.2).toFixed(1)}°C)
                </button>
              </div>
            </form>
          </div>
        </Modal>
      )}
      {lightboxItem && (
        <ImageLightbox
          items={[lightboxItem]}
          index={0}
          onChangeIndex={() => {}}
          onClose={() => setLightboxItem(null)}
        />
      )}
    </div>
  );
}

export default function ChatPage() {
  const { currentUser } = useCosMeet();
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-sm text-[var(--sub)]">
          채팅방을 불러오는 중...
        </div>
      }
    >
      <ChatRoomInner key={currentUser?.id ?? "guest"} />
    </Suspense>
  );
}
