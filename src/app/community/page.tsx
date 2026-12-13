"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Heart,
  MessageCircle,
  MessageSquareHeart,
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
  { key: "all", label: "전체 글" },
  { key: "gallery", label: "📸 코스 갤러리" },
  { key: "tips", label: "💡 질문·팁 노하우" },
  { key: "review", label: "🎪 행사 후기" },
  { key: "free", label: "💬 자유 수다" },
];

export default function CommunityPage() {
  const {
    isLoggedIn,
    setLoginModalOpen,
    events,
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

  // Create Post Modal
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <MessageSquareHeart className="w-6 h-6 text-violet-600" />
            <h1 className="text-2xl font-extrabold">커뮤니티 & 행사 캘린더</h1>
          </div>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            촬영본 자랑부터 가발·메이크업 꿀팁, 행사장 후기까지 자유롭게 나누세요. (중고 거래 분쟁 방지를 위해 장터는 운영하지 않습니다)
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
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          커뮤니티 글쓰기
        </button>
      </div>

      {/* Upcoming Events Mini Calendar Strip */}
      <div className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800 p-4">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-extrabold flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-violet-600" />
            다가오는 국내 코스프레 행사 일정
          </span>
          <Link
            href="/"
            className="text-[11px] font-bold text-violet-600 dark:text-violet-400 hover:underline"
          >
            행사별 팀코·스태프 연동 보기 →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="rounded-2xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-100 dark:border-zinc-800 p-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-violet-700 dark:text-violet-300">
                  {ev.shortName}
                </span>
                <span className="text-[11px] font-semibold text-zinc-500">
                  {ev.dateLabel}
                </span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 truncate">
                {ev.venue}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Board Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {BOARD_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setBoardFilter(tab.key)}
            className={`px-4 py-2 rounded-full text-xs font-extrabold border shrink-0 transition-all cursor-pointer ${
              boardFilter === tab.key
                ? "bg-violet-600 text-white border-violet-600 shadow-xs"
                : "bg-white dark:bg-[#161424] border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-violet-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Posts Feed */}
      <div className="space-y-4">
        {filteredPosts.map((post) => {
          const author = getUserByHandle(post.authorHandle);
          const isLocked = post.visibility === "members_only" && !isLoggedIn;
          const isCommentsOpen = openCommentsId === post.id;

          if (isLocked) {
            return (
              <MembersOnlyLockCard
                key={post.id}
                label="작성자가 로그인 회원 전용으로 등록한 커뮤니티 게시글입니다"
              />
            );
          }

          return (
            <article
              key={post.id}
              className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800 p-5 sm:p-6 space-y-4 shadow-2xs"
            >
              <div className="flex items-start justify-between gap-3">
                {author ? (
                  <UserInlineCard user={author} showAge={false} />
                ) : (
                  <span className="text-xs font-bold">@{post.authorHandle}</span>
                )}
                <div className="flex items-center gap-3">
                  <span className="text-xs text-zinc-400">{post.createdAt}</span>
                  <ReportButton targetLabel={post.title} />
                </div>
              </div>

              <div>
                <h2 className="text-base sm:text-lg font-extrabold">
                  {post.title}
                </h2>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 mt-2 leading-relaxed whitespace-pre-line">
                  {post.content}
                </p>
              </div>

              {post.thumbnailGradient && (
                <div
                  className={`h-48 sm:h-56 rounded-2xl bg-gradient-to-br ${post.thumbnailGradient} p-5 flex flex-col justify-end text-white shadow-inner`}
                >
                  <span className="text-[11px] font-bold uppercase tracking-widest opacity-80">
                    CosMeet Gallery Showcase
                  </span>
                  <p className="text-lg font-extrabold">
                    {post.thumbnailLabel || post.title}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <div className="flex flex-wrap gap-1.5">
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-[11px] font-semibold"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => toggleCommunityLike(post.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      post.likedByMe
                        ? "bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800"
                        : "border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300"
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${
                        post.likedByMe ? "fill-rose-500 text-rose-500" : ""
                      }`}
                    />
                    {post.likeCount}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setOpenCommentsId(isCommentsOpen ? null : post.id)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-bold text-zinc-600 dark:text-zinc-300 cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    댓글 {post.comments.length}
                  </button>
                </div>
              </div>

              {/* Comments Drawer */}
              {isCommentsOpen && (
                <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-900/70 p-4 space-y-3">
                  {post.comments.length === 0 ? (
                    <p className="text-xs text-zinc-400">
                      첫 댓글을 남겨보세요!
                    </p>
                  ) : (
                    post.comments.map((c) => {
                      const cUser = getUserByHandle(c.authorHandle);
                      return (
                        <div
                          key={c.id}
                          className="text-xs space-y-0.5 pb-2 border-b border-zinc-200/60 dark:border-zinc-800 last:border-none last:pb-0"
                        >
                          <div className="flex items-center justify-between">
                            <Link
                              href={`/@${c.authorHandle}`}
                              className="font-bold text-violet-700 dark:text-violet-300 hover:underline"
                            >
                              {cUser ? cUser.nickname : `@${c.authorHandle}`}
                            </Link>
                            <span className="text-[11px] text-zinc-400">
                              {c.createdAt}
                            </span>
                          </div>
                          <p className="text-zinc-700 dark:text-zinc-300">
                            {c.body}
                          </p>
                        </div>
                      );
                    })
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
                      placeholder="따뜻한 댓글을 입력해 주세요..."
                      className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 rounded-xl bg-violet-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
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
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#181526] border border-zinc-200 dark:border-zinc-800 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">커뮤니티 새 글 작성</h3>
              <button
                onClick={() => setWriteOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleWriteSubmit} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold mb-1">게시판</label>
                  <select
                    value={board}
                    onChange={(e) =>
                      setBoard(e.target.value as CommunityBoardType)
                    }
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs font-semibold"
                  >
                    <option value="free">💬 자유 수다</option>
                    <option value="gallery">📸 코스 갤러리</option>
                    <option value="tips">💡 질문·팁 노하우</option>
                    <option value="review">🎪 행사 후기</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">공개 범위</label>
                  <select
                    value={visibility}
                    onChange={(e) =>
                      setVisibility(e.target.value as VisibilityMode)
                    }
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs font-semibold"
                  >
                    <option value="public">전체 공개</option>
                    <option value="members_only">회원만 공개</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">제목</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="제목을 입력해 주세요"
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">내용</label>
                <textarea
                  rows={4}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="코스프레 사진 후기, 메이크업·가발 질문, 행사 팁 등을 자유롭게 공유해 주세요!"
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  태그 (쉼표로 구분)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="예: 서코후기, 가발셋팅, 원신"
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWriteOpen(false)}
                  className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold cursor-pointer"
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
