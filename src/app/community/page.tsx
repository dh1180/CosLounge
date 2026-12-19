"use client";

import { BoardHeading } from "@/components/BoardHeading";
import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Check,
  Globe,
  Hash,
  Heart,
  ImagePlus,
  Lock,
  MessageCircle,
  Pencil,
  Repeat2,
  Send,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { useDraftSubmit } from "@/context/useDraftSubmit";
import { COMMENT_LIMIT, communityHref, remaining, threadView } from "@/lib/conversations";
import { IMAGE_ACCEPT, imageFileError } from "@/lib/media-limits";
import { CommunityBoardType, ROLE_LABEL_MAP, VisibilityMode } from "@/lib/types";
import {
  MembersOnlyLockCard,
  ReportButton,
  UserAvatar,
  XVerifiedBadge,
} from "@/components/UserBadges";
import { ImageLightbox, LightboxItem } from "@/components/ImageLightbox";
import { MentionText } from "@/components/MentionText";
import {
  communityDisplay,
  communityDraft,
  tagKey,
  trendingCommunityTags,
} from "@/lib/community-tags";

const FEED_TABS: { key: "all" | CommunityBoardType; label: string }[] = [
  { key: "all", label: "추천" },
  { key: "gallery", label: "코스 사진" },
  { key: "tips", label: "질문 · 팁" },
  { key: "review", label: "행사 후기" },
  { key: "free", label: "자유" },
];

