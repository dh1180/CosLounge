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
      <div className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200 dark:border-zinc-800 p-10 text-center">
        <p className="font-bold text-base">해당 팀코 모집글을 찾을 수 없습니다.</p>
        <Link
          href="/team"
          className="inline-block mt-4 px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-bold"
        >
          팀코 보드로 돌아가기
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
          className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-500 hover:text-violet-600"
        >
          <ArrowLeft className="w-4 h-4" />
          팀코 구인 목록으로
        </Link>
        <ReportButton targetLabel={post.title} />
      </div>

      {isLocked ? (
        <MembersOnlyLockCard label="작성자가 로그인 회원 전용으로 설정한 팀코 모집글입니다" />
      ) : (
        <>
          {/* Hero Header Card */}
          <div className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800 overflow-hidden shadow-xs">
            <div className={`h-3 bg-gradient-to-r ${post.bannerGradient}`} />
            <div className="p-6 sm:p-7">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-3 py-1 rounded-full bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 text-xs font-extrabold">
                    {post.genre}
                  </span>
                  {linkedEvent && (
                    <span className="px-3 py-1 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 text-xs font-bold border border-rose-200 dark:border-rose-800">
                      🎪 {linkedEvent.title}
                    </span>
                  )}
                  <span className="px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold">
                    {post.ageLimit === "adult_only" ? "성인 한정" : "연령 무관"}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-50 hover:bg-violet-100 dark:bg-violet-950/70 text-violet-700 dark:text-violet-300 text-xs font-extrabold transition-colors cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  X 공유용 모집표 이미지 생성
                </button>
              </div>

              <h1 className="text-xl sm:text-2xl font-extrabold mt-4 leading-snug">
                {post.title}
              </h1>

              <div className="flex items-center gap-5 mt-3 text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 flex-wrap">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-violet-500" />
                  {post.targetDate}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-rose-500" />
                  {post.region}
                </span>
              </div>

              <p className="mt-5 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line bg-zinc-50 dark:bg-zinc-900/60 p-4 rounded-2xl">
                {post.description}
              </p>

              <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-4 flex-wrap">
                {author && <UserInlineCard user={author} />}

                {post.openChatUrl && (
                  <a
                    href={post.openChatUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs font-bold"
                  >
                    외부 오픈채팅 병기 링크 <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Character Slot Board */}
          <div className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-lg font-extrabold">
                  캐릭터 · 스태프 슬롯 현황 (남은 공석 {openCount}자리)
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  원하는 공석의 &lsquo;지원하기&rsquo;를 누르면 1:1 채팅으로 간편 지원서가 전달됩니다. (모집장 상태 변경 버튼으로 실시간 마감도 체험해 보세요!)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {post.slots.map((slot) => {
                const roleBadge =
                  slot.roleType === "photographer"
                    ? "📸 사진사"
                    : slot.roleType === "supporter"
                    ? "🎒 서포터"
                    : "🎭 코스어";
                return (
                  <div
                    key={slot.id}
                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${
                      slot.status === "open"
                        ? "border-violet-300 bg-violet-50/40 dark:border-violet-800 dark:bg-violet-950/25"
                        : slot.status === "pending"
                        ? "border-amber-300 bg-amber-50/40 dark:border-amber-800 dark:bg-amber-950/20"
                        : "border-zinc-200 bg-zinc-50/70 dark:border-zinc-800 dark:bg-zinc-900/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                          {roleBadge}
                        </span>
                        <h3 className="font-extrabold text-base mt-0.5">
                          {slot.characterName}
                        </h3>
                        {slot.note && (
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                            {slot.note}
                          </p>
                        )}
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-extrabold shrink-0 ${
                          slot.status === "open"
                            ? "bg-violet-600 text-white"
                            : slot.status === "pending"
                            ? "bg-amber-500 text-white"
                            : "bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                        }`}
                      >
                        {slot.status === "open"
                          ? "공석 · 모집중"
                          : slot.status === "pending"
                          ? "조율중"
                          : "모집 확정"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-200/60 dark:border-zinc-800/80">
                      <button
                        type="button"
                        onClick={() => cycleSlotStatus(post.id, slot.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-500 hover:text-violet-600 cursor-pointer"
                        title="모집장 권한으로 공석/조율중/확정 상태를 전환합니다"
                      >
                        <RefreshCw className="w-3 h-3" />
                        상태 전환(모집장용)
                      </button>

                      {slot.status === "filled" ? (
                        slot.matchedHandle ? (
                          <Link
                            href={`/@${slot.matchedHandle}`}
                            className="text-xs font-bold text-violet-600 dark:text-violet-400 hover:underline"
                          >
                            참여: @{slot.matchedHandle}
                          </Link>
                        ) : (
                          <span className="text-xs text-zinc-400">참여자 확정됨</span>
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
                              presetRoleOrOption: `${slot.characterName} (${roleBadge}) 지원`,
                              openChatUrl: post.openChatUrl,
                            })
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold cursor-pointer"
                        >
                          <Send className="w-3 h-3" />이 슬롯 지원하기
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
