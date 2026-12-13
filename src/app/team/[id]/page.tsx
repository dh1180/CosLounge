"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  MapPin,
  RefreshCw,
  Send,
  Share2,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import {
  MembersOnlyLockCard,
  ReportButton,
  UserInlineCard,
} from "@/components/UserBadges";
import { ShareCardModal } from "@/components/ShareCardModal";

export default function TeamDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const {
    isLoggedIn,
    teamPosts,
    events,
    getUserByHandle,
    cycleSlotStatus,
    openApplicationModal,
  } = useCosMeet();

  const [shareOpen, setShareOpen] = useState(false);

  const post = teamPosts.find((p) => p.id === id);

  if (!post) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-10 text-center">
        <p className="font-bold text-base">해당 팀코 모집글을 찾을 수 없습니다.</p>
        <Link
          href="/team"
          className="inline-block mt-4 px-4 py-2.5 rounded-xl bg-gray-900 text-white text-sm font-semibold"
        >
          목록으로 돌아가기
        </Link>
      </div>
    );
  }

  const author = getUserByHandle(post.authorHandle);
  const linkedEvent = events.find((e) => e.id === post.eventId);
  const isLocked = post.visibility === "members_only" && !isLoggedIn;
  const openCount = post.slots.filter((s) => s.status === "open").length;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/team"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 dark:text-gray-400 hover:text-gray-950 dark:hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          팀코 구인 목록
        </Link>
        <ReportButton targetLabel={post.title} />
      </div>

      {isLocked ? (
        <MembersOnlyLockCard label="작성자가 로그인 회원 전용으로 설정한 팀코 모집글입니다" />
      ) : (
        <>
          <div className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-6 sm:p-8">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap text-sm font-semibold">
                <span className="text-indigo-600 dark:text-indigo-400">
                  {post.genre}
                </span>
                {linkedEvent && (
                  <>
                    <span className="text-gray-300 dark:text-gray-700">·</span>
                    <span className="text-gray-800 dark:text-gray-200">
                      {linkedEvent.title}
                    </span>
                  </>
                )}
                <span className="text-gray-300 dark:text-gray-700">·</span>
                <span className="text-gray-600 dark:text-gray-400">
                  {post.ageLimit === "adult_only" ? "성인 한정" : "연령 무관"}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-sm font-semibold cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                모집표 이미지 저장
              </button>
            </div>

            <h1 className="text-2xl font-bold text-gray-950 dark:text-white mt-4 leading-snug">
              {post.title}
            </h1>

            <div className="flex items-center gap-5 mt-4 text-sm text-gray-600 dark:text-gray-400 flex-wrap">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-gray-400" />
                {post.targetDate}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-gray-400" />
                {post.region}
              </span>
            </div>

            <p className="mt-6 text-[15px] text-gray-800 dark:text-gray-200 leading-relaxed whitespace-pre-line bg-gray-50 dark:bg-[#111318] p-5 rounded-xl border border-gray-100 dark:border-gray-800">
              {post.description}
            </p>

            <div className="mt-6 pt-5 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-4 flex-wrap">
              {author && <UserInlineCard user={author} />}

              {post.openChatUrl && (
                <a
                  href={post.openChatUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-700 text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  카카오 오픈채팅 <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-6 sm:p-8">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-gray-950 dark:text-white">
                모집 슬롯 현황 (남은 공석 {openCount}자리)
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                원하는 공석에 지원하면 1:1 채팅방으로 지원서가 전송됩니다.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {post.slots.map((slot) => {
                const roleLabel =
                  slot.roleType === "photographer"
                    ? "사진사"
                    : slot.roleType === "supporter"
                    ? "서포터"
                    : "코스어";
                return (
                  <div
                    key={slot.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-4 ${
                      slot.status === "open"
                        ? "border-indigo-200 dark:border-indigo-900 bg-white dark:bg-[#111318]"
                        : slot.status === "pending"
                        ? "border-amber-200 dark:border-amber-900 bg-amber-50/40 dark:bg-amber-950/20"
                        : "border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-xs font-semibold text-gray-500">
                          {roleLabel}
                        </span>
                        <h3 className="font-bold text-base text-gray-950 dark:text-white mt-0.5">
                          {slot.characterName}
                        </h3>
                        {slot.note && (
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                            {slot.note}
                          </p>
                        )}
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 ${
                          slot.status === "open"
                            ? "bg-indigo-600 text-white"
                            : slot.status === "pending"
                            ? "bg-amber-500 text-white"
                            : "bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                        }`}
                      >
                        {slot.status === "open"
                          ? "공석"
                          : slot.status === "pending"
                          ? "조율중"
                          : "확정"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
                      <button
                        type="button"
                        onClick={() => cycleSlotStatus(post.id, slot.id)}
                        className="inline-flex items-center gap-1 text-[13px] font-medium text-gray-500 hover:text-indigo-600 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        상태 변경
                      </button>

                      {slot.status === "filled" ? (
                        slot.matchedHandle ? (
                          <Link
                            href={`/@${slot.matchedHandle}`}
                            className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                          >
                            @{slot.matchedHandle}
                          </Link>
                        ) : (
                          <span className="text-sm text-gray-400">확정됨</span>
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            openApplicationModal({
                              contextType: "team",
                              contextTitle: `[팀코 지원] ${post.title}`,
                              contextLink: `/team/${post.id}`,
                              partnerHandle: post.authorHandle,
                              presetRoleOrOption: `${slot.characterName} (${roleLabel}) 지원`,
                              openChatUrl: post.openChatUrl,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gray-900 hover:bg-gray-800 dark:bg-indigo-600 text-white text-[13px] font-semibold cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          지원하기
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {shareOpen && (
            <ShareCardModal
              post={post}
              event={linkedEvent}
              onClose={() => setShareOpen(false)}
            />
          )}
        </>
      )}
    </div>
  );
}
