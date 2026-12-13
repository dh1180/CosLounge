"use client";

import React, { Suspense, useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  ExternalLink,
  Flame,
  Send,
  X,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { MANNER_KEYWORD_OPTIONS } from "@/lib/types";
import {
  MannerTempPill,
  MembersOnlyLockCard,
  ReportButton,
  UserAvatar,
  XVerifiedBadge,
} from "@/components/UserBadges";

function ChatRoomInner() {
  const searchParams = useSearchParams();
  const initialRoomParam = searchParams.get("room");

  const {
    isLoggedIn,
    currentUser,
    chatRooms,
    getUserByHandle,
    sendChatMessage,
    confirmChatMatch,
    submitMannerReview,
  } = useCosMeet();

  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [reviewRoom, setReviewRoom] = useState<string | null>(null);
  const messageList = useRef<HTMLDivElement>(null);
  const activeRoom = chatRooms.find(r => r.id === initialRoomParam) ?? chatRooms[0];
  const messageInput = drafts[activeRoom?.id] ?? "";
  function setMessageInput(value: string) {
    setDrafts(prev => ({ ...prev, [activeRoom.id]: value }));
  }
  useEffect(() => {
    const list = messageList.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [activeRoom?.id, activeRoom?.messages.length, isLoggedIn]);

  const [selectedKeywords, setSelectedKeywords] = useState<string[]>([
    MANNER_KEYWORD_OPTIONS[0],
    MANNER_KEYWORD_OPTIONS[1],
  ]);

  if (!isLoggedIn || !currentUser) {
    return (
      <MembersOnlyLockCard label="1:1 채팅과 매칭 관리는 로그인 후 이용할 수 있습니다" />
    );
  }


  const partner = activeRoom
    ? getUserByHandle(activeRoom.partnerHandle)
    : undefined;

  const toggleKeyword = (kw: string) => {
    setSelectedKeywords((prev) =>
      prev.includes(kw) ? prev.filter((item) => item !== kw) : [...prev, kw]
    );
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || selectedKeywords.length === 0) return;
    submitMannerReview(activeRoom.id, selectedKeywords);
    setReviewRoom(null);
  };

  return (
    <div className="cm-panel overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[72vh]">
      {/* Left Room List */}
      <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[var(--line)] flex flex-col">
        <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between">
          <h1 className="font-bold text-base text-[var(--ink)]">
            1:1 채팅
          </h1>
          <span className="tnum text-xs font-bold px-2 py-0.5 rounded-md bg-[var(--quiet)] text-[var(--sub)]">
            {chatRooms.length}
          </span>
        </div>

        <div className="divide-y divide-[var(--line)] flex-1 overflow-y-auto">
          {chatRooms.map((room) => {
            const p = getUserByHandle(room.partnerHandle);
            const isActive = activeRoom?.id === room.id;
            const lastMsg = room.messages[room.messages.length - 1];
            return (
              <Link
                key={room.id}
                href={`/chat?room=${encodeURIComponent(room.id)}`}
                scroll={false}
                aria-current={isActive ? "page" : undefined}
                className={`w-full text-left px-5 py-4 flex items-start gap-3 transition-colors ${
                  isActive ? "bg-[var(--wash)]/70" : "hover:bg-[var(--quiet)]/70"
                }`}
              >
                <UserAvatar
                  nickname={p?.nickname || room.partnerHandle}
                  avatarUrl={p?.avatarUrl}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-[var(--ink)] truncate">
                      {p?.nickname || `@${room.partnerHandle}`}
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
                      {lastMsg.body}
                    </p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </aside>

      {/* Right Active Conversation */}
      <section className="lg:col-span-8 flex flex-col min-w-0">
        {!activeRoom ? (
          <div className="flex-1 flex items-center justify-center p-10 text-sm text-[var(--sub)]">
            진행 중인 채팅방이 없습니다.
          </div>
        ) : (
          <>
            <div className="px-5 py-4 border-b border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {partner && (
                  <UserAvatar
                    nickname={partner.nickname}
                    avatarUrl={partner.avatarUrl}
                    size="md"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {partner && (
                      <Link
                        href={`/@${partner.handle}`}
                        className="font-bold text-[15px] text-[var(--ink)] hover:text-[var(--accent)]"
                      >
                        {partner.nickname}
                      </Link>
                    )}
                    {partner?.xVerified && <XVerifiedBadge />}
                    {partner && <MannerTempPill temp={partner.mannerTemp} />}
                  </div>
                  <Link
                    href={activeRoom.contextLink}
                    className="text-xs text-[var(--sub)] hover:text-[var(--accent)] truncate block mt-0.5"
                  >
                    {activeRoom.contextTitle} →
                  </Link>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap shrink-0">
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
                    onClick={() => setReviewRoom(activeRoom.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    매너 후기
                  </button>
                )}

                <ReportButton targetLabel={`@${activeRoom.partnerHandle} 채팅`} />
              </div>
            </div>

            <div className="px-5 py-2.5 bg-[var(--quiet)]/70 border-b border-[var(--line)] text-xs text-[var(--sub)]">
              체험용 채팅입니다. 메시지는 현재 탭에만 저장되며 상대방에게 전송되지 않습니다.
            </div>

            <div ref={messageList} role="log" aria-label="대화 내용" className="flex-1 p-5 space-y-3.5 overflow-y-auto max-h-[460px]">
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
                      className={`max-w-full sm:max-w-md break-words rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed ${
                        msg.isApplicationForm
                          ? "bg-[var(--wash)] border border-[var(--accent)]/25 text-[var(--ink)]"
                          : isMe
                          ? "bg-[var(--ink)] text-[var(--surface)]"
                          : "bg-[var(--quiet)] text-[var(--ink)]"
                      }`}
                    >
                      {msg.body}
                    </div>
                    <span className="tnum text-[11px] text-[var(--muted)] mt-1 px-1">
                      {msg.createdAt}
                    </span>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!messageInput.trim()) return;
                sendChatMessage(activeRoom.id, messageInput);
                setMessageInput("");
              }}
              className="p-4 border-t border-[var(--line)] flex items-center gap-2"
            >
              <input
                type="text"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder="메시지를 입력해 주세요"
                className="flex-1 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-4 py-2.5 text-sm focus:outline-none focus:border-[var(--ink)]"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Send className="w-4 h-4" />
                전송
              </button>
            </form>
          </>
        )}
      </section>

      {/* Keyword Manner Review Modal */}
      {activeRoom && reviewRoom === activeRoom.id && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-7 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[var(--ink)]">
                매너 키워드 후기
              </h3>
              <button
                onClick={() => setReviewRoom(null)}
                className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-[var(--sub)] mt-2">
              @{activeRoom.partnerHandle}님과 함께한 매칭에서 좋았던 점을 선택해 주세요.
            </p>

            <form onSubmit={handleReviewSubmit} className="mt-5 space-y-2">
              {MANNER_KEYWORD_OPTIONS.map((kw) => {
                const checked = selectedKeywords.includes(kw);
                return (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => toggleKeyword(kw)}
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
                  className="px-4 py-2.5 rounded-xl border border-[var(--line-strong)] text-sm font-semibold"
                >
                  닫기
                </button>
                <button
                  type="submit"
                  disabled={selectedKeywords.length === 0}
                  className="tnum px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold disabled:opacity-40"
                >
                  후기 등록 (+{(selectedKeywords.length * 0.2).toFixed(1)}°C)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-sm text-[var(--sub)]">
          채팅방을 불러오는 중...
        </div>
      }
    >
      <ChatRoomInner />
    </Suspense>
  );
}