// Older browsers need a measured height when text wraps or a collapsed
// editor becomes visible. Native field sizing handles this on newer ones.
function usePostField(value: string, postId?: string | null) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const field = ref.current;
    if (!field || CSS.supports("field-sizing", "content")) return;

    let width = 0;
    function fit(el: HTMLTextAreaElement) {
      width = el.clientWidth;
      if (!width) return;
      const border = el.offsetHeight - el.clientHeight;
      const top = el.scrollTop;
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight + border}px`;
      el.scrollTop = top;
    }
    fit(field);
    const observer = new ResizeObserver(() => {
      if (field.clientWidth !== width) fit(field);
    });
    observer.observe(field);
    return () => observer.disconnect();
  }, [value, postId]);
  return ref;
}

export default function CommunityPage() {
  const { currentUser } = useCosMeet();
  return <CommunityFeed key={currentUser?.id ?? "guest"} />;
}

function CommunityFeed() {
  const [writing, setWriting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const {
    isLoggedIn,
    isBlocked,
    currentUser,
    setLoginModalOpen,
    users,
    communityPosts,
    getUserByHandle,
    createCommunityPost,
    updateCommunityPost,
    deleteCommunityPost,
    toggleCommunityLike,
    toggleCommunityRepost,
    saved,
    toggleSaved,
    addCommunityComment,
    loadComments,
    deleteCommunityComment,
    showToast,
  } = useCosMeet();

  const [boardFilter, setBoardFilter] = useState<"all" | CommunityBoardType>(
    "all"
  );
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [openThreadId, setOpenThreadId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [editBoard, setEditBoard] = useState<CommunityBoardType>("free");
  const [editVisibility, setEditVisibility] = useState<VisibilityMode>("public");

  // Inline X-style Composer state
  const [composerText, setComposerText] = useState("");
  const composer = usePostField(composerText);
  const editor = usePostField(editContent, editingPostId);
  const [composerBoard, setComposerBoard] =
    useState<CommunityBoardType>("gallery");
  const [composerVisibility, setComposerVisibility] =
    useState<VisibilityMode>("public");
  const [attachedImages, setAttachedImages] = useState<string[]>([]);
  const [readingFiles, setReadingFiles] = useState(false);
  const publishing = useDraftSubmit();
  const replying = useDraftSubmit();
  const [savingEdit, setSavingEdit] = useState(false);
  const findThread = React.useEffectEvent((id: string) => loadComments(id));
  React.useEffect(() => {
    if (openThreadId) void findThread(openThreadId);
  }, [openThreadId]);

  // Browser fragment navigation may run before the authenticated feed loads.
  const scrolled = useRef("");
  React.useEffect(() => {
    const hash = window.location.hash;
    if (!hash || scrolled.current === hash) return;
    const target = document.getElementById(hash.slice(1));
    if (target) {
      target.scrollIntoView({ block: "center" });
      scrolled.current = hash;
    }
  }, [communityPosts]);

  // Lightbox state
  const [lightboxItems, setLightboxItems] = useState<LightboxItem[]>([]);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const posts = useMemo(
    () => communityPosts.map((post) => ({ ...post, ...communityDisplay(post) })),
    [communityPosts]
  );
  const visiblePosts = posts.filter((post) => !isBlocked(post.authorHandle));
  const trendingTags = trendingCommunityTags(
    visiblePosts.filter((post) => isLoggedIn || post.visibility !== "members_only")
  );
  const isActiveTag = (tag: string) => activeTag !== null && tagKey(activeTag) === tagKey(tag);
  const toggleTag = (tag: string) => setActiveTag(isActiveTag(tag) ? null : tag);

  const filteredPosts = visiblePosts.filter((p) => {
    if (!isLoggedIn && p.visibility === "members_only" && activeTag) return false;
    if (boardFilter !== "all" && p.board !== boardFilter) return false;
    if (activeTag && !p.tags.some(isActiveTag)) return false;
    return true;
  });

  const starters: [CommunityBoardType, string, string][] = [
    ["free", "이번 행사 플랜", "이번에 준비 중인 캐릭터는 "],
    ["tips", "준비물 질문", "행사 갈 때 꼭 챙기는 준비물이 있나요? 저는 "],
    ["review", "행사 후기", "이번 행사에서 가장 기억에 남았던 순간은 "],
    ["gallery", "사진 소개", "이번 촬영에서 가장 신경 쓴 부분은 "],
    ["free", "첫인사", "반가워요! 제가 요즘 빠진 작품은 "],
  ];
  const suggestions = starters.filter(([key]) => boardFilter === "all" || boardFilter === key);

  function startDraft(board: CommunityBoardType, opening: string) {
    if (!isLoggedIn) return setLoginModalOpen(true);
    if (composerText || attachedImages.length) return;
    setComposerBoard(board);
    setComposerText(opening);
    setWriting(true);
    requestAnimationFrame(() => {
      const field = composer.current;
      field?.focus();
      field?.setSelectionRange(opening.length, opening.length);
      field?.scrollIntoView({ block: "center" });
    });
  }

  const handleAttachFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(
      0,
      4 - attachedImages.length
    );
    e.target.value = "";
    const error = files.map(imageFileError).find(Boolean);
    if (error) return showToast(error);
    setReadingFiles(true);
    try {
      const images = await Promise.all(files.map((file) => new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject();
        reader.onerror = reader.onabort = () => reject();
        reader.readAsDataURL(file);
      })));
      setAttachedImages((prev) => [...prev, ...images].slice(0, 4));
    } catch {
      showToast("사진을 읽을 수 없어요. 파일을 다시 선택해 주세요.");
    } finally {
      setReadingFiles(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn) {
      setLoginModalOpen(true);
      return;
    }
    const draft = communityDraft(composerText);
    if (!draft.content && attachedImages.length === 0) return;

    if (readingFiles) return;
    const success = await publishing.submit(
      [currentUser?.id, composerText, composerBoard, composerVisibility, attachedImages],
      (id) => createCommunityPost({
        id, board: composerBoard, ...draft, imageUrls: attachedImages, visibility: composerVisibility,
      })
    );
    if (!success) return;
    setBoardFilter((board) => board === "all" ? board : composerBoard);
    setActiveTag(null);
    setWriting(false);
    setComposerText("");
    setAttachedImages([]);
  };

  const openPostMediaLightbox = (
    images: string[],
    clickedIndex: number,
    title: string
  ) => {
    setLightboxItems(
      images.map((url) => ({
        imageUrl: url,
        title,
      }))
    );
    setLightboxIdx(clickedIndex);
  };

  return (
    <div className="community-layout grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="feed-head lg:col-span-12">
        <BoardHeading art="atrium"><h1 className="page-heading">커뮤니티</h1></BoardHeading>
        <button type="button" aria-controls="feed-composer" aria-expanded={writing}
          onClick={() => {
            if (!isLoggedIn) return setLoginModalOpen(true);
            setWriting(!writing);
            if (!writing) requestAnimationFrame(() => composer.current?.focus());
          }}>
          {writing ? <X size={16} /> : <Pencil size={15} />}
          {writing ? "접기" : composerText || attachedImages.length ? "이어쓰기" : "글쓰기"}
        </button>
      </div>
      <section className="lg:col-span-8 cm-panel overflow-hidden">
        {/* Sticky Underline Feed Tabs */}
        <div className="feed-tabs border-b border-[var(--line)] px-4 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-5">
            {FEED_TABS.map((tab) => {
              const active = boardFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setBoardFilter(tab.key);
                    if (tab.key !== "all" && !composerText && !attachedImages.length) setComposerBoard(tab.key);
                  }}
                  aria-pressed={active}
                  className={`py-4 text-[15px] border-b-2 transition-colors shrink-0 ${
                    active
                      ? "border-[var(--ink)] text-[var(--ink)] font-bold"
                      : "border-transparent text-[var(--sub)] hover:text-[var(--ink)] font-medium"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTag && (
            <button
              type="button"
              onClick={() => setActiveTag(null)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--wash)] text-[var(--accent)] text-xs font-bold shrink-0"
            >
              <span className="max-w-40 truncate">#{activeTag}</span>
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {!composerText && !attachedImages.length && !activeTag && filteredPosts.length < 5 && (
          <div className="border-b border-[var(--line)] bg-[var(--wash)] px-4 py-4 sm:px-5">
            <h2 className="text-[15px] font-bold">어떤 이야기로 시작할까요?</h2>
            <p className="mt-1 text-[13px] text-[var(--sub)]">주제를 고르면 첫 문장을 넣어드려요. 자유롭게 고쳐 쓰세요.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {suggestions.map(([board, label, opening]) => (
                <button type="button" key={label} onClick={() => startDraft(board, opening)}
                  className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-[13px] font-semibold hover:border-[var(--accent)] hover:text-[var(--accent)]">
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Inline X-Style Composer */}
        <form
          id="feed-composer" data-writing={writing}
          onSubmit={handlePublish}
          className="p-4 sm:p-5 border-b border-[var(--line)] flex items-start gap-3"
        >
          <UserAvatar
            nickname={currentUser?.nickname || "게스트"}
            avatarUrl={currentUser?.avatarUrl}
            size="md"
          />

          <fieldset className="flex-1 min-w-0" disabled={publishing.busy} aria-busy={publishing.busy}>
            <textarea
              ref={composer}
              aria-label="새 게시글"
              rows={6}
              value={composerText}
              onChange={(e) => setComposerText(e.target.value)}
              onFocus={() => {
                if (!isLoggedIn) setLoginModalOpen(true);
              }}
              placeholder="코스 사진이나 행사 이야기를 나눠보세요. #태그도 쓸 수 있어요."
              className="post-field"
            />

            {/* Attached Multi-Photo Preview Grid */}
            {attachedImages.length > 0 && (
              <div
                className="mt-3 flex items-start gap-2"
              >
                {attachedImages.map((src, idx) => (
                  <div
                    key={idx}
                    className="relative aspect-square w-24 min-w-0 rounded-xl overflow-hidden border border-[var(--line)] bg-[var(--quiet)]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`첨부 이미지 ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setAttachedImages((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label="이미지 제거"
                      className="absolute top-1 right-1 p-1.5 rounded-full bg-black/70 text-white hover:bg-black"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Composer Toolbar */}
            <div className="feed-tools mt-3 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={IMAGE_ACCEPT}
                  multiple
                  onChange={handleAttachFiles}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={readingFiles || attachedImages.length >= 4}
                  title="사진 첨부 (최대 4장)"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-[var(--wash)] text-[var(--accent)] text-xs font-semibold disabled:opacity-40 transition-colors"
                >
                  <ImagePlus className="w-4 h-4" />
                  사진
                </button>

                <select
                  aria-label="게시판 선택" value={composerBoard}
                  onChange={(e) =>
                    setComposerBoard(e.target.value as CommunityBoardType)
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--quiet)] text-xs font-semibold text-[var(--sub)]"
                >
                  <option value="gallery">코스 사진</option>
                  <option value="tips">질문 · 팁</option>
                  <option value="review">행사 후기</option>
                  <option value="free">자유</option>
                </select>

                <button
                  type="button"
                  onClick={() =>
                    setComposerVisibility((prev) =>
                      prev === "public" ? "members_only" : "public"
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--quiet)] text-xs font-semibold text-[var(--sub)] hover:text-[var(--ink)]"
                >
                  {composerVisibility === "public" ? (
                    <>
                      <Globe className="w-3.5 h-3.5" /> 전체 공개
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" /> 회원만
                    </>
                  )}
                </button>
              </div>

              <button
                type="submit"
                disabled={readingFiles || (!composerText.trim() && attachedImages.length === 0)}
                className="px-4 py-1.5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-white text-[13px] font-bold transition-colors"
              >
                {publishing.busy ? "저장 중…" : readingFiles ? "사진 준비 중…" : "게시하기"}
              </button>
            </div>
          </fieldset>
        </form>

        {/* Continuous Timeline Feed */}
        <div className="divide-y divide-[var(--line)]">
          {filteredPosts.length === 0 ? (
            <div className="p-12 text-center text-sm text-[var(--sub)]">
              {activeTag ? (
                <button type="button" onClick={() => setActiveTag(null)}>#{activeTag} 글이 없어요. 태그 필터 해제하기</button>
              ) : (
                <Link href="/promo" className="font-semibold text-[var(--accent)]">같은 작품을 좋아하는 친구 찾기 →</Link>
              )}
            </div>
          ) : (
            filteredPosts.map((post) => {
              const author = getUserByHandle(post.authorHandle);
              const isLocked = post.visibility === "members_only" && !isLoggedIn;
              const isThreadOpen = openThreadId === post.id;
              const thread = threadView(post, isBlocked);
              const reply = replyDrafts[post.id] ?? "";
              const replyLeft = remaining(reply, COMMENT_LIMIT);
              const mediaList =
                post.imageUrls && post.imageUrls.length > 0
                  ? post.imageUrls
                  : post.imageUrl
                  ? [post.imageUrl]
                  : [];

              if (isLocked) {
                return (
                  <div key={post.id} className="p-4">
                    <MembersOnlyLockCard label="로그인한 회원에게만 공개된 포스트입니다" />
                  </div>
                );
              }

              return (
                <article id={post.id}
                  key={post.id}
                  className="p-4 sm:p-5 hover:bg-[var(--quiet)]/30 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <Link
                      href={`/@${post.authorHandle}`}
                      className="shrink-0 mt-0.5"
                    >
                      <UserAvatar
                        nickname={author?.nickname || post.authorHandle}
                        avatarUrl={author?.avatarUrl}
                        size="md"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      {/* Author Header Line (X-Style) */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                          <Link
                            href={`/@${post.authorHandle}`}
                            className="font-bold text-[14.5px] text-[var(--ink)] hover:underline truncate"
                          >
                            {author?.nickname || post.authorHandle}
                          </Link>
                          {author?.xVerified && (
                            <XVerifiedBadge handle={author.xHandle} />
                          )}
                          <span className="text-xs text-[var(--muted)] truncate">
                            @{post.authorHandle}
                          </span>
                          <span className="text-xs text-[var(--muted)]">
                            · {post.createdAt}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {currentUser?.handle === post.authorHandle ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPostId(post.id);
                                  setEditContent(post.editText);
                                  setEditBoard(post.board);
                                  setEditVisibility(post.visibility);
                                }}
                                title="게시글 수정"
                                aria-label="게시글 수정"
                                disabled={savingEdit}
                                className="p-1 rounded-md text-[var(--muted)] hover:text-[var(--ink)]"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (
                                    window.confirm("이 게시글을 삭제하시겠습니까?")
                                  ) {
                                    deleteCommunityPost(post.id);
                                  }
                                }}
                                title="게시글 삭제"
                                aria-label="게시글 삭제"
                                disabled={savingEdit}
                                className="p-1 rounded-md text-[var(--muted)] hover:text-[var(--accent)]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <ReportButton
                              targetType="community"
                              targetId={post.id}
                              targetHandle={post.authorHandle}
                              targetLabel={post.title}
                            />
                          )}
                        </div>
                      </div>

                      {/* Post Body or Inline Edit Form */}
                      {editingPostId === post.id ? (
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const draft = communityDraft(editContent);
                            if (savingEdit || (!draft.content && !mediaList.length)) return;
                            setSavingEdit(true);
                            const saved = await updateCommunityPost(post.id, {
                              board: editBoard,
                              ...draft,
                              visibility: editVisibility,
                            });
                            setSavingEdit(false);
                            if (saved) setEditingPostId(null);
                          }}
                          className="mt-2 space-y-2.5 rounded-xl bg-[var(--quiet)] p-3 border border-[var(--line)]"
                        >
                          <fieldset disabled={savingEdit} className="space-y-2.5">
                          <textarea
                            ref={editor}
                            aria-label="게시글 내용 수정"
                            rows={6}
                            value={editContent}
                            onChange={(e) => setEditContent(e.target.value)}
                            className="post-field"
                          />
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5">
                              <select
                                aria-label="게시판 수정"
                                value={editBoard}
                                onChange={(e) =>
                                  setEditBoard(
                                    e.target.value as CommunityBoardType
                                  )
                                }
                                className="px-2 py-1 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-xs font-semibold"
                              >
                                <option value="gallery">코스 사진</option>
                                <option value="tips">질문 · 팁</option>
                                <option value="review">행사 후기</option>
                                <option value="free">자유</option>
                              </select>
                              <select
                                aria-label="공개 범위 수정"
                                value={editVisibility}
                                onChange={(e) =>
                                  setEditVisibility(
                                    e.target.value as VisibilityMode
                                  )
                                }
                                className="px-2 py-1 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-xs font-semibold"
                              >
                                <option value="public">전체 공개</option>
                                <option value="members_only">회원만</option>
                              </select>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingPostId(null)}
                                className="px-3 py-1 rounded-lg border border-[var(--line-strong)] text-xs font-semibold"
                              >
                                취소
                              </button>
                              <button
                                type="submit"
                                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[var(--accent)] text-white text-xs font-semibold"
                              >
                                <Check className="w-3.5 h-3.5" />
                                저장
                              </button>
                            </div>
                          </div>
                          </fieldset>
                        </form>
                      ) : (
                        <div className="mt-1.5 space-y-1 empty:hidden">
                          {post.heading && (
                            <p className="font-bold text-[18px] text-[var(--ink)] leading-snug">
                              {post.heading}
                            </p>
                          )}
                          {post.body && (
                            <p className="text-base text-[var(--ink)] leading-7 whitespace-pre-line">
                              <MentionText text={post.body} />
                            </p>
                          )}
                        </div>
                      )}

                      {/* Clickable Hashtags */}
                      {editingPostId !== post.id && post.tags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {post.tags.map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => toggleTag(tag)}
                              className="max-w-full break-all text-left text-[13px] font-medium text-[var(--accent)] hover:underline"
                            >
                              #{tag}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Portrait-Friendly Multi-Photo Media Grid */}
                      {mediaList.length > 0 && (
                        <div
                          className={`mt-3 grid gap-1.5 rounded-2xl overflow-hidden border border-[var(--line)] ${
                            mediaList.length === 1
                              ? "grid-cols-1"
                              : "grid-cols-2"
                          }`}
                        >
                          {mediaList.map((imgUrl, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() =>
                                openPostMediaLightbox(
                                  mediaList,
                                  idx,
                                  post.title
                                )
                              }
                              className={`relative bg-[var(--quiet)] overflow-hidden block w-full ${
                                mediaList.length === 1
                                  ? "max-h-[540px]"
                                  : "aspect-[4/4]"
                              }`}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={imgUrl}
                                loading="lazy"
                                alt={`${post.title} 사진 ${idx + 1}`}
                                className={
                                  mediaList.length === 1
                                    ? "w-full max-h-[540px] object-contain mx-auto hover:scale-[1.01] transition-transform duration-200"
                                    : "w-full h-full object-cover object-[50%_20%] hover:scale-[1.02] transition-transform duration-200"
                                }
                              />
                            </button>
                          ))}
                        </div>
                      )}

                      {/* X-Style Action Bar */}
                      <div className="feed-reactions mt-3 flex items-center justify-between max-w-md text-[var(--muted)]">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenThreadId(isThreadOpen ? null : post.id)
                          }
                          aria-label="댓글" aria-expanded={isThreadOpen}
                          className={`tnum inline-flex items-center gap-1.5 text-xs font-semibold hover:text-[var(--ink)] transition-colors ${
                            isThreadOpen ? "text-[var(--ink)]" : ""
                          }`}
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>{thread.count}</span>
                        </button>

                        <button
                          type="button"
                          aria-label="리포스트" aria-pressed={!!post.repostedByMe}
                          onClick={() => toggleCommunityRepost(post.id)}
                          className={`tnum inline-flex items-center gap-1.5 text-xs font-semibold hover:text-[var(--accent)] transition-colors ${
                            post.repostedByMe ? "text-[var(--accent)]" : ""
                          }`}
                        >
                          <Repeat2 className="w-4 h-4" />
                          <span>{post.repostCount ?? 0}</span>
                        </button>

                        <button
                          type="button"
                          aria-label="좋아요" aria-pressed={!!post.likedByMe}
                          onClick={() => toggleCommunityLike(post.id)}
                          className={`tnum inline-flex items-center gap-1.5 text-xs font-semibold hover:text-[var(--accent)] transition-colors ${
                            post.likedByMe ? "text-[var(--accent)]" : ""
                          }`}
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              post.likedByMe ? "fill-[var(--accent)]" : ""
                            }`}
                          />
                          <span>{post.likeCount}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleSaved("post:" + post.id)}
                          aria-label="커뮤니티 글 저장"
                          aria-pressed={saved.includes("post:" + post.id)}
                          className={`inline-flex items-center hover:text-[var(--accent)] transition-colors ${
                            saved.includes("post:" + post.id) ? "text-[var(--accent)]" : ""
                          }`}
                        >
                          <Bookmark
                            className={`w-4 h-4 ${
                              saved.includes("post:" + post.id) ? "fill-[var(--accent)]" : ""
                            }`}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={async () => {
                            const url = window.location.origin + communityHref(post);
                            try {
                              await navigator.clipboard.writeText(url);
                              showToast("포스트 링크가 클립보드에 복사되었습니다.");
                            } catch {
                              showToast(url);
                            }
                          }}
                          aria-label="공유"
                          className="inline-flex items-center hover:text-[var(--ink)] transition-colors"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Inline Threaded Replies */}
                      {isThreadOpen && (
                        <div className="mt-3.5 pt-3 border-t border-[var(--line)] space-y-3">
                          {thread.comments.map((c) => {
                              const cUser = getUserByHandle(c.authorHandle);
                              const isMyComment =
                                currentUser?.handle === c.authorHandle;
                              return (
                                <div
                                  key={c.id}
                                  className="flex items-start gap-2.5 text-[13.5px]"
                                >
                                  <UserAvatar
                                    nickname={cUser?.nickname || c.authorHandle}
                                    avatarUrl={cUser?.avatarUrl}
                                    size="sm"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <Link
                                          href={`/@${c.authorHandle}`}
                                          className="font-bold text-[var(--ink)] hover:underline truncate"
                                        >
                                          {cUser ? cUser.nickname : c.authorHandle}
                                        </Link>
                                        <span className="text-xs text-[var(--muted)] shrink-0">
                                          @{c.authorHandle} · {c.createdAt}
                                        </span>
                                      </div>
                                      {isMyComment && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            deleteCommunityComment(post.id, c.id)
                                          }
                                          title="댓글 삭제"
                                          aria-label="댓글 삭제"
                                          className="p-1 text-[var(--muted)] hover:text-[var(--accent)] shrink-0"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      )}
                                    </div>
                                    <p className="text-[var(--ink)] mt-0.5 leading-relaxed whitespace-pre-wrap break-words">
                                      <MentionText text={c.body} />
                                    </p>
                                  </div>
                                </div>
                              );
                            })}

                          {post.hasMoreComments && (
                            <div className="text-xs text-[var(--sub)]">
                              전체 댓글 수에는 차단한 계정의 댓글도 포함될 수 있어요.{" "}
                              <button type="button" className="underline" onClick={() => void loadComments(post.id)}>
                                댓글 더 보기
                              </button>
                            </div>
                          )}
                          {!isLoggedIn ? (
                            <button type="button" onClick={() => setLoginModalOpen(true)}
                              className="text-sm text-[var(--accent)]">로그인하고 답글 쓰기</button>
                          ) : (
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              if (!reply.trim() || replyLeft < 0) return;
                              const saved = await replying.submit([currentUser?.id, post.id, reply],
                                (id) => addCommunityComment(post.id, reply, id));
                              if (saved) setReplyDrafts((prev) => ({ ...prev, [post.id]: "" }));
                            }}
                            className="flex flex-wrap items-center gap-2 pt-1"
                          >
                            <textarea
                              rows={2} aria-label="답글" disabled={replying.busy}
                              value={reply}
                              onChange={(e) =>
                                setReplyDrafts((prev) => ({
                                  ...prev,
                                  [post.id]: e.target.value,
                                }))
                              }
                              placeholder="답글 게시하기"
                              className="flex-1 min-w-0 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-4 py-1.5 text-sm"
                            />
                            <button
                              type="submit"
                              disabled={replying.busy || !reply.trim() || replyLeft < 0}
                              className="px-3.5 py-1.5 rounded-full bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors disabled:opacity-40"
                            >
                              <Send className="w-3 h-3" />
                              {replying.busy ? "등록 중" : "답글"}
                            </button>
                            <p className="w-full text-right text-xs text-[var(--sub)]" role={replyLeft < 0 ? "alert" : undefined}>
                              {replyLeft < 0 ? -replyLeft + "자 초과" : replyLeft + "자 남음"}
                            </p>
                          </form>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>

      {/* Right X-Style Sticky Sidebar: Trends & Creator Portfolios */}
      <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
        {/* Trending Cosplay Tags */}
        {trendingTags.length > 0 && <div className="cm-panel p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-[15px] text-[var(--ink)] flex items-center gap-1.5">
              <Hash className="w-4 h-4 text-[var(--accent)]" />
              코스라운지 실시간 태그
            </h2>
            {activeTag && (
              <button
                type="button"
                onClick={() => setActiveTag(null)}
                className="text-xs font-semibold text-[var(--sub)] hover:text-[var(--ink)]"
              >
                전체
              </button>
            )}
          </div>
          <div className="space-y-1">
            {trendingTags.map(({ tag, count }) => (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition-colors ${
                  isActiveTag(tag)
                    ? "bg-[var(--wash)] text-[var(--accent)]"
                    : "hover:bg-[var(--quiet)] text-[var(--ink)]"
                }`}
              >
                <span className="break-all font-semibold text-sm">#{tag}</span>
                <span className="tnum shrink-0 text-xs text-[var(--muted)]">
                  포스트 {count}
                </span>
              </button>
            ))}
          </div>
        </div>}

        {/* Recommended Portfolios to Browse */}
        <div className="cm-panel p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-[15px] text-[var(--ink)]">
              코스친소
            </h2>
            <Link
              href="/promo"
              className="text-xs font-semibold text-[var(--sub)] hover:text-[var(--ink)]"
            >
              더보기
            </Link>
          </div>
          <div className="space-y-3">
            <Link className="block text-sm text-[var(--accent)]" href="/promo">내 소개를 쓰고 코스 친구 만나기 →</Link>
            {users
              .filter(
                (u) =>
                  !isBlocked(u.handle) &&
                  (isLoggedIn || u.visibility !== "members_only")
              )
              .slice(0, 4)
              .map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between gap-2.5"
              >
                <Link
                  href={`/@${u.handle}`}
                  className="flex items-center gap-2.5 min-w-0 group"
                >
                  <UserAvatar
                    nickname={u.nickname}
                    avatarUrl={u.avatarUrl}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-bold text-[var(--ink)] group-hover:text-[var(--accent)] truncate">
                      {u.nickname}
                    </p>
                    <p className="text-xs text-[var(--muted)] truncate">
                      {u.roles.map((r) => ROLE_LABEL_MAP[r]).join(" · ")}
                    </p>
                  </div>
                </Link>
                <Link
                  href={`/@${u.handle}`}
                  className="px-2.5 py-1 rounded-full border border-[var(--line-strong)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--ink)] shrink-0"
                >
                  보기
                </Link>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Media Lightbox */}
      {lightboxIdx !== null && (
        <ImageLightbox
          items={lightboxItems}
          index={lightboxIdx}
          onChangeIndex={setLightboxIdx}
          onClose={() => setLightboxIdx(null)}
        />
      )}
    </div>
  );
}
