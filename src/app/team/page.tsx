"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ClipboardPaste, Plus, Search, Trash2, X } from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { TeamCard } from "@/components/TeamCard";
import { QuickImportModal } from "@/components/QuickImportModal";
import { SlotRoleType, VisibilityMode } from "@/lib/types";

function TeamBoardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEvent = searchParams.get("event") || "all";

  const {
    events,
    teamPosts,
    isLoggedIn,
    setLoginModalOpen,
    createTeamPost,
  } = useCosMeet();

  const [eventFilter, setEventFilter] = useState<string>(initialEvent);
  const [quickImportOpen, setQuickImportOpen] = useState<boolean>(false);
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-gray-200 dark:border-gray-800">
        <div>
          <h1 className="text-2xl font-bold text-gray-950 dark:text-white">
            팀코 구인
          </h1>
          <p className="text-[15px] text-gray-600 dark:text-gray-400 mt-1.5">
            작품과 행사별 캐릭터 공석을 확인하고 X 공유용 모집표 이미지를 바로 저장할 수 있습니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (!isLoggedIn) {
                setLoginModalOpen(true);
                return;
              }
              setQuickImportOpen(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-indigo-300 dark:border-indigo-700 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/70 text-sm font-semibold cursor-pointer"
          >
            <ClipboardPaste className="w-4 h-4" />
            X 글 붙여넣기 10초 등록
          </button>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            직접 작성
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-4 space-y-3.5">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="작품명 또는 캐릭터 이름 검색"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-gray-50 dark:bg-[#111318] border border-gray-200 dark:border-gray-700 text-sm focus:outline-none focus:border-indigo-600"
            />
          </div>

          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-[#111318] border border-gray-200 dark:border-gray-700 text-sm font-medium"
          >
            <option value="all">전체 행사</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.shortName} ({ev.dateLabel})
              </option>
            ))}
          </select>

          <select
            value={purposeFilter}
            onChange={(e) => setPurposeFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-[#111318] border border-gray-200 dark:border-gray-700 text-sm font-medium"
          >
            <option value="all">목적 전체</option>
            <option value="event">행사 팀코</option>
            <option value="studio">스튜디오 촬영</option>
            <option value="outdoor">야외 로케이션</option>
          </select>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-2 text-sm">
          <span className="text-gray-600 dark:text-gray-400">
            검색 결과 <strong className="text-gray-900 dark:text-white">{filteredPosts.length}건</strong>
          </span>

          <label className="inline-flex items-center gap-2 font-medium text-gray-800 dark:text-gray-200 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyOpenSlots}
              onChange={(e) => setOnlyOpenSlots(e.target.checked)}
              className="w-4 h-4 rounded accent-indigo-600"
            />
            공석이 남은 팀코만 보기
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
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-7 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold">팀코 모집글 작성</h3>
              <button
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-sm font-semibold mb-1.5">작품명</label>
                  <input
                    type="text"
                    required
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    placeholder="예: 원신, 명조, 하이큐"
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">연동 행사</label>
                  <select
                    value={eventId}
                    onChange={(e) => setEventId(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
                  >
                    <option value="none">개별 스튜디오·야외 촬영</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.shortName} ({ev.dateLabel})
                      </option>
                    ))}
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
                  placeholder="예: 12월 서코 일요일 팀코원 및 전담 사진사 모집합니다"
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1.5">구분</label>
                  <select
                    value={purpose}
                    onChange={(e) =>
                      setPurpose(e.target.value as "event" | "studio" | "outdoor")
                    }
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3 py-2.5 text-sm"
                  >
                    <option value="event">행사 팀코</option>
                    <option value="studio">스튜디오</option>
                    <option value="outdoor">야외 촬영</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">날짜</label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">연령 조건</label>
                  <select
                    value={ageLimit}
                    onChange={(e) =>
                      setAgeLimit(e.target.value as "all" | "adult_only")
                    }
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3 py-2.5 text-sm"
                  >
                    <option value="all">연령 무관</option>
                    <option value="adult_only">성인 한정</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">공개 범위</label>
                  <select
                    value={visibility}
                    onChange={(e) =>
                      setVisibility(e.target.value as VisibilityMode)
                    }
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3 py-2.5 text-sm"
                  >
                    <option value="public">전체 공개</option>
                    <option value="members_only">회원만 공개</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">지역 · 장소</label>
                <input
                  type="text"
                  required
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
                />
              </div>

              {/* Dynamic Character Slots Editor */}
              <div className="rounded-xl bg-gray-50 dark:bg-gray-900/70 border border-gray-200 dark:border-gray-800 p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold">모집 슬롯 구성</span>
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
                    className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 cursor-pointer"
                  >
                    + 슬롯 추가
                  </button>
                </div>
                <div className="space-y-2.5">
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
                        className="flex-1 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#181b23] px-3 py-2 text-sm"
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
                        className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#181b23] px-2.5 py-2 text-sm"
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
                        className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#181b23] px-2.5 py-2 text-sm font-semibold"
                      >
                        <option value="open">공석</option>
                        <option value="filled">확정</option>
                      </select>
                      {draftSlots.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraftSlots((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="p-2 text-gray-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">상세 안내</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="집결 시간, 대관비 분담, 의상·가발 기준 등을 적어주세요."
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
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
      {quickImportOpen && (
        <QuickImportModal
          mode="team"
          onClose={() => setQuickImportOpen(false)}
        />
      )}
    </div>
  );
}

export default function TeamBoardPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-sm text-gray-500">
          팀코 보드를 불러오는 중...
        </div>
      }
    >
      <TeamBoardInner />
    </Suspense>
  );
}
