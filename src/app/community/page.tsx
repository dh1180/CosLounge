"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Calendar,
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-gray-200 dark:border-gray-800">
        <div>
          <h1 className="text-2xl font-bold text-gray-950 dark:text-white">
            커뮤니티
          </h1>
          <p className="text-[15px] text-gray-600 dark:text-gray-400 mt-1.5">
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
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-indigo-600 text-white text-sm font-semibold cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          글쓰기
        </button>
      </div>

      {/* Upcoming Events Summary */}
      <div className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-bold flex items-center gap-1.5 text-gray-900 dark:text-white">
            <Calendar className="w-4 h-4 text-indigo-600" />
            국내 행사 일정
          </span>
          <Link
            href="/"
            className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            행사별 팀코 보기 →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="rounded-xl bg-gray-50 dark:bg-[#111318] border border-gray-100 dark:border-gray-800 p-3.5"
            >
              <div className="flex items-center justify-between text-sm">
                <span className="font-bold text-gray-900 dark:text-white">
                  {ev.shortName}
                </span>
                <span className="text-[13px] text-gray-600 dark:text-gray-400">
                  {ev.dateLabel}
                </span>
              </div>
              <p className="text-[13px] text-gray-600 dark:text-gray-400 mt-1 truncate">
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
            className={`px-4 py-2 rounded-lg text-sm font-semibold border shrink-0 transition-colors cursor-pointer ${
              boardFilter === tab.key
                ? "bg-gray-900 text-white border-gray-900 dark:bg-indigo-600 dark:border-indigo-600"
                : "bg-white dark:bg-[#181b23] border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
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
                label="작성자가 로그인 회원 전용으로 등록한 게시글입니다"
              />
            );
          }

          return (
            <article
              key={post.id}
              className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                {author ? (
                  <UserInlineCard user={author} showAge={false} />
                ) : (
                  <span className="text-sm font-semibold">@{post.authorHandle}</span>
                )}
                <div className="flex items-center gap-3">
                  <span className="text-[13px] text-gray-500">{post.createdAt}</span>
                  <ReportButton targetLabel={post.title} />
                </div>
              </div>

              <div>
                <h2 className="text-lg font-bold text-gray-950 dark:text-white leading-snug">
                  {post.title}
                </h2>
                <p className="text-[15px] text-gray-700 dark:text-gray-300 mt-2.5 leading-relaxed whitespace-pre-line">
                  {post.content}
                </p>
              </div>

              <div className="flex items-center justify-between flex-wrap gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                <div className="flex flex-wrap gap-2 text-[13px] text-gray-600 dark:text-gray-400">
                  {post.tags.map((tag) => (
                    <span key={tag}>#{tag}</span>
                  ))}
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => toggleCommunityLike(post.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold border cursor-pointer ${
                      post.likedByMe
                        ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800"
                        : "border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300"
                    }`}
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        post.likedByMe ? "fill-rose-600 text-rose-600" : ""
                      }`}
                    />
                    {post.likeCount}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setOpenCommentsId(isCommentsOpen ? null : post.id)
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-300 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    댓글 {post.comments.length}
                  </button>
                </div>
              </div>

              {isCommentsOpen && (
                <div className="rounded-xl bg-gray-50 dark:bg-[#111318] border border-gray-100 dark:border-gray-800 p-4 space-y-3.5">
                  {post.comments.length === 0 ? (
                    <p className="text-sm text-gray-500">첫 댓글을 남겨보세요.</p>
                  ) : (
                    post.comments.map((c) => {
                      const cUser = getUserByHandle(c.authorHandle);
                      return (
                        <div
                          key={c.id}
                          className="text-sm space-y-1 pb-3 border-b border-gray-200/70 dark:border-gray-800 last:border-none last:pb-0"
                        >
                          <div className="flex items-center justify-between">
                            <Link
                              href={`/@${c.authorHandle}`}
                              className="font-bold text-gray-900 dark:text-white hover:text-indigo-600"
                            >
                              {cUser ? cUser.nickname : `@${c.authorHandle}`}
                            </Link>
                            <span className="text-xs text-gray-500">
                              {c.createdAt}
                            </span>
                          </div>
                          <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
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
                      placeholder="댓글을 입력해 주세요"
                      className="flex-1 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#181b23] px-3.5 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-gray-900 dark:bg-indigo-600 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-7 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold">커뮤니티 글 작성</h3>
              <button
                onClick={() => setWriteOpen(false)}
                className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleWriteSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1.5">게시판</label>
                  <select
                    value={board}
                    onChange={(e) =>
                      setBoard(e.target.value as CommunityBoardType)
                    }
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
                  >
                    <option value="free">자유 수다</option>
                    <option value="gallery">코스 갤러리</option>
                    <option value="tips">질문 · 팁</option>
                    <option value="review">행사 후기</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">공개 범위</label>
                  <select
                    value={visibility}
                    onChange={(e) =>
                      setVisibility(e.target.value as VisibilityMode)
                    }
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
                  >
                    <option value="public">전체 공개</option>
                    <option value="members_only">회원만 공개</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">제목</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">내용</label>
                <textarea
                  rows={4}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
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
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setWriteOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-sm font-semibold cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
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
