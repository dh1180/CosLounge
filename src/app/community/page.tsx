"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Globe,
  Hash,
  Heart,
  ImagePlus,
  Lock,
  MessageCircle,
  Repeat2,
  Send,
  Share2,
  X,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { CommunityBoardType, ROLE_LABEL_MAP, VisibilityMode } from "@/lib/types";
import {
  MembersOnlyLockCard,
  ReportButton,
  UserAvatar,
  XVerifiedBadge,
} from "@/components/UserBadges";
import { ImageLightbox, LightboxItem } from "@/components/ImageLightbox";

const FEED_TABS: { key: "all" | CommunityBoardType; label: string }[] = [
  { key: "all", label: "추천" },
  { key: "gallery", label: "코스 사진" },
  { key: "tips", label: "질문 · 팁" },
  { key: "review", label: "행사 후기" },
  { key: "free", label: "자유" },
];

export default function CommunityPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const {
    isLoggedIn,
    currentUser,
    setLoginModalOpen,
    users,
    communityPosts,
    getUserByHandle,
    createCommunityPost,
    toggleCommunityLike,
    toggleCommunityRepost,
    saved,
    toggleSaved,
    addCommunityComment,
    showToast,
  } = useCosMeet();

  const [boardFilter, setBoardFilter] = useState<"all" | CommunityBoardType>(
    "all"
  );
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [openThreadId, setOpenThreadId] = useState<string | null>("cm-1");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Inline X-style Composer state
  const [composerText, setComposerText] = useState("");
  const [composerBoard, setComposerBoard] =
    useState<CommunityBoardType>("gallery");
  const [composerVisibility, setComposerVisibility] =
    useState<VisibilityMode>("public");
  const [attachedImages, setAttachedImages] = useState<string[]>([]);

  // Lightbox state
  const [lightboxItems, setLightboxItems] = useState<LightboxItem[]>([]);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  // Compute trending hashtags from posts
  const tagCounts = new Map<string, number>();
  communityPosts.forEach((p) => {
    if (!isLoggedIn && p.visibility === "members_only") return;
    p.tags.forEach((t) => {
      tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
    });
  });
  const trendingTags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const filteredPosts = communityPosts.filter((p) => {
    if (!isLoggedIn && p.visibility === "members_only" && activeTag) return false;
    if (boardFilter !== "all" && p.board !== boardFilter) return false;
    if (activeTag && !p.tags.includes(activeTag)) return false;
    return true;
  });

  const handleAttachFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(
      0,
      4 - attachedImages.length
    );
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setAttachedImages((prev) =>
            prev.length < 4 ? [...prev, reader.result as string] : prev
          );
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn) {
      setLoginModalOpen(true);
      return;
    }
    const trimmed = composerText.trim();
    if (!trimmed && attachedImages.length === 0) return;

    const extractedTags = Array.from(
      trimmed.matchAll(/#([가-힣A-Za-z0-9_]{1,18})/g)
    ).map((m) => m[1]);

    const lines = trimmed.split(/\r?\n/).filter(Boolean);
    const title = lines[0]?.slice(0, 60) || "새 코스프레 포스트";

    createCommunityPost({
      board: attachedImages.length > 0 ? "gallery" : composerBoard,
      title,
      content: trimmed,
      tags: extractedTags.length > 0 ? extractedTags : ["코스라운지"],
      imageUrls: attachedImages,
      visibility: composerVisibility,
    });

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
      <h1 className="page-heading lg:col-span-12">커뮤니티</h1>
      <section className="lg:col-span-8 cm-panel overflow-hidden">
        {/* Sticky Underline Feed Tabs */}
        <div className="border-b border-[var(--line)] px-4 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-5">
            {FEED_TABS.map((tab) => {
              const active = boardFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setBoardFilter(tab.key)}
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
              #{activeTag}
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Inline X-Style Composer */}
        <form
          onSubmit={handlePublish}
          className="p-4 sm:p-5 border-b border-[var(--line)] flex items-start gap-3"
        >
          <UserAvatar
            nickname={currentUser?.nickname || "유나"}
            avatarUrl={currentUser?.avatarUrl}
            size="md"
          />

          <div className="flex-1 min-w-0">
            <textarea
              rows={2}
              value={composerText}
              onChange={(e) => setComposerText(e.target.value)}
              onFocus={() => {
                if (!isLoggedIn) setLoginModalOpen(true);
              }}
              placeholder="코스 사진, 행사 근황, 메이크업·가발 꿀팁을 남겨보세요 (#태그 자동 인식)"
              className="w-full resize-none bg-transparent text-[15px] text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none leading-relaxed"
            />

            {/* Attached Multi-Photo Preview Grid */}
            {attachedImages.length > 0 && (
              <div
                className={`mt-2.5 grid gap-2 ${
                  attachedImages.length === 1 ? "grid-cols-1" : "grid-cols-2"
                }`}
              >
                {attachedImages.map((src, idx) => (
                  <div
                    key={idx}
                    className="relative aspect-[16/10] rounded-xl overflow-hidden border border-[var(--line)] bg-[var(--quiet)]"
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
                      className="absolute top-2 right-2 p-1 rounded-full bg-black/70 text-white hover:bg-black"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Composer Toolbar */}
            <div className="mt-3 pt-3 border-t border-[var(--line)] flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleAttachFiles}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={attachedImages.length >= 4}
                  title="사진 첨부 (최대 4장)"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-[var(--wash)] text-[var(--accent)] text-xs font-semibold disabled:opacity-40 transition-colors"
                >
                  <ImagePlus className="w-4 h-4" />
                  사진
                </button>

                <select
                  value={composerBoard}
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
                disabled={!composerText.trim() && attachedImages.length === 0}
                className="px-4 py-1.5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-white text-[13px] font-bold transition-colors"
              >
                게시하기
              </button>
            </div>
          </div>
        </form>

        {/* Continuous Timeline Feed */}
        <div className="divide-y divide-[var(--line)]">
          {filteredPosts.length === 0 ? (
            <div className="p-12 text-center text-sm text-[var(--sub)]">
              조건에 맞는 포스트가 아직 없습니다.
            </div>
          ) : (
            filteredPosts.map((post) => {
              const author = getUserByHandle(post.authorHandle);
              const isLocked = post.visibility === "members_only" && !isLoggedIn;
              const isThreadOpen = openThreadId === post.id;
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
                        <ReportButton targetLabel={post.title} />
                      </div>

                      {/* Post Body */}
                      <div className="mt-1.5 space-y-1">
                        {post.title && !post.content.startsWith(post.title) && (
                          <p className="font-bold text-[18px] text-[var(--ink)] leading-snug">
                            {post.title}
                          </p>
                        )}
                        <p className="text-base text-[var(--ink)] leading-7 whitespace-pre-line">
                          {post.content}
                        </p>
                      </div>

                      {/* Clickable Hashtags */}
                      {post.tags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {post.tags.map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() =>
                                setActiveTag(activeTag === tag ? null : tag)
                              }
                              className="text-[13px] font-medium text-[var(--accent)] hover:underline"
                            >
                              #{tag}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* X-Style Multi-Photo Media Grid */}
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
                                  ? "aspect-[16/10]"
                                  : "aspect-[4/3]"
                              }`}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={imgUrl}
                                alt={`${post.title} 사진 ${idx + 1}`}
                                className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-200"
                              />
                            </button>
                          ))}
                        </div>
                      )}

                      {/* X-Style Action Bar */}
                      <div className="mt-3 flex items-center justify-between max-w-md text-[var(--muted)]">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenThreadId(isThreadOpen ? null : post.id)
                          }
                          className={`tnum inline-flex items-center gap-1.5 text-xs font-semibold hover:text-[var(--ink)] transition-colors ${
                            isThreadOpen ? "text-[var(--ink)]" : ""
                          }`}
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>{post.comments.length}</span>
                        </button>

                        <button
                          type="button"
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
                          onClick={() =>
                            showToast("포스트 링크가 클립보드에 복사되었습니다.")
                          }
                          aria-label="공유"
                          className="inline-flex items-center hover:text-[var(--ink)] transition-colors"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Inline Threaded Replies */}
                      {isThreadOpen && (
                        <div className="mt-3.5 pt-3 border-t border-[var(--line)] space-y-3">
                          {post.comments.map((c) => {
                            const cUser = getUserByHandle(c.authorHandle);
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
                                  <div className="flex items-center gap-1.5">
                                    <Link
                                      href={`/@${c.authorHandle}`}
                                      className="font-bold text-[var(--ink)] hover:underline"
                                    >
                                      {cUser ? cUser.nickname : c.authorHandle}
                                    </Link>
                                    <span className="text-xs text-[var(--muted)]">
                                      @{c.authorHandle} · {c.createdAt}
                                    </span>
                                  </div>
                                  <p className="text-[var(--ink)] mt-0.5 leading-relaxed">
                                    {c.body}
                                  </p>
                                </div>
                              </div>
                            );
                          })}

                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const draft = replyDrafts[post.id] || "";
                              if (!draft.trim()) return;
                              addCommunityComment(post.id, draft.trim());
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [post.id]: "",
                              }));
                            }}
                            className="flex items-center gap-2 pt-1"
                          >
                            <input
                              type="text"
                              value={replyDrafts[post.id] || ""}
                              onChange={(e) =>
                                setReplyDrafts((prev) => ({
                                  ...prev,
                                  [post.id]: e.target.value,
                                }))
                              }
                              placeholder="답글 게시하기"
                              className="flex-1 rounded-full border border-[var(--line-strong)] bg-[var(--surface)] px-4 py-1.5 text-sm focus:outline-none focus:border-[var(--ink)]"
                            />
                            <button
                              type="submit"
                              className="px-3.5 py-1.5 rounded-full bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                            >
                              <Send className="w-3 h-3" />
                              답글
                            </button>
                          </form>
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
        <div className="cm-panel p-5">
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
            {trendingTags.map(([tag, cnt]) => (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveTag(activeTag === tag ? null : tag)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition-colors ${
                  activeTag === tag
                    ? "bg-[var(--wash)] text-[var(--accent)]"
                    : "hover:bg-[var(--quiet)] text-[var(--ink)]"
                }`}
              >
                <span className="font-semibold text-sm">#{tag}</span>
                <span className="tnum text-xs text-[var(--muted)]">
                  포스트 {cnt}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Recommended Portfolios to Browse */}
        <div className="cm-panel p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-[15px] text-[var(--ink)]">
              포트폴리오 구경하기
            </h2>
            <Link
              href="/promo"
              className="text-xs font-semibold text-[var(--sub)] hover:text-[var(--ink)]"
            >
              더보기
            </Link>
          </div>
          <div className="space-y-3">
            {users.slice(0, 4).map((u) => (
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
