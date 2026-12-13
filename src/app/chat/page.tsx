"use client";

import React, { Suspense, useState } from "react";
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
      <MembersOnlyLockCard label="1:1 채팅과 매칭 관리는 로그인 후 이용할 수 있습니다" />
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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[70vh]">
      {/* Left Room List */}
      <aside className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-4 space-y-3">
        <h1 className="font-bold text-base text-gray-950 dark:text-white px-2">
          1:1 채팅 ({chatRooms.length})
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
                className={`w-full text-left rounded-xl p-3.5 border transition-colors cursor-pointer ${
                  isActive
                    ? "border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/30"
                    : "border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/60"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[15px] text-gray-950 dark:text-white truncate">
                    {p?.nickname || `@${room.partnerHandle}`}
                  </span>
                  {room.matchConfirmed && (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-bold shrink-0">
                      매칭확정
                    </span>
                  )}
                </div>
                <p className="text-[13px] font-semibold text-indigo-700 dark:text-indigo-400 truncate mt-1">
                  {room.contextTitle}
                </p>
                {lastMsg && (
                  <p className="text-[13px] text-gray-600 dark:text-gray-400 truncate mt-0.5">
                    {lastMsg.body}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Thread */}
      <section className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 flex flex-col overflow-hidden">
        {!activeRoom ? (
          <div className="flex-1 flex items-center justify-center p-10 text-sm text-gray-500">
            진행 중인 채팅방이 없습니다.
          </div>
        ) : (
          <>
            <div className="p-5 border-b border-gray-200 dark:border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  {partner && (
                    <Link
                      href={`/@${partner.handle}`}
                      className="font-bold text-base text-gray-950 dark:text-white hover:text-indigo-600"
                    >
                      {partner.nickname} (@{partner.handle})
                    </Link>
                  )}
                  {partner?.xVerified && <XVerifiedBadge />}
                  {partner && <MannerTempPill temp={partner.mannerTemp} />}
                </div>
                <Link
                  href={activeRoom.contextLink}
                  className="text-sm text-indigo-600 dark:text-indigo-400 font-medium hover:underline block mt-1"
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
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 text-[13px] font-semibold"
                  >
                    오픈채팅 <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

                {!activeRoom.matchConfirmed ? (
                  <button
                    type="button"
                    onClick={() => confirmChatMatch(activeRoom.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    매칭 확정
                  </button>
                ) : activeRoom.reviewedByMe ? (
                  <span className="px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-[13px] font-semibold">
                    후기 작성 완료
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setReviewModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gray-900 hover:bg-gray-800 dark:bg-indigo-600 text-white text-[13px] font-semibold cursor-pointer"
                  >
                    <Flame className="w-4 h-4 text-orange-400" />
                    매너 후기 남기기
                  </button>
                )}

                <ReportButton targetLabel={`@${activeRoom.partnerHandle} 채팅`} />
              </div>
            </div>

            <div className="px-5 py-3 bg-gray-50 dark:bg-[#111318] border-b border-gray-200 dark:border-gray-800 text-[13px] text-gray-600 dark:text-gray-400">
              비용 정산(예약금·대관비 등)은 수수료 없이 당사자 간 직접 입금으로 진행됩니다.
            </div>

            <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[460px]">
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
                      className={`max-w-md rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed ${
                        msg.isApplicationForm
                          ? "bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-gray-900 dark:text-gray-100"
                          : isMe
                          ? "bg-gray-900 dark:bg-indigo-600 text-white"
                          : "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                      }`}
                    >
                      {msg.body}
                    </div>
                    <span className="text-xs text-gray-500 mt-1 px-1">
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
              className="p-4 border-t border-gray-200 dark:border-gray-800 flex items-center gap-2.5"
            >
              <input
                type="text"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder="메시지를 입력해 주세요"
                className="flex-1 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-600"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-indigo-600 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                전송
              </button>
            </form>
          </>
        )}
      </section>

      {/* Keyword Manner Review Modal */}
      {reviewModalOpen && activeRoom && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-7 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">매너 키워드 후기</h3>
              <button
                onClick={() => setReviewModalOpen(false)}
                className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              @{activeRoom.partnerHandle}님과 함께한 매칭에서 좋았던 점을 선택해 주세요.
            </p>

            <form onSubmit={handleReviewSubmit} className="mt-5 space-y-2.5">
              {MANNER_KEYWORD_OPTIONS.map((kw) => {
                const checked = selectedKeywords.includes(kw);
                return (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => toggleKeyword(kw)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                      checked
                        ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300"
                        : "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                    }`}
                  >
                    <span>{kw}</span>
                    <span>{checked ? "선택됨" : "+"}</span>
                  </button>
                );
              })}

              <div className="pt-3 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-sm font-semibold cursor-pointer"
                >
                  닫기
                </button>
                <button
                  type="submit"
                  disabled={selectedKeywords.length === 0}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-40 cursor-pointer"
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
        <div className="p-10 text-center text-sm text-gray-500">
          채팅방을 불러오는 중...
        </div>
      }
    >
      <ChatRoomInner />
    </Suspense>
  );
}
