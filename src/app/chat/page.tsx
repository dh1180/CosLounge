"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  ExternalLink,
  Flame,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { MANNER_KEYWORD_OPTIONS } from "@/lib/types";
import {
  MannerTempPill,
  MembersOnlyLockCard,
  ReportButton,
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

  const [selectedRoomId, setSelectedRoomId] = useState<string>(
    initialRoomParam || chatRooms[0]?.id || ""
  );
  const [messageInput, setMessageInput] = useState("");
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>([
    MANNER_KEYWORD_OPTIONS[0],
    MANNER_KEYWORD_OPTIONS[1],
  ]);

  if (!isLoggedIn || !currentUser) {
    return (
      <MembersOnlyLockCard label="1:1 실시간 채팅과 매칭 관리는 로그인 후 이용할 수 있습니다" />
    );
  }

  const activeRoom =
    chatRooms.find((r) => r.id === (initialRoomParam || selectedRoomId)) ||
    chatRooms.find((r) => r.id === selectedRoomId) ||
    chatRooms[0];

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
    setReviewModalOpen(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[70vh]">
      {/* Left Room List */}
      <aside className="lg:col-span-4 rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800 p-4 space-y-2.5">
        <h1 className="font-extrabold text-base px-1">
          내 1:1 매칭 채팅 ({chatRooms.length})
        </h1>
        <div className="space-y-2">
          {chatRooms.map((room) => {
            const p = getUserByHandle(room.partnerHandle);
            const isActive = activeRoom?.id === room.id;
            const lastMsg = room.messages[room.messages.length - 1];
            return (
              <button
                key={room.id}
                type="button"
                onClick={() => setSelectedRoomId(room.id)}
                className={`w-full text-left rounded-2xl p-3 border transition-all cursor-pointer ${
                  isActive
                    ? "border-violet-600 bg-violet-50/70 dark:bg-violet-950/40"
                    : "border-zinc-100 dark:border-zinc-800/80 hover:bg-zinc-50 dark:hover:bg-zinc-900"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-full bg-gradient-to-br ${
                        p?.avatarGradient || "from-violet-500 to-fuchsia-500"
                      } flex items-center justify-center text-sm text-white shrink-0`}
                    >
                      {p?.avatarEmoji || "✨"}
                    </span>
                    <span className="font-extrabold text-sm truncate">
                      {p?.nickname || `@${room.partnerHandle}`}
                    </span>
                  </div>
                  {room.matchConfirmed && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold shrink-0">
                      매칭확정
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-bold text-violet-600 dark:text-violet-400 truncate mt-1.5">
                  {room.contextTitle}
                </p>
                {lastMsg && (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    {lastMsg.body}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Active Thread */}
      <section className="lg:col-span-8 rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800 flex flex-col overflow-hidden">
        {!activeRoom ? (
          <div className="flex-1 flex items-center justify-center p-10 text-sm text-zinc-500">
            진행 중인 채팅방이 없습니다.
          </div>
        ) : (
          <>
            {/* Thread Header */}
            <div className="p-4 sm:p-5 border-b border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  {partner && (
                    <Link
                      href={`/@${partner.handle}`}
                      className="font-extrabold text-base hover:text-violet-600"
                    >
                      {partner.nickname} (@{partner.handle})
                    </Link>
                  )}
                  {partner?.xVerified && <XVerifiedBadge />}
                  {partner && <MannerTempPill temp={partner.mannerTemp} />}
                </div>
                <Link
                  href={activeRoom.contextLink}
                  className="text-xs text-violet-600 dark:text-violet-400 font-semibold hover:underline block mt-0.5"
                >
                  {activeRoom.contextTitle} →
                </Link>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {activeRoom.openChatUrl && (
                  <a
                    href={activeRoom.openChatUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-xs font-bold"
                  >
                    오픈채팅 <ExternalLink className="w-3 h-3" />
                  </a>
                )}

                {!activeRoom.matchConfirmed ? (
                  <button
                    type="button"
                    onClick={() => confirmChatMatch(activeRoom.id)}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    매칭 확정하기
                  </button>
                ) : activeRoom.reviewedByMe ? (
                  <span className="px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-500 text-xs font-bold">
                    ✓ 매너 후기 작성 완료
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setReviewModalOpen(true)}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-violet-600 text-white text-xs font-extrabold shadow-xs cursor-pointer"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    매너 키워드 후기 남기기
                  </button>
                )}

                <ReportButton targetLabel={`@${activeRoom.partnerHandle} 채팅`} />
              </div>
            </div>

            {/* Direct Settlement Notice */}
            <div className="px-5 py-2 bg-zinc-50 dark:bg-zinc-900/80 border-b border-zinc-100 dark:border-zinc-800 text-[11px] text-zinc-500 flex items-center justify-between gap-2">
              <span>
                💡 비용 정산(예약금·대관비 등)은 수수료 없이 당사자 간 직접 입금으로 진행됩니다. 매칭 확정 버튼을 눌러두면 노쇼 방지 및 매너온도 후기 작성이 가능합니다.
              </span>
            </div>

            {/* Messages Area */}
            <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[460px]">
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
                      className={`max-w-md rounded-2xl px-4 py-3 text-xs sm:text-sm whitespace-pre-line leading-relaxed ${
                        msg.isApplicationForm
                          ? "bg-violet-50 dark:bg-violet-950/60 border border-violet-300 dark:border-violet-700 text-zinc-900 dark:text-zinc-100 font-medium"
                          : isMe
                          ? "bg-violet-600 text-white"
                          : "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                      }`}
                    >
                      {msg.isApplicationForm && (
                        <div className="flex items-center gap-1 text-[11px] font-extrabold text-violet-600 dark:text-violet-300 mb-1">
                          <Sparkles className="w-3.5 h-3.5" /> 코스밋 간편 지원·의뢰 카드
                        </div>
                      )}
                      {msg.body}
                    </div>
                    <span className="text-[10px] text-zinc-400 mt-1 px-1">
                      {msg.createdAt}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!messageInput.trim()) return;
                sendChatMessage(activeRoom.id, messageInput);
                setMessageInput("");
              }}
              className="p-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center gap-2"
            >
              <input
                type="text"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder="일정, 의상 사이즈, 예약 시간 등을 조율해 보세요..."
                className="flex-1 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-4 py-2.5 text-sm focus:outline-none focus:border-violet-500"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                전송
              </button>
            </form>
          </>
        )}
      </section>

      {/* Keyword Manner Review Modal */}
      {reviewModalOpen && activeRoom && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#181526] border border-zinc-200 dark:border-zinc-800 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-300">
                매칭 확정자 전용 · 사이버불링 방지 키워드 평가
              </span>
              <button
                onClick={() => setReviewModalOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <h3 className="text-lg font-extrabold mt-3">
              @{activeRoom.partnerHandle}님과의 매칭은 어떠셨나요?
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              선택한 칭찬 키워드가 상대방의 프로필 배지와 매너온도(°C)에 즉시 반영됩니다. (노쇼·비매너 이슈는 우측 상단 비공개 신고로 접수해 주세요)
            </p>

            <form onSubmit={handleReviewSubmit} className="mt-4 space-y-2">
              {MANNER_KEYWORD_OPTIONS.map((kw) => {
                const checked = selectedKeywords.includes(kw);
                return (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => toggleKeyword(kw)}
                    className={`w-full text-left px-4 py-3 rounded-2xl border text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                      checked
                        ? "border-violet-600 bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300"
                        : "border-zinc-200 dark:border-zinc-800 hover:border-violet-300"
                    }`}
                  >
                    <span>✨ {kw}</span>
                    <span>{checked ? "✓" : "+"}</span>
                  </button>
                );
              })}

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold cursor-pointer"
                >
                  닫기
                </button>
                <button
                  type="submit"
                  disabled={selectedKeywords.length === 0}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-violet-600 text-white text-xs font-extrabold disabled:opacity-40 cursor-pointer"
                >
                  매너온도 올려주기 (+{(selectedKeywords.length * 0.2).toFixed(1)}°C)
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
        <div className="p-10 text-center text-sm text-zinc-500">
          채팅방을 불러오는 중...
        </div>
      }
    >
      <ChatRoomInner />
    </Suspense>
  );
}
