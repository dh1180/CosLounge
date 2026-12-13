"use client";

import { SaveButton } from "@/components/SaveButton";

import React, { use, useState } from "react";
import { TeamCover } from "@/components/TeamCard";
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
    currentUser,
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
      <div className="cm-panel p-12 text-center">
        <p className="font-bold text-base">해당 팀코 모집글을 찾을 수 없습니다.</p>
        <Link
          href="/team"
          className="inline-block mt-4 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--surface)] text-sm font-semibold"
        >
          목록으로 돌아가기
        </Link>
      </div>
    );
  }

  const author = getUserByHandle(post.authorHandle);
  const linkedEvent = events.find((e) => e.id === post.eventId);
  const isLocked = post.visibility === "members_only" && !isLoggedIn;
  const canManage = currentUser?.handle === post.authorHandle;
  const openCount = post.slots.filter((s) => s.status === "open").length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/team"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--sub)] hover:text-[var(--ink)]"
        >
          <ArrowLeft className="w-4 h-4" />
          팀코 목록
        </Link>
        {!isLocked && (
          <div className="flex items-center gap-2">
            <SaveButton item={"team:" + post.id} title={post.title} />
            {!canManage && <ReportButton targetLabel={post.title} />}
          </div>
        )}
      </div>

      {isLocked ? (
        <MembersOnlyLockCard label="작성자가 로그인 회원 전용으로 설정한 팀코 모집글입니다" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 Cols: Description + Structured Slot List */}
          <div className="lg:col-span-8 space-y-5">
            <div className="cm-panel p-6 sm:p-7">
              <div className="detail-cover"><TeamCover post={post} /></div>
              <div className="flex items-center gap-2 flex-wrap text-[13px] font-semibold">
                <span className="px-2.5 py-0.5 rounded-md bg-[var(--wash)] text-[var(--accent)] font-bold">
                  {post.genre}
                </span>
                {linkedEvent && (
                  <span className="text-[var(--ink)]">
                    {linkedEvent.shortName}
                  </span>
                )}
                <span className="text-[var(--line-strong)]">·</span>
                <span className="text-[var(--sub)]">
                  {post.ageLimit === "adult_only" ? "성인 한정" : "연령 무관"}
                </span>
              </div>

              <h1 className="text-2xl font-bold text-[var(--ink)] mt-3 leading-snug tracking-tight">
                {post.title}
              </h1>

              <p className="mt-5 text-[15px] text-[var(--ink)] leading-relaxed whitespace-pre-line">
                {post.description}
              </p>
            </div>

            {/* Structured Slot Table (Crepe-style clean rows) */}
            <div className="cm-panel overflow-hidden">
              <div className="px-6 py-4 border-b border-[var(--line)] flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[var(--ink)]">
                    모집 슬롯 현황
                  </h2>
                  <p className="text-xs text-[var(--sub)] mt-0.5">
                    {canManage ? "상태 변경을 누르면 공석 → 조율 중 → 확정 순서로 바뀝니다." : "공석에 지원하면 1:1 채팅방으로 지원서가 전달됩니다."}
                  </p>
                </div>
                <span className="tnum text-xs font-bold px-2.5 py-1 rounded-md bg-[var(--wash)] text-[var(--accent)]">
                  남은 공석 {openCount} / {post.slots.length}
                </span>
              </div>

              <div className="divide-y divide-[var(--line)]">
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
                      className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              slot.status === "open"
                                ? "bg-[var(--accent)]"
                                : slot.status === "pending"
                                ? "bg-[var(--sub)]"
                                : "bg-[var(--muted)]/40"
                            }`}
                          />
                          <span
                            className={`font-bold text-[15px] ${
                              slot.status === "filled"
                                ? "text-[var(--muted)] line-through"
                                : "text-[var(--ink)]"
                            }`}
                          >
                            {slot.characterName}
                          </span>
                          <span className="text-xs font-medium px-2 py-0.5 rounded bg-[var(--quiet)] text-[var(--sub)]">
                            {roleLabel}
                          </span>
                        </div>
                        {slot.note && (
                          <p className="text-[13px] text-[var(--sub)] mt-1 pl-4">
                            {slot.note}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-3 shrink-0 pl-4 sm:pl-0">
                        {canManage && (
                        <button
                          type="button"
                          onClick={() => cycleSlotStatus(post.id, slot.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                          title="모집장 권한으로 공석/조율중/확정 상태를 변경합니다"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          상태 변경
                        </button>
                        )}

                        {slot.status === "filled" ? (
                          slot.matchedHandle ? (
                            <Link
                              href={`/@${slot.matchedHandle}`}
                              className="text-xs font-semibold text-[var(--sub)] hover:text-[var(--accent)]"
                            >
                              확정 · @{slot.matchedHandle}
                            </Link>
                          ) : (
                            <span className="text-xs text-[var(--muted)]">
                              확정됨
                            </span>
                          )
                        ) : slot.status === "pending" || canManage ? (
                          <span className="text-sm font-semibold text-[var(--accent)]">
                            {slot.status === "pending" ? "조율 중" : "공석"}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              openApplicationModal({
                                contextType: "team",
                                contextTitle: `[팀코 지원] ${post.title}`,
                                contextLink: `/team/${post.id}`,
                                partnerHandle: post.authorHandle,
                                schedule: post.targetDate,
                                presetRoleOrOption: `${slot.characterName} (${roleLabel}) 지원`,
                                openChatUrl: post.openChatUrl,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-xs font-semibold transition-colors"
                          >
                            <Send className="w-3 h-3" />
                            지원하기
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 4 Cols Sticky Summary Sidebar */}
          <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
            <div className="cm-panel p-5 space-y-4">
              <div className="space-y-2.5 text-sm">
                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-[var(--muted)] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs text-[var(--muted)] block">
                      일정
                    </span>
                    <span className="tnum font-semibold text-[var(--ink)]">
                      {post.targetDate}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[var(--muted)] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs text-[var(--muted)] block">
                      장소
                    </span>
                    <span className="font-semibold text-[var(--ink)]">
                      {post.region}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--line)] space-y-2">
                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                  X 공유용 모집표 이미지 저장
                </button>

                {post.openChatUrl && (
                  <a
                    href={post.openChatUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--line-strong)] hover:bg-[var(--quiet)] text-sm font-semibold text-[var(--ink)] transition-colors"
                  >
                    카카오 오픈채팅 열기
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>

            {author && (
              <div className="cm-panel p-5 space-y-2.5">
                <span className="text-xs font-semibold text-[var(--muted)] block">
                  모집장
                </span>
                <UserInlineCard user={author} />
              </div>
            )}
          </aside>
        </div>
      )}

      {shareOpen && (
        <ShareCardModal
          post={post}
          event={linkedEvent}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}
