"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ClipboardPaste,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { koreaDate } from "@/lib/events-data";
import { Modal } from "@/components/Modal";
import { importedStatusIds } from "@/lib/x-teams";
import {
  ParsedPromoDraft,
  ParsedTeamDraft,
  parsePromoTweetText,
  parseTeamTweetText,
  selectDraftEvent,
} from "@/lib/x-parser";
import { ROLE_LABEL_MAP, SlotRoleType, VisibilityMode } from "@/lib/types";

const SAMPLE_TEAM_TWEET = `1월 서코 토요일 [원신] 수메르 아카데미아 팀코원 & 진사님 모십니다!
성인 한정 / 즐코·싱크 밸런스로 편하게 촬영하고 교류해요 ✨
확정: 나히다(본인), 알하이탐(확정)
공석: 카베(공석), 타이나리(공석), 사이노(공석), 팀 전담 사진사(공석)`;

const SAMPLE_PROMO_TWEET = `#코스친소 #트친소
서울/수도권 위주 활동하는 코스어입니다!
주력 장르: 원신, 붕괴: 스타레일, 명조, 프리렌
즐코·퀄코 밸런스 지향하고 1월 서코 / 2월 일페 양일 참여 예정이에요!
#흔적선팔 #맞팔환영 #팀코환영 #스튜디오촬영`;

