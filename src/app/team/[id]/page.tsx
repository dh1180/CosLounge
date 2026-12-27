"use client";

import { SaveButton } from "@/components/SaveButton";

import React, { use, useState } from "react";
import { TeamCover } from "@/components/TeamCard";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Check,
  ExternalLink,
  MapPin,
  Pencil,
  RefreshCw,
  Send,
  Share2,
  Trash2,
  UserPlus,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import {
  MembersOnlyLockCard,
  ReportButton,
  UserInlineCard,
} from "@/components/UserBadges";
import { ShareCardModal } from "@/components/ShareCardModal";
import { EditTeamPostModal } from "@/components/EditTeamPostModal";
import { MentionText } from "@/components/MentionText";
import { canApplyToTeam } from "@/lib/team-eligibility";

export default function TeamDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const {
    isHydrating,
    isLoggedIn,
    isBlocked,
    currentUser,
    teamPosts,
    endedTeamPosts,
    events,
    getUserByHandle,
    cycleSlotStatus,
    updateTeamSlot,
    deleteTeamPost,
    openApplicationModal,
  } = useCosMeet();

  const [shareOpen, setShareOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [assigningSlotId, setAssigningSlotId] = useState<string | null>(null);
  const [assignHandleInput, setAssignHandleInput] = useState("");
  const [savingSlot, setSavingSlot] = useState(false);

  const active = teamPosts.find((p) => p.id === id);
  const post = active ?? endedTeamPosts.find((p) => p.id === id);

  if (!post && isHydrating) {
    return (
      <div className="cm-panel p-12 text-center text-sm text-[var(--sub)]">
        팀코 모집글을 불러오는 중입니다...
      </div>
    );
  }

  if (!post || isBlocked(post.authorHandle)) {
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
  const needsProfile = isLoggedIn && (!currentUser || currentUser.onboardingCompleted === false);
  const eligible = !needsProfile && canApplyToTeam(post.ageLimit, currentUser?.ageGroup, currentUser?.onboardingCompleted);
  const openCount = post.slots.filter((s) => s.status === "open").length;

  return (
    <div className="team-detail space-y-6">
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
            {canManage ? (
              <>
                <button
                  type="button"
                  onClick={() => setEditOpen(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--line-strong)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--ink)]"
                >
                  <Pencil className="w-3.5 h-3.5 text-[var(--accent)]" />
                  수정
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={async () => {
                    if (!window.confirm("이 팀코 모집글을 삭제하시겠습니까?")) {
                      return;
                    }
                    setDeleting(true);
                    const ok = await deleteTeamPost(post.id);
                    setDeleting(false);
                    if (ok) router.push("/team");
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--line)] hover:border-[var(--accent)] hover:text-[var(--accent)] text-xs font-semibold text-[var(--sub)] disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  삭제
                </button>
              </>
            ) : (
              <ReportButton
                targetType="team"
                targetId={post.id}
                targetHandle={post.authorHandle}
                targetLabel={post.title}
              />
            )}
          </div>
        )}
      </div>

      {isLocked ? (
        <MembersOnlyLockCard label="작성자가 로그인 회원 전용으로 설정한 팀코 모집글입니다" />
      ) : !active ? (
        <div className="cm-panel p-8 text-center">
          <h1 className="font-bold">일정이 끝난 팀코예요.</h1>
          <p className="mt-2 text-sm text-[var(--sub)]">{post.targetDate} · {post.title}</p>
          {canManage && <p className="mt-2 text-sm">일정을 오늘 이후로 수정하면 모집 목록에 다시 표시돼요.</p>}
          <Link href="/team" className="mt-4 inline-block font-semibold text-[var(--accent)]">다른 팀코 보기</Link>
        </div>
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
                <MentionText text={post.description} />
              </p>
            </div>

            {/* Structured Slot Table (Crepe-style clean rows) */}
            <div className="cm-panel overflow-hidden">
              <div className="slots-heading px-6 py-4 border-b border-[var(--line)] flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[var(--ink)]">
                    모집 현황
                  </h2>
                  <p className="text-xs text-[var(--sub)] mt-0.5">
                    {canManage ? "상태 변경을 누르면 공석 → 조율 중 → 확정 순서로 바뀝니다." : "공석에 지원하면 1:1 채팅방으로 지원서가 전달됩니다."}
                  </p>
                </div>
                <span className="tnum text-xs font-bold px-2.5 py-1 rounded-md bg-[var(--wash)] text-[var(--accent)]">
                  공석 {openCount} / {post.slots.length}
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

                      <div className="flex items-center gap-2.5 flex-wrap shrink-0 pl-4 sm:pl-0">
                        {canManage && (
                          <>
                            <button
                              type="button"
                              disabled={savingSlot}
                              onClick={async () => {
                                setSavingSlot(true);
                                try { await cycleSlotStatus(post.id, slot.id); }
                                finally { setSavingSlot(false); }
                              }}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                              title="모집장 권한으로 공석/조율중/확정 상태를 변경합니다"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              상태 변경
                            </button>
                            {assigningSlotId === slot.id ? (
                              <form
                                onSubmit={async (e) => {
                                  e.preventDefault();
                                  if (savingSlot) return;
                                  setSavingSlot(true);
                                  const saved = await updateTeamSlot(post.id, slot.id, {
                                    status: "filled",
                                    matchedHandle:
                                      assignHandleInput.trim() || null,
                                  });
                                  setSavingSlot(false);
                                  if (!saved) return;
                                  setAssigningSlotId(null);
                                  setAssignHandleInput("");
                                }}
                                className="inline-flex items-center gap-1"
                              >
                                <input
                                  type="text"
                                  disabled={savingSlot}
                                  value={assignHandleInput}
                                  onChange={(e) =>
                                    setAssignHandleInput(e.target.value)
                                  }
                                  placeholder="@아이디"
                                  className="w-28 rounded-md border border-[var(--line-strong)] bg-[var(--surface)] px-2 py-1 text-xs"
                                  autoFocus
                                />
                                <button
                                  type="submit"
                                  disabled={savingSlot}
                                  aria-label="확정자 저장"
                                  className="p-1 rounded-md bg-[var(--accent)] text-white"
                                >
                                  <Check className="w-3 h-3" />
                                </button>
                              </form>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setAssigningSlotId(slot.id);
                                  setAssignHandleInput(
                                    slot.matchedHandle
                                      ? `@${slot.matchedHandle}`
                                      : ""
                                  );
                                }}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--muted)] hover:text-[var(--accent)]"
                                title="확정된 팀원의 @아이디를 연결합니다"
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                                @지정
                              </button>
                            )}
                          </>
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
                        ) : isLoggedIn && !post.authorHandle ? (
                          <span className="text-xs text-[var(--muted)]">작성자 확인 불가</span>
                        ) : isLoggedIn && !eligible ? (
                          needsProfile ? (
                            <Link href={`/onboarding?next=/team/${post.id}`} className="text-xs font-semibold text-[var(--accent)] underline">
                              프로필 설정 후 지원
                            </Link>
                          ) : (
                            <span className="text-xs font-semibold text-[var(--sub)]">성인만 지원 가능</span>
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

                {post.openChatUrl && (eligible || canManage) && (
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

      {active && shareOpen && (
        <ShareCardModal
          post={post}
          event={linkedEvent}
          onClose={() => setShareOpen(false)}
        />
      )}

      {editOpen && (
        <EditTeamPostModal post={post} onClose={() => setEditOpen(false)} />
      )}
    </div>
  );
}
