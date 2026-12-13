"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Filter, Plus, Search, Trash2, Users, X } from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { TeamCard } from "@/components/TeamCard";
import { SlotRoleType, VisibilityMode } from "@/lib/types";

export default function TeamBoardPage() {
  const router = useRouter();
  const {
    events,
    teamPosts,
    isLoggedIn,
    setLoginModalOpen,
    createTeamPost,
  } = useCosMeet();

  const [eventFilter, setEventFilter] = useState<string>("all");
  const [purposeFilter, setPurposeFilter] = useState<string>("all");
  const [onlyOpenSlots, setOnlyOpenSlots] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [createOpen, setCreateOpen] = useState<boolean>(false);
  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState("");
  const [eventId, setEventId] = useState("ev-seoko-12");
  const [purpose, setPurpose] = useState<"event" | "studio" | "outdoor">("event");
  const [targetDate, setTargetDate] = useState("2026-12-26");
  const [region, setRegion] = useState("서울/수도권 (일산 킨텍스)");
  const [ageLimit, setAgeLimit] = useState<"all" | "adult_only">("all");
  const [visibility, setVisibility] = useState<VisibilityMode>("public");
  const [description, setDescription] = useState("");
  const [draftSlots, setDraftSlots] = useState<
    { characterName: string; roleType: SlotRoleType; status: "open" | "filled" }[]
  >([
    { characterName: "모집장 캐릭터", roleType: "cosplayer", status: "filled" },
    { characterName: "모집 캐릭터 1", roleType: "cosplayer", status: "open" },
    { characterName: "팀 전담 사진사", roleType: "photographer", status: "open" },
  ]);

  const filteredPosts = teamPosts.filter((post) => {
    if (eventFilter !== "all" && post.eventId !== eventFilter) return false;
    if (purposeFilter !== "all" && post.purpose !== purposeFilter) return false;
    if (
      onlyOpenSlots &&
      post.slots.filter((s) => s.status === "open").length === 0
    ) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = post.title.toLowerCase().includes(q);
      const matchGenre = post.genre.toLowerCase().includes(q);
      const matchChar = post.slots.some((s) =>
        s.characterName.toLowerCase().includes(q)
      );
      if (!matchTitle && !matchGenre && !matchChar) return false;
    }
    return true;
  });

  const handleOpenCreate = () => {
    if (!isLoggedIn) {
      setLoginModalOpen(true);
      return;
    }
    setCreateOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validSlots = draftSlots.filter((s) => s.characterName.trim());
    if (validSlots.length === 0) return;
    const newId = createTeamPost({
      title,
      genre,
      eventId: eventId === "none" ? undefined : eventId,
      purpose,
      targetDate,
      region,
      ageLimit,
      visibility,
      description,
      slots: validSlots.map((s) => ({
        characterName: s.characterName.trim(),
        roleType: s.roleType,
        status: s.status,
      })),
    });
    setCreateOpen(false);
    router.push(`/team/${newId}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-6 h-6 text-violet-600" />
            <h1 className="text-2xl font-extrabold">팀코 구인 슬롯 보드</h1>
          </div>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            작품·행사별 캐릭터 공석을 실시간으로 확인하고, X 공유용 모집표 이미지를 자동 생성하세요.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-xs sm:text-sm font-bold shadow-sm hover:opacity-95 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          새 팀코 모집글 만들기
        </button>
      </div>

      {/* Filters Panel */}
      <div className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="작품명(원신, 블루아카 등) 또는 캐릭터 이름 검색..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-violet-500"
            />
          </div>

          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold"
          >
            <option value="all">전체 행사 · 일정</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                🎪 {ev.shortName} ({ev.dateLabel})
              </option>
            ))}
          </select>

          <select
            value={purposeFilter}
            onChange={(e) => setPurposeFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold"
          >
            <option value="all">목적 전체</option>
            <option value="event">행사 팀코</option>
            <option value="studio">스튜디오 촬영</option>
            <option value="outdoor">야외 로케이션</option>
          </select>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500">
            <Filter className="w-3.5 h-3.5" />
            <span>검색 결과 {filteredPosts.length}건</span>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={onlyOpenSlots}
              onChange={(e) => setOnlyOpenSlots(e.target.checked)}
              className="rounded accent-violet-600"
            />
            현재 빈자리(공석)가 남아있는 팀코만 보기
          </label>
        </div>
      </div>

      {/* Team Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredPosts.map((post) => (
          <TeamCard key={post.id} post={post} />
        ))}
      </div>

      {/* Create Team Post Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-[#181526] border border-zinc-200 dark:border-zinc-800 p-6 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">
                새 팀코 모집글 & 캐릭터 슬롯 등록
              </h3>
              <button
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">작품명 (장르)</label>
                  <input
                    type="text"
                    required
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    placeholder="예: 원신, 명조, 하이큐!!"
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">연동 행사 선택</label>
                  <select
                    value={eventId}
                    onChange={(e) => setEventId(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
                  >
                    <option value="none">개별 스튜디오/야외 촬영 (행사 없음)</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.shortName} ({ev.dateLabel})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">모집 제목</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="예: 12월 서코 일요일 명조 금주성 팀코원 & 진사님 모십니다!"
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-xs font-bold mb-1">구분</label>
                  <select
                    value={purpose}
                    onChange={(e) =>
                      setPurpose(e.target.value as "event" | "studio" | "outdoor")
                    }
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-2 text-xs font-semibold"
                  >
                    <option value="event">행사 팀코</option>
                    <option value="studio">스튜디오</option>
                    <option value="outdoor">야외 촬영</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">날짜</label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-2 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">연령 조건</label>
                  <select
                    value={ageLimit}
                    onChange={(e) =>
                      setAgeLimit(e.target.value as "all" | "adult_only")
                    }
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-2 text-xs font-semibold"
                  >
                    <option value="all">연령 무관</option>
                    <option value="adult_only">성인 한정</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">공개 범위</label>
                  <select
                    value={visibility}
                    onChange={(e) =>
                      setVisibility(e.target.value as VisibilityMode)
                    }
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-2 text-xs font-semibold"
                  >
                    <option value="public">전체 공개 (SEO/링크)</option>
                    <option value="members_only">회원만 공개</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">집결/촬영 지역</label>
                <input
                  type="text"
                  required
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
                />
              </div>

              {/* Dynamic Character Slots Editor */}
              <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 p-4">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-extrabold">
                    캐릭터 · 진사 · 서포터 슬롯 구성
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftSlots((prev) => [
                        ...prev,
                        {
                          characterName: "",
                          roleType: "cosplayer",
                          status: "open",
                        },
                      ])
                    }
                    className="text-xs font-bold text-violet-600 dark:text-violet-400 cursor-pointer"
                  >
                    + 슬롯 추가
                  </button>
                </div>
                <div className="space-y-2">
                  {draftSlots.map((slot, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={slot.characterName}
                        onChange={(e) =>
                          setDraftSlots((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, characterName: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder="캐릭터명 또는 역할"
                        className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-1.5 text-xs"
                        required
                      />
                      <select
                        value={slot.roleType}
                        onChange={(e) =>
                          setDraftSlots((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    roleType: e.target.value as SlotRoleType,
                                  }
                                : item
                            )
                          )
                        }
                        className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1.5 text-xs"
                      >
                        <option value="cosplayer">코스어</option>
                        <option value="photographer">사진사</option>
                        <option value="supporter">서포터</option>
                      </select>
                      <select
                        value={slot.status}
                        onChange={(e) =>
                          setDraftSlots((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    status: e.target.value as "open" | "filled",
                                  }
                                : item
                            )
                          )
                        }
                        className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1.5 text-xs font-bold"
                      >
                        <option value="open">공석(모집)</option>
                        <option value="filled">확정(본인/내정)</option>
                      </select>
                      {draftSlots.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraftSlots((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="p-1.5 text-zinc-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">상세 안내</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="집결 시간, 대관비 엔빵 여부, 의상·가발 기준, 분위기(즐코/퀄코) 등을 적어주세요."
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-xs font-bold cursor-pointer"
                >
                  등록하고 모집표 생성하기
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
