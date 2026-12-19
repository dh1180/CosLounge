"use client";

import { BoardHeading } from "@/components/BoardHeading";
import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, ClipboardPaste, Plus, Search, Trash2, X } from "lucide-react";
import { koreaDate } from "@/lib/events-data";
import { findTeamLinks } from "@/lib/x-teams";
import { getContactEmail } from "@/lib/env";
import { useEventFields } from "@/context/useEventFields";
import { useCosMeet } from "@/context/CosMeetContext";
import { useTeamView } from "@/components/TeamView";
import { TeamCard, TeamCover } from "@/components/TeamCard";
import { QuickImportModal } from "@/components/QuickImportModal";
import { SlotRoleType, VisibilityMode } from "@/lib/types";

async function resizeCover(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error("10MB 이하의 JPG, PNG, WebP 이미지를 선택해 주세요.");
  }
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("이미지를 변환할 수 없어요.");
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/webp", 0.83);
    if (!data.startsWith("data:image/") || data.length > 1200000) throw new Error("더 작은 사진을 선택해 주세요.");
    return data;
  } finally {
    bitmap.close();
  }
}

function TeamBoardInner() {
  const view = useTeamView();
  const [coverImage, setCoverImage] = useState<string>();
  const [processing, setProcessing] = useState(false);
  const [photoError, setPhotoError] = useState("");

  async function pickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPhotoError("");
    setProcessing(true);
    try {
      setCoverImage(await resizeCover(file));
    } catch (error) {
      setPhotoError(error instanceof Error && !(error instanceof DOMException) ? error.message : "사진을 읽지 못했어요. 다른 파일을 선택해 주세요.");
    } finally {
      setProcessing(false);
    }
  }

  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEvent = searchParams.get("event") || "all";

  const {
    events,
    teamPosts,
    isLoggedIn,
    isBlocked,
    setLoginModalOpen,
    createTeamPost,
    showToast,
  } = useCosMeet();

  const [eventFilter, setEventFilter] = useState<string>(initialEvent);
  const [purposeFilter, setPurposeFilter] = useState<string>("all");
  const [onlyOpenSlots, setOnlyOpenSlots] = useState<boolean>(searchParams.get("open") === "1");
  const [searchQuery, setSearchQuery] = useState<string>(searchParams.get("q") || "");
  const [quickImportOpen, setQuickImportOpen] = useState<boolean>(false);

  const [createOpen, setCreateOpen] = useState<boolean>(false);
  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState("");
  const { eventId, event, selectEvent, date: targetDate, setDate: setTargetDate, region, setRegion } = useEventFields(events);
  const [purpose, setPurpose] = useState<"event" | "studio" | "outdoor">("event");
  const [ageLimit, setAgeLimit] = useState<"all" | "adult_only">("all");
  const [visibility, setVisibility] = useState<VisibilityMode>("public");
  const [openChatUrl, setOpenChatUrl] = useState("");
  const [description, setDescription] = useState("");
  const [draftSlots, setDraftSlots] = useState<
    { characterName: string; roleType: SlotRoleType; status: "open" | "filled" }[]
  >([
    { characterName: "모집장 캐릭터", roleType: "cosplayer", status: "filled" },
    { characterName: "모집 캐릭터 1", roleType: "cosplayer", status: "open" },
    { characterName: "팀 전담 사진사", roleType: "photographer", status: "open" },
  ]);

  const filteredPosts = teamPosts.filter((post) => {
    if (isBlocked(post.authorHandle)) return false;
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
      if (!isLoggedIn && post.visibility === "members_only") return post.genre.toLowerCase().includes(q);
      const matchTitle = post.title.toLowerCase().includes(q);
      const matchGenre = post.genre.toLowerCase().includes(q);
      const matchChar = post.slots.some((s) =>
        s.characterName.toLowerCase().includes(q)
      );
      if (!matchTitle && !matchGenre && !matchChar) return false;
    }
    return true;
  });

  const external = findTeamLinks(
    events, { eventFilter, purposeFilter, searchQuery, onlyOpenSlots }, koreaDate(),
    teamPosts.filter((post) => post.visibility === "public").map((post) => post.description)
  );

  const handleOpenCreate = () => {
    if (!isLoggedIn) {
      setLoginModalOpen(true);
      return;
    }
    if (!title && !genre && !targetDate) {
      const type = purposeFilter === "studio" || purposeFilter === "outdoor" ? purposeFilter : "event";
      setPurpose(type);
      selectEvent(type === "event" ? events.find(ev => ev.id === eventFilter)?.id ?? events[0]?.id ?? "none" : "none");
    }
    setCreateOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (processing) return;
    const validSlots = draftSlots.filter((s) => s.characterName.trim());
    if (validSlots.length === 0 || !title.trim() || !genre.trim() || !region.trim() || !description.trim()) {
      showToast("제목, 작품명, 장소, 설명과 모집 배역을 확인해 주세요.");
      return;
    }
    const newId = createTeamPost({
      title,
      genre: genre.trim(),
      coverImage,
      eventId: eventId === "none" ? undefined : eventId,
      purpose,
      targetDate,
      region,
      ageLimit,
      visibility,
      openChatUrl: openChatUrl.trim() || undefined,
      description,
      slots: validSlots.map((s) => ({
        characterName: s.characterName.trim(),
        roleType: s.roleType,
        status: s.status,
      })),
    });
    setCoverImage(undefined);
    setPhotoError("");
    setCreateOpen(false);
    router.push(`/team/${newId}`);
  };

  return (
    <div className="team-board space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--line)]">
        <BoardHeading art="team">
          <h1 className="text-2xl font-bold text-[var(--ink)] tracking-tight">
            팀코 모집
          </h1>
          <p className="text-sm text-[var(--sub)] mt-1">
            함께할 팀을 찾고 빈자리에 지원해 보세요.
          </p>
        </BoardHeading>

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
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] hover:bg-[var(--quiet)] text-[var(--ink)] text-[13.5px] font-semibold transition-colors"
          >
            <ClipboardPaste className="w-4 h-4 text-[var(--accent)]" />
            X 글 불러오기
          </button>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-[13.5px] font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            모집글 작성
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="team-filters cm-panel p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="팀코 검색" value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="작품명 또는 캐릭터 이름 검색"
              className="w-full pl-10 pr-4 py-2 rounded-lg bg-[var(--quiet)] border border-transparent focus:border-[var(--ink)] focus:bg-[var(--surface)] text-sm focus:outline-none transition-colors"
            />
          </div>

          <select
            aria-label="행사" value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-sm font-medium text-[var(--ink)]"
          >
            <option value="all">전체 행사</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.shortName} ({ev.dateLabel})
              </option>
            ))}
          </select>

          <select
            aria-label="촬영 목적" value={purposeFilter}
            onChange={(e) => setPurposeFilter(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-sm font-medium text-[var(--ink)]"
          >
            <option value="all">목적 전체</option>
            <option value="event">행사 팀코</option>
            <option value="studio">스튜디오 촬영</option>
            <option value="outdoor">야외 로케이션</option>
          </select>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-2 text-[13px]">
          <span className="text-[var(--sub)]">
            총 <strong className="tnum text-[var(--ink)]">{filteredPosts.length + external.length}</strong>건
          </span>

          <label className="inline-flex items-center gap-2 font-medium text-[var(--ink)] cursor-pointer">
            <input
              type="checkbox"
              checked={onlyOpenSlots}
              onChange={(e) => setOnlyOpenSlots(e.target.checked)}
              className="w-4 h-4 rounded accent-[var(--accent)]"
            />
            모집 중만 보기
          </label>
          {view.switcher}
        </div>
      </div>

      {onlyOpenSlots && (
        <p className="text-xs text-[var(--sub)]">모집 중만 보기에서는 빈자리가 확인된 코스라운지 글만 보여요.</p>
      )}
      {!filteredPosts.length && !external.length && (
        <div className="empty-results">
          <p>조건에 맞는 팀이 없어요.</p>
          <button onClick={() => {
            setSearchQuery("");
            setPurposeFilter("all");
            setEventFilter("all");
            setOnlyOpenSlots(false);
          }}>조건 초기화</button>
        </div>
      )}
      {filteredPosts.length > 0 && <div className={view.list ? "team-list" : "discovery-grid"}>
        {filteredPosts.map((post) => (
          <TeamCard key={post.id} post={post} />
        ))}
      </div>}

      {external.length > 0 && (
        <section aria-labelledby="x-team-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="x-team-heading" className="text-lg font-bold">
              X 팀코 모집 <span className="text-[var(--accent)]">{external.length}건</span>
            </h2>
            <a target="_blank" rel="noopener noreferrer nofollow"
              href={"https://x.com/search?f=live&q=" + encodeURIComponent("(#팀코모집 OR #팀코_모집) -filter:retweets")}
              className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent)]">
              X 최신 글 <ArrowUpRight size={15} aria-hidden />
            </a>
          </div>
          <p className="text-sm leading-relaxed text-[var(--sub)]">
            외부 모집글이에요. 빈자리와 참여 조건은 X 원문과 답글에서 확인해 주세요.
          </p>
          <ul className={view.list ? "space-y-2" : "grid gap-3 md:grid-cols-2 xl:grid-cols-3"}>
            {external.map((team) => (
              <li key={team.statusId}>
                <a href={team.url} target="_blank" rel="noopener noreferrer nofollow"
                  className="cm-panel flex h-full flex-col gap-2 p-4 transition-colors hover:border-[var(--accent)]">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--sub)]">
                    <span className="rounded-md bg-[var(--wash)] px-2 py-1 text-[var(--accent)]">{team.event}</span>
                    {team.when}
                    <ArrowUpRight size={17} className="ml-auto" aria-hidden />
                  </div>
                  <h3 className="font-bold leading-snug">{team.title} · {team.role}</h3>
                  <p className="text-[13px] leading-relaxed text-[var(--sub)]">{team.note}</p>
                  <span className="mt-auto pt-1 text-xs font-medium text-[var(--sub)]">@{team.handle} · X 원문 보기</span>
                </a>
              </li>
            ))}
          </ul>
          <a href={`mailto:${getContactEmail()}?subject=${encodeURIComponent("X 팀코 모집글 마감·수정·삭제 요청")}`}
            className="inline-block text-xs text-[var(--sub)] underline underline-offset-2">
            마감 알림·링크 수정 및 삭제 요청
          </a>
        </section>
      )}

      {/* Create Team Post Modal */}
      {createOpen && (
        <div className="team-compose fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-7 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-[var(--ink)]">
                팀코 모집글 작성
              </h3>
              <button
                onClick={() => setCreateOpen(false)}
                aria-label="작성 창 닫기"
                className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    작품명
                  </label>
                  <input
                    type="text"
                    required
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    placeholder="예: 원신, 명조, 하이큐"
                    className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    연동 행사
                  </label>
                  <select
                    value={eventId}
                    onChange={(e) => {
                      const id = e.target.value;
                      selectEvent(id);
                      setPurpose(id === "none" ? "studio" : "event");
                    }}
                    className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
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
                <label className="block text-sm font-semibold mb-1.5">
                  제목
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="예: 1월 서코 일요일 팀코원 및 전담 사진사 모집합니다"
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="cover-editor">
                <div className="casting-art">
                  <TeamCover post={{ genre, eventId, targetDate, purpose, coverImage, slots: draftSlots }} />
                </div>
                <div>
                  <strong>대표 사진 <span>(선택)</span></strong>
                  <p>사진이 없으면 작품명과 공석으로 모집 포스터를 만들어요.</p>
                  <p>JPG · PNG · WebP, 최대 10MB</p>
                  <label>
                    {processing ? "변환 중…" : coverImage ? "사진 변경" : "사진 선택"}
                    <input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp"
                      onChange={pickPhoto} disabled={processing} />
                  </label>
                  {coverImage && <button type="button" disabled={processing} onClick={() => {
                    setCoverImage(undefined);
                    setPhotoError("");
                  }}>사진 삭제</button>}
                  {photoError && <p role="alert">{photoError}</p>}
                </div>
              </div>

              <div className="slot-options grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    구분
                  </label>
                  <select
                    value={purpose}
                    onChange={(e) => {
                      const next = e.target.value as typeof purpose;
                      setPurpose(next);
                      if (next !== "event") selectEvent("none");
                      else selectEvent(events.find(ev => ev.id === eventFilter)?.id ?? events[0]?.id ?? "none");
                    }}
                    className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2.5 text-sm"
                  >
                    <option value="event">행사 팀코</option>
                    <option value="studio">스튜디오</option>
                    <option value="outdoor">야외 촬영</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    날짜
                  </label>
                  <input
                    type="date" required min={event?.startDate} max={event?.endDate}
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    연령 조건
                  </label>
                  <select
                    value={ageLimit}
                    onChange={(e) =>
                      setAgeLimit(e.target.value as "all" | "adult_only")
                    }
                    className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2.5 text-sm"
                  >
                    <option value="all">연령 무관</option>
                    <option value="adult_only">성인 한정</option>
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
                    className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2.5 text-sm"
                  >
                    <option value="public">전체 공개</option>
                    <option value="members_only">회원만 공개</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    지역 · 장소
                  </label>
                  <input
                    type="text"
                    required
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    카카오 오픈채팅 링크 (선택)
                  </label>
                  <input
                    type="url"
                    value={openChatUrl}
                    onChange={(e) => setOpenChatUrl(e.target.value)}
                    placeholder="https://open.kakao.com/o/..."
                    className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-[var(--quiet)] border border-[var(--line)] p-4">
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
                    className="text-xs font-semibold text-[var(--accent)]"
                  >
                    + 슬롯 추가
                  </button>
                </div>
                <div className="space-y-2">
                  {draftSlots.map((slot, idx) => (
                    <div key={idx} className="slot-editor flex items-center gap-2">
                      <input
                        type="text"
                        aria-label={`${idx + 1}번 캐릭터 또는 역할`} value={slot.characterName}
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
                        className="flex-1 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-sm"
                        required
                      />
                      <select
                        aria-label={`${idx + 1}번 역할 종류`} value={slot.roleType}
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
                        className="rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 py-2 text-sm"
                      >
                        <option value="cosplayer">코스어</option>
                        <option value="photographer">사진사</option>
                        <option value="supporter">서포터</option>
                      </select>
                      <select
                        aria-label={`${idx + 1}번 모집 상태`} value={slot.status}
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
                        className="rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 py-2 text-sm font-semibold"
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
                          className="p-2 text-[var(--muted)] hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  상세 안내
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="집결 시간, 대관비 분담, 의상·가발 기준 등을 적어주세요."
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[var(--line-strong)] text-sm font-semibold"
                >
                  취소
                </button>
                <button
                  type="submit" disabled={processing}
                  className="px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold"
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
        <div className="p-10 text-center text-sm text-[var(--sub)]">
          팀코 보드를 불러오는 중...
        </div>
      }
    >
      <TeamBoardInner />
    </Suspense>
  );
}
