"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Heart,
  MessageCircle,
  Plus,
  Send,
  X,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { CommunityBoardType, VisibilityMode } from "@/lib/types";
import {
  MembersOnlyLockCard,
  ReportButton,
  UserInlineCard,
} from "@/components/UserBadges";

const BOARD_TABS: { key: "all" | CommunityBoardType; label: string }[] = [
  { key: "all", label: "전체" },
  { key: "gallery", label: "코스 갤러리" },
  { key: "tips", label: "질문 · 팁" },
  { key: "review", label: "행사 후기" },
  { key: "free", label: "자유 수다" },
];

export default function CommunityPage() {
  const {
    isLoggedIn,
    setLoginModalOpen,
    communityPosts,
    getUserByHandle,
    createCommunityPost,
    toggleCommunityLike,
    addCommunityComment,
  } = useCosMeet();

  const [boardFilter, setBoardFilter] = useState<"all" | CommunityBoardType>(
    "all"
  );
  const [openCommentsId, setOpenCommentsId] = useState<string | null>("cm-1");
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>(
    {}
  );

  const [writeOpen, setWriteOpen] = useState(false);
  const [board, setBoard] = useState<CommunityBoardType>("free");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [visibility, setVisibility] = useState<VisibilityMode>("public");

  const filteredPosts = communityPosts.filter((p) =>
    boardFilter === "all" ? true : p.board === boardFilter
  );

  const handleWriteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedTags = tagsText
      .split(",")
      .map((t) => t.trim().replace(/^#/, ""))
      .filter(Boolean);
    createCommunityPost({
      board,
      title,
      content,
      tags: parsedTags.length > 0 ? parsedTags : ["코스밋"],
      visibility,
    });
    setWriteOpen(false);
    setTitle("");
    setContent("");
    setTagsText("");
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--line)]">
        <div>
          <h1 className="text-2xl font-bold text-[var(--ink)] tracking-tight">
            커뮤니티
          </h1>
          <p className="text-sm text-[var(--sub)] mt-1">
            촬영본 공유, 메이크업·가발 노하우, 행사장 후기를 자유롭게 나누세요.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!isLoggedIn) {
              setLoginModalOpen(true);
              return;
            }
            setWriteOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-[13.5px] font-semibold shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          글쓰기
        </button>
      </div>

      {/* Board Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {BOARD_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setBoardFilter(tab.key)}
            className={`px-3.5 py-1.5 rounded-lg text-[13px] font-semibold border shrink-0 transition-colors ${
              boardFilter === tab.key
                ? "bg-[var(--ink)] text-[var(--surface)] border-[var(--ink)]"
                : "bg-[var(--surface)] border-[var(--line)] text-[var(--sub)] hover:text-[var(--ink)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Editorial Feed */}
      <div className="space-y-4">
        {filteredPosts.map((post) => {
          const author = getUserByHandle(post.authorHandle);
          const isLocked = post.visibility === "members_only" && !isLoggedIn;
          const isCommentsOpen = openCommentsId === post.id;

          if (isLocked) {
            return (
              <MembersOnlyLockCard
                key={post.id}
                label="작성자가 로그인 회원 전용으로 등록한 게시글입니다"
              />
            );
          }

          return (
            <article key={post.id} className="cm-panel p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                {author ? (
                  <UserInlineCard user={author} showAge={false} />
                ) : (
                  <span className="text-sm font-semibold">
                    @{post.authorHandle}
                  </span>
                )}
                <div className="flex items-center gap-3">
                  <span className="text-xs text-[var(--muted)]">
                    {post.createdAt}
                  </span>
                  <ReportButton targetLabel={post.title} />
                </div>
              </div>

              <div>
                <h2 className="text-[17px] font-bold text-[var(--ink)] leading-snug">
                  {post.title}
                </h2>
                <p className="text-[14.5px] text-[var(--sub)] mt-2 leading-relaxed whitespace-pre-line">
                  {post.content}
                </p>
              </div>

              {post.imageUrl && (
                <div className="relative aspect-[16/9] rounded-xl overflow-hidden bg-[var(--quiet)] border border-[var(--line)]">
                  <Image
                    src={post.imageUrl}
                    alt={post.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 760px"
                    className="object-cover"
                  />
                </div>
              )}

              <div className="flex items-center justify-between flex-wrap gap-3 pt-3 border-t border-[var(--line)]">
                <div className="flex flex-wrap gap-1.5 text-xs text-[var(--sub)]">
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-md bg-[var(--quiet)] font-medium"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCommunityLike(post.id)}
                    className={`tnum inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-semibold border transition-colors ${
                      post.likedByMe
                        ? "bg-[var(--wash)] text-[var(--accent)] border-[var(--accent)]/30"
                        : "border-[var(--line)] text-[var(--sub)] hover:text-[var(--ink)]"
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${
                        post.likedByMe ? "fill-[var(--accent)]" : ""
                      }`}
                    />
                    {post.likeCount}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setOpenCommentsId(isCommentsOpen ? null : post.id)
                    }
                    className="tnum inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line)] text-[13px] font-semibold text-[var(--sub)] hover:text-[var(--ink)] transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    댓글 {post.comments.length}
                  </button>
                </div>
              </div>

              {isCommentsOpen && (
                <div className="pt-4 border-t border-[var(--line)] space-y-3">
                  {post.comments.length === 0 ? (
                    <p className="text-[13px] text-[var(--muted)]">
                      첫 댓글을 남겨보세요.
                    </p>
                  ) : (
                    <div className="divide-y divide-[var(--line)]">
                      {post.comments.map((c) => {
                        const cUser = getUserByHandle(c.authorHandle);
                        return (
                          <div
                            key={c.id}
                            className="py-2.5 first:pt-0 last:pb-0 text-[13.5px] space-y-1"
                          >
                            <div className="flex items-center justify-between">
                              <Link
                                href={`/@${c.authorHandle}`}
                                className="font-bold text-[var(--ink)] hover:text-[var(--accent)]"
                              >
                                {cUser ? cUser.nickname : `@${c.authorHandle}`}
                              </Link>
                              <span className="text-xs text-[var(--muted)]">
                                {c.createdAt}
                              </span>
                            </div>
                            <p className="text-[var(--sub)] leading-relaxed">
                              {c.body}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const draft = commentDrafts[post.id] || "";
                      if (!draft.trim()) return;
                      addCommunityComment(post.id, draft.trim());
                      setCommentDrafts((prev) => ({ ...prev, [post.id]: "" }));
                    }}
                    className="flex items-center gap-2 pt-1"
                  >
                    <input
                      type="text"
                      value={commentDrafts[post.id] || ""}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({
                          ...prev,
                          [post.id]: e.target.value,
                        }))
                      }
                      placeholder="댓글을 입력해 주세요"
                      className="flex-1 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                      등록
                    </button>
                  </form>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Write Modal */}
      {writeOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-7 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-[var(--ink)]">
                커뮤니티 글 작성
              </h3>
              <button
                onClick={() => setWriteOpen(false)}
                className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleWriteSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    게시판
                  </label>
                  <select
                    value={board}
                    onChange={(e) =>
                      setBoard(e.target.value as CommunityBoardType)
                    }
                    className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                  >
                    <option value="free">자유 수다</option>
                    <option value="gallery">코스 갤러리</option>
                    <option value="tips">질문 · 팁</option>
                    <option value="review">행사 후기</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    공개 범위
                  </label>
                  <select
                    value={visibility}
                    onChange={(e) =>
                      setVisibility(e.target.value as VisibilityMode)
                    }
                    className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                  >
                    <option value="public">전체 공개</option>
                    <option value="members_only">회원만 공개</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  제목
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  내용
                </label>
                <textarea
                  rows={4}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  태그 (쉼표 구분)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="예: 서코후기, 가발세팅"
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setWriteOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[var(--line-strong)] text-sm font-semibold"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold"
                >
                  등록하기
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