export function QuickImportModal({
  mode,
  onClose,
}: {
  mode: "team" | "promo";
  onClose: () => void;
}) {
  const router = useRouter();
  const {
    events,
    teamPosts,
    currentUser,
    createTeamPost,
    upsertPromoProfile,
  } = useCosMeet();

  const [rawText, setRawText] = useState("");
  const [teamDraft, setTeamDraft] = useState<ParsedTeamDraft | null>(null);
  const [promoDraft, setPromoDraft] = useState<ParsedPromoDraft | null>(null);
  const [visibility, setVisibility] = useState<VisibilityMode | "">(mode === "team" ? "public" : currentUser?.visibility ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const selectedEvent = events.find(event => event.id === teamDraft?.eventId);
  const today = koreaDate();
  const haveOpenSlots = !!teamDraft?.slots.some(slot => slot.status === "open" && slot.characterName.trim());

  function analyze(text: string) {
    if (!text.trim() || saving) return;
    setError("");
    setConfirmed(false);
    if (mode === "team") {
      setTeamDraft(parseTeamTweetText(text, events));
    } else {
      setVisibility(currentUser?.visibility ?? "");
      setPromoDraft(parsePromoTweetText(text, currentUser));
    }
  }

  const handleFillSample = () => {
    const sample = mode === "team" ? SAMPLE_TEAM_TWEET : SAMPLE_PROMO_TWEET;
    setRawText(sample);
    analyze(sample);
  };

  const handleSubmitTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamDraft || !visibility || saving) return;
    if (!haveOpenSlots) return setError("모집할 공석을 하나 이상 입력해 주세요.");
    if (teamDraft.purpose === "event" && !selectedEvent) return setError("연동할 행사를 선택해 주세요.");
    if (teamDraft.targetDate < koreaDate() || (selectedEvent &&
      (teamDraft.targetDate < selectedEvent.startDate || teamDraft.targetDate > selectedEvent.endDate))) {
      return setError("선택한 행사와 날짜를 다시 확인해 주세요.");
    }
    const sourceXId = teamDraft.sourceXUrl.split("/").at(-1) || undefined;
    if (sourceXId && teamPosts.some(post => importedStatusIds(post).includes(sourceXId))) {
      return setError("이미 등록한 X 원문이에요. 기존 모집글을 확인해 주세요.");
    }
    setSaving(true);
    setError("");
    try {
      const newId = await createTeamPost({
        sourceXId,
        title: teamDraft.title.trim(),
        genre: teamDraft.genre.trim(),
        eventId: selectedEvent?.id,
        purpose: teamDraft.purpose,
        targetDate: teamDraft.targetDate,
        region: teamDraft.region.trim(),
        ageLimit: teamDraft.ageLimit,
        openChatUrl: teamDraft.openChatUrl || undefined,
        visibility,
        description: teamDraft.description.trim(),
        slots: teamDraft.slots.filter(s => s.characterName.trim()).map(s => ({
          ...s, characterName: s.characterName.trim(),
        })),
      });
      if (!newId) return setError("모집글을 저장하지 못했어요. 입력 내용을 확인하고 다시 시도해 주세요.");
      onClose();
      router.push(`/team/${newId}`);
    } catch {
      setError("모집글을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoDraft || saving) return;
    if (!currentUser) return setError("로그인이 필요해요.");
    if (!confirmed || !visibility || !promoDraft.ageGroup) return setError("연령과 공개 범위를 확인해 주세요.");
    setSaving(true);
    setError("");
    try {
      const result = await upsertPromoProfile({
        ...promoDraft,
        ageGroup: currentUser.ageGroup || promoDraft.ageGroup,
        handle: currentUser.handle,
        xHandle: currentUser.xVerified ? currentUser.xHandle : promoDraft.xHandle.trim(),
        visibility,
      });
      if (!result.ok) return setError(result.error || "프로필을 저장하지 못했어요.");
      onClose();
    } catch {
      setError("프로필을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal label={mode === "team" ? "X 팀코 모집글 가져오기" : "X 코스친소 가져오기"}
      closeOnBackdrop={false} onClose={() => { if (!saving) onClose(); }}
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
      <fieldset disabled={saving} aria-busy={saving} className="min-w-0 w-full max-w-2xl rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-6 sm:p-7 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-400">
              <Sparkles className="w-3.5 h-3.5" />
              본인 작성 글 10초 간편 가져오기 (무단 크롤링 없음)
            </span>
            <h3 className="text-xl font-bold text-gray-950 dark:text-white mt-1">
              {mode === "team"
                ? "X 팀코 모집글 붙여넣기 10초 등록"
                : "X 트친소 · 바이오 붙여넣기 10초 프로필 등록"}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              {mode === "team"
                ? "X에 올린 본인 팀코 모집글(또는 링크+본문)을 붙여넣으면 행사·작품·캐릭터 슬롯을 자동 추출해 드립니다."
                : "X 트친소 글이나 프로필 소개를 붙여넣으면 주력 장르·성향·태그를 자동으로 정리해 카드로 만들어 드립니다."}
            </p>
          </div>
          <button
            type="button"
            aria-label="간편 등록 닫기"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step 1: Paste Box */}
        <div className="mt-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-1.5">
              <ClipboardPaste className="w-4 h-4 text-indigo-600" />
              본인 X 게시글 텍스트 / 링크 붙여넣기
            </label>
            <button
              type="button"
              onClick={handleFillSample}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              예시 트윗으로 바로 테스트하기
            </button>
          </div>

          <textarea
            rows={4}
            value={rawText}
            aria-label="본인 X 게시글 텍스트"
            onChange={(e) => {
              setRawText(e.target.value);
              setTeamDraft(null);
              setPromoDraft(null);
              setError("");
            }}
            placeholder={
              mode === "team"
                ? "예: 1월 서코 토요일 [원신] 팀코 모집합니다! 확정: 푸리나(본인) / 공석: 느비예트(공석), 나비아(공석), 진사님 구함..."
                : "예: #코스친소 서울권 성인 코스어 @아이디 입니다! 주력: 원신, 스타레일, 즐코 위주, 1월 서코 참여..."
            }
            className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-[#111318] px-4 py-3 text-sm focus:outline-none focus:border-indigo-600"
          />

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => analyze(rawText)}
              disabled={!rawText.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-sm font-semibold cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              10초 자동 분석하기
            </button>
          </div>
        </div>

        {/* Step 2A: Parsed Team Form */}
        {mode === "team" && teamDraft && (
          <form
            onSubmit={handleSubmitTeam}
            className="mt-6 pt-5 border-t border-gray-200 dark:border-gray-800 space-y-4"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--accent)]">
              <CheckCircle2 className="w-4 h-4" />
              자동 분석 완료! 아래 항목을 가볍게 확인한 뒤 바로 등록하세요.
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  작품명 (장르)
                </label>
                <input
                  type="text"
                  required
                  aria-label="작품명" value={teamDraft.genre}
                  onChange={(e) =>
                    setTeamDraft({ ...teamDraft, genre: e.target.value })
                  }
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  연동 행사
                </label>
                <select
                  required aria-label="연동 행사"
                  value={teamDraft.purpose === "event" ? selectedEvent?.id ?? "" : teamDraft.purpose}
                  onChange={(e) => {
                    const value = e.target.value;
                    const draft = selectDraftEvent(teamDraft, events.find(event => event.id === value), today);
                    setTeamDraft(value === "outdoor" ? { ...draft, purpose: "outdoor" } : draft);
                  }}
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3 py-2 text-sm"
                >
                  <option value="" disabled>행사 또는 촬영 유형 선택</option>
                  <option value="studio">개별 스튜디오 촬영</option>
                  <option value="outdoor">개별 야외 촬영</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.shortName} ({ev.dateLabel})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                모집 제목
              </label>
              <input
                type="text"
                required
                aria-label="모집 제목" value={teamDraft.title}
                onChange={(e) =>
                  setTeamDraft({ ...teamDraft, title: e.target.value })
                }
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  날짜
                </label>
                <input
                  type="date"
                  required
                  min={selectedEvent && selectedEvent.startDate > today ? selectedEvent.startDate : today}
                  max={selectedEvent?.endDate}
                  aria-label="모집 날짜"
                  value={teamDraft.targetDate}
                  onChange={(e) =>
                    setTeamDraft({ ...teamDraft, targetDate: e.target.value })
                  }
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  연령 조건
                </label>
                <select
                  aria-label="연령 조건" value={teamDraft.ageLimit}
                  onChange={(e) =>
                    setTeamDraft({
                      ...teamDraft,
                      ageLimit: e.target.value as "all" | "adult_only",
                    })
                  }
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3 py-2 text-sm"
                >
                  <option value="all">연령 무관</option>
                  <option value="adult_only">성인 한정</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  공개 범위
                </label>
                <select
                  required aria-label="공개 범위" value={visibility}
                  onChange={(e) =>
                    setVisibility(e.target.value as VisibilityMode)
                  }
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3 py-2 text-sm"
                >
                  <option value="public">전체 공개</option>
                  <option value="members_only">회원만 공개</option>
                </select>
              </div>
            </div>

            <label className="block text-sm font-semibold">장소
              <input required value={teamDraft.region} onChange={e => setTeamDraft({ ...teamDraft, region: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] p-2 text-sm" />
            </label>
            <label className="block text-sm font-semibold">상세 안내
              <textarea required rows={4} value={teamDraft.description}
                onChange={e => setTeamDraft({ ...teamDraft, description: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] p-2 text-sm" />
            </label>
            {teamDraft.sourceXUrl && <p className="text-xs break-all">중복 확인용 원문 · {teamDraft.sourceXUrl}</p>}
            {/* Extracted Slots */}
            <div className="rounded-xl bg-gray-50 dark:bg-[#111318] border border-gray-200 dark:border-gray-800 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold">
                  자동 추출된 슬롯 ({teamDraft.slots.length}개)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setTeamDraft({
                      ...teamDraft,
                      slots: [
                        ...teamDraft.slots,
                        {
                          characterName: "",
                          roleType: "cosplayer",
                          status: "open",
                        },
                      ],
                    })
                  }
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 cursor-pointer"
                >
                  + 슬롯 추가
                </button>
              </div>

              {!haveOpenSlots && <p className="text-sm text-[var(--accent)]">확인된 공석이 없어요. 모집 중인 배역만 직접 추가해 주세요.</p>}
              {teamDraft.slots.map((slot, idx) => (
                <div key={idx} className="slot-editor flex items-center gap-2">
                  <input
                    type="text"
                    aria-label={`${idx + 1}번 캐릭터 또는 역할`} value={slot.characterName}
                    onChange={(e) =>
                      setTeamDraft({
                        ...teamDraft,
                        slots: teamDraft.slots.map((s, i) =>
                          i === idx ? { ...s, characterName: e.target.value } : s
                        ),
                      })
                    }
                    className="flex-1 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#181b23] px-3 py-1.5 text-sm"
                    required
                  />
                  <select
                    aria-label={`${idx + 1}번 역할 종류`} value={slot.roleType}
                    onChange={(e) =>
                      setTeamDraft({
                        ...teamDraft,
                        slots: teamDraft.slots.map((s, i) =>
                          i === idx
                            ? { ...s, roleType: e.target.value as SlotRoleType }
                            : s
                        ),
                      })
                    }
                    className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#181b23] px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <option value="cosplayer">코스어</option>
                    <option value="photographer">사진사</option>
                    <option value="supporter">서포터</option>
                  </select>
                  <select
                    aria-label={`${idx + 1}번 모집 상태`} value={slot.status}
                    onChange={(e) =>
                      setTeamDraft({
                        ...teamDraft,
                        slots: teamDraft.slots.map((s, i) =>
                          i === idx
                            ? { ...s, status: e.target.value as "open" | "filled" }
                            : s
                        ),
                      })
                    }
                    className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#181b23] px-2.5 py-1.5 text-xs font-bold"
                  >
                    <option value="open">공석</option>
                    <option value="filled">확정</option>
                  </select>
                  {teamDraft.slots.length > 1 && (
                    <button
                      type="button"
                      aria-label={`${idx + 1}번 배역 삭제`}
                      onClick={() =>
                        setTeamDraft({
                          ...teamDraft,
                          slots: teamDraft.slots.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-1.5 text-gray-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-sm font-semibold cursor-pointer"
              >
                취소
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
              >
                {saving ? "저장 중…" : "바로 등록하고 모집표 뽑기"}
              </button>
            </div>
          </form>
        )}

        {/* Step 2B: Parsed Promo Form */}
        {mode === "promo" && promoDraft && (
          <form
            onSubmit={handleSubmitPromo}
            onChange={event => {
              if (event.target.getAttribute("name") !== "confirmProfile") setConfirmed(false);
            }}
            className="mt-6 pt-5 border-t border-gray-200 dark:border-gray-800 space-y-4"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--accent)]">
              <CheckCircle2 className="w-4 h-4" />
              성향과 장르를 추출했어요. 연령과 공개 범위는 기존 프로필 설정이 유지돼요.
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  활동 닉네임
                </label>
                <input
                  type="text"
                  required
                  aria-label="활동 닉네임" value={promoDraft.nickname}
                  onChange={(e) =>
                    setPromoDraft({ ...promoDraft, nickname: e.target.value })
                  }
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  X (트위터) 계정
                </label>
                <input
                  type="text"
                  value={promoDraft.xHandle}
                  readOnly={currentUser?.xVerified}
                  pattern="@?[A-Za-z0-9_]{1,15}"
                  aria-label="X 계정"
                  onChange={(e) =>
                    setPromoDraft({ ...promoDraft, xHandle: e.target.value })
                  }
                  placeholder="@handle"
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                코스친소 한줄 헤드라인
              </label>
              <input
                type="text"
                required
                aria-label="한줄 소개" value={promoDraft.headline}
                onChange={(e) =>
                  setPromoDraft({ ...promoDraft, headline: e.target.value })
                }
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  활동 지역
                </label>
                <input
                  type="text"
                  aria-label="활동 지역" value={promoDraft.region}
                  onChange={(e) =>
                    setPromoDraft({ ...promoDraft, region: e.target.value })
                  }
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  활동 성향
                </label>
                <select
                  aria-label="활동 성향" value={promoDraft.playStyle}
                  onChange={(e) =>
                    setPromoDraft({
                      ...promoDraft,
                      playStyle: e.target.value as ParsedPromoDraft["playStyle"],
                    })
                  }
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3 py-2 text-sm"
                >
                  <option value="즐코 위주">즐코 위주</option>
                  <option value="즐코·퀄코 밸런스">즐코·퀄코 밸런스</option>
                  <option value="퀄코·싱크 중심">퀄코·싱크 중심</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  공개 범위
                </label>
                <select
                  disabled={!!currentUser?.visibility} required aria-label="공개 범위" value={visibility}
                  onChange={(e) =>
                    setVisibility(e.target.value as VisibilityMode)
                  }
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3 py-2 text-sm"
                >
                  <option value="" disabled>공개 범위 선택</option>
                  <option value="public">전체 공개</option>
                  <option value="members_only">회원만 공개</option>
                </select>
                <p className="mt-1 text-xs text-[var(--sub)]">기존 공개 범위를 유지해요. 변경은 설정에서 할 수 있어요.</p>
              </div>
            </div>

            <label className="block text-sm font-semibold">소개
              <textarea rows={4} maxLength={220} value={promoDraft.bio}
                onChange={e => setPromoDraft({ ...promoDraft, bio: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] p-2 text-sm" />
            </label>
            <label className="block text-sm font-semibold">연령
              <select required disabled={!!currentUser?.ageGroup} value={promoDraft.ageGroup}
                onChange={e => setPromoDraft({ ...promoDraft, ageGroup: e.target.value as ParsedPromoDraft["ageGroup"] })}
                className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] p-2 text-sm">
                <option value="" disabled>직접 선택하세요</option>
                <option value="minor">미성년자</option>
                <option value="adult">성인</option>
              </select>
            </label>
            <div className="rounded-xl bg-gray-50 dark:bg-[#111318] border border-gray-200 dark:border-gray-800 p-4 space-y-2 text-sm">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-gray-500 mr-1">
                  인식된 역할:
                </span>
                {promoDraft.roles.map((r) => (
                  <span
                    key={r}
                    className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold"
                  >
                    {ROLE_LABEL_MAP[r]}
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-gray-500 mr-1">
                  추출된 주력 장르:
                </span>
                {promoDraft.mainGenres.map((g) => (
                  <span
                    key={g}
                    className="px-2 py-0.5 rounded-md bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-700 text-xs font-semibold"
                  >
                    {g}
                  </span>
                ))}
              </div>
              <p>교류 태그 · {promoDraft.socialTags.join(", ")}</p>
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="confirmProfile" required checked={confirmed}
                onChange={e => setConfirmed(e.target.checked)} className="mt-1" />
              연령과 공개 범위를 확인했고 위 내용으로 프로필을 업데이트합니다.
            </label>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-sm font-semibold cursor-pointer"
              >
                취소
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
              >
                {saving ? "저장 중…" : "코스친소 카드 등록하기"}
              </button>
            </div>
          </form>
        )}
        {error && <p role="alert" className="mt-3 text-sm text-rose-600">{error}</p>}
      </fieldset>
    </Modal>
  );
}
