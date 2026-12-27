"use client";

import { Modal } from "@/components/Modal";

import React, { useState } from "react";
import { Plus, Save, Trash2, X } from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { isListingDate, koreaDate } from "@/lib/events-data";
import {
  SlotRoleType,
  SlotStatus,
  TeamPost,
  TeamSlot,
  VisibilityMode,
} from "@/lib/types";

export function EditTeamPostModal({
  post,
  onClose,
}: {
  post: TeamPost;
  onClose: () => void;
}) {
  const { events, updateTeamPost, showToast } = useCosMeet();

  const [title, setTitle] = useState(post.title);
  const [genre, setGenre] = useState(post.genre);
  const today = koreaDate();
  const [eventId, setEventId] = useState(post.purpose === "event" ? post.eventId ?? "none" : "none");
  const selectedEvent = events.find(ev => ev.id === eventId);
  const [purpose, setPurpose] = useState<"event" | "studio" | "outdoor">(
    post.purpose
  );
  const [targetDate, setTargetDate] = useState(post.targetDate);
  const [region, setRegion] = useState(post.region);
  const [ageLimit, setAgeLimit] = useState<"all" | "adult_only">(
    post.ageLimit
  );
  const [visibility, setVisibility] = useState<VisibilityMode>(post.visibility);
  const [openChatUrl, setOpenChatUrl] = useState(post.openChatUrl ?? "");
  const [description, setDescription] = useState(post.description);
  const [originalSlots] = useState(() => post.slots);
  const [slots, setSlots] = useState<TeamSlot[]>(() => originalSlots.map(s => ({ ...s })));
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (purpose === "event" && eventId === "none") {
      showToast("행사를 선택하거나 개별 촬영으로 변경해 주세요.");
      return;
    }
    if (!isListingDate(targetDate, selectedEvent)) {
      showToast("모집 날짜를 다시 확인해 주세요.");
      return;
    }
    const validSlots = slots.filter((s) => s.characterName.trim());
    if (validSlots.length !== slots.length) {
      showToast("이름이 비어 있는 배역을 채우거나 삭제해 주세요.");
      return;
    }
    if (
      validSlots.length === 0 ||
      !title.trim() ||
      !genre.trim() ||
      !region.trim() ||
      !description.trim()
    ) {
      showToast("제목, 작품명, 장소, 설명과 최소 1개 이상의 모집 슬롯을 입력해 주세요.");
      return;
    }

    setSaving(true);
    try {
      const ok = await updateTeamPost(post.id, {
        title: title.trim(),
        genre: genre.trim(),
        eventId: eventId === "none" ? undefined : eventId,
        purpose,
        targetDate,
        region: region.trim(),
        ageLimit,
        visibility,
        openChatUrl: openChatUrl.trim() || undefined,
        description: description.trim(),
        slots: validSlots.map((s) => ({
          ...s,
          characterName: s.characterName.trim(),
          note: s.note?.trim() || undefined,
          matchedHandle:
            s.status === "filled" && s.matchedHandle
              ? s.matchedHandle.replace(/^@+/, "").trim() || undefined
              : undefined,
        })),
      }, originalSlots);
      if (ok) onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal label="팀코 모집글 수정"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      onClose={() => { if (!saving) onClose(); }}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-6 sm:p-7 shadow-2xl my-8 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-[var(--line)]">
          <h3 className="text-xl font-bold text-[var(--ink)]">
            팀코 모집글 수정
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="닫기"
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} aria-busy={saving}>
          <fieldset disabled={saving} className="min-w-0 mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
                작품명 *
              </label>
              <input
                type="text"
                required
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
                연동 행사
              </label>
              <select
                required value={purpose === "event" && eventId === "none" ? "" : eventId}
                onChange={(e) => {
                  const id = e.target.value;
                  setEventId(id);
                  const found = events.find((ev) => ev.id === id);
                  if (found) {
                    setPurpose("event");
                    setTargetDate(found.startDate < today ? today : found.startDate);
                    setRegion(found.venue);
                  } else if (purpose === "event") {
                    setPurpose("studio");
                  }
                }}
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2 text-sm"
              >
                <option value="" disabled>행사를 직접 선택하세요</option>
                <option value="none">개별 스튜디오·야외 촬영</option>
                {eventId !== "none" && !selectedEvent && (
                  <option value={eventId}>기존 연동 행사 유지</option>
                )}
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.shortName} ({ev.dateLabel})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
              제목 *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2 text-sm"
            />
          </div>

          <div className="slot-options grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
                구분
              </label>
              <select
                value={purpose}
                onChange={(e) => {
                  const next = e.target.value as TeamPost["purpose"];
                  setPurpose(next);
                  if (next !== "event") setEventId("none");
                }}
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 py-2 text-sm"
              >
                <option value="event">행사 팀코</option>
                <option value="studio">스튜디오</option>
                <option value="outdoor">야외 촬영</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
                날짜 *
              </label>
              <input
                type="date"
                required
                min={selectedEvent && selectedEvent.startDate > today ? selectedEvent.startDate : today}
                max={selectedEvent?.endDate}
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
                연령 조건
              </label>
              <select
                value={ageLimit}
                onChange={(e) =>
                  setAgeLimit(e.target.value as "all" | "adult_only")
                }
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 py-2 text-sm"
              >
                <option value="all">연령 무관</option>
                <option value="adult_only">성인 한정</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
                공개 범위
              </label>
              <select
                value={visibility}
                onChange={(e) =>
                  setVisibility(e.target.value as VisibilityMode)
                }
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 py-2 text-sm"
              >
                <option value="public">전체 공개</option>
                <option value="members_only">회원만 공개</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
                지역 · 장소 *
              </label>
              <input
                type="text"
                required
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
                카카오 오픈채팅 링크 (선택)
              </label>
              <input
                type="url"
                value={openChatUrl}
                onChange={(e) => setOpenChatUrl(e.target.value)}
                placeholder="https://open.kakao.com/o/..."
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          {/* Slots editor */}
          <div className="rounded-xl bg-[var(--quiet)] border border-[var(--line)] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--ink)]">
                모집 슬롯 관리 (확정 시 @아이디 연결 가능)
              </span>
              <button
                type="button"
                onClick={() =>
                  setSlots((prev) => [
                    ...prev,
                    {
                      id: `draft-${Date.now()}-${prev.length}`,
                      characterName: "",
                      roleType: "cosplayer",
                      status: "open",
                    },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)]"
              >
                <Plus className="w-3.5 h-3.5" />
                슬롯 추가
              </button>
            </div>

            {slots.map((slot, idx) => (
              <div
                key={slot.id}
                className="rounded-lg bg-[var(--surface)] border border-[var(--line)] p-2.5 space-y-2"
              >
                <div className="slot-editor flex items-center gap-2 flex-wrap">
                  <input
                    type="text"
                    required
                    aria-label={`${idx + 1}번 캐릭터 또는 역할`} value={slot.characterName}
                    onChange={(e) =>
                      setSlots((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, characterName: e.target.value }
                            : item
                        )
                      )
                    }
                    placeholder="캐릭터명 또는 역할"
                    className="flex-1 min-w-[140px] rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-sm"
                  />
                  <select
                    aria-label={`${idx + 1}번 역할 종류`} value={slot.roleType}
                    onChange={(e) =>
                      setSlots((prev) =>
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
                    className="rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-2 py-1.5 text-xs"
                  >
                    <option value="cosplayer">코스어</option>
                    <option value="photographer">사진사</option>
                    <option value="supporter">서포터</option>
                  </select>
                  <select
                    aria-label={`${idx + 1}번 모집 상태`} value={slot.status}
                    onChange={(e) =>
                      setSlots((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, status: e.target.value as SlotStatus }
                            : item
                        )
                      )
                    }
                    className="rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-2 py-1.5 text-xs font-semibold"
                  >
                    <option value="open">공석</option>
                    <option value="pending">조율 중</option>
                    <option value="filled">확정</option>
                  </select>
                  {slots.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSlots((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="슬롯 삭제"
                      className="p-1.5 text-[var(--muted)] hover:text-[var(--accent)]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={slot.note ?? ""}
                    onChange={(e) =>
                      setSlots((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, note: e.target.value } : item
                        )
                      )
                    }
                    placeholder="슬롯 메모 (예: 키 170↑ 우대, 의상 버전)"
                    className="rounded-lg border border-[var(--line)] bg-[var(--quiet)] px-2.5 py-1.5 text-xs"
                  />
                  {slot.status === "filled" && (
                    <input
                      type="text"
                      value={slot.matchedHandle ?? ""}
                      onChange={(e) =>
                        setSlots((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, matchedHandle: e.target.value }
                              : item
                          )
                        )
                      }
                      placeholder="확정 멤버 @아이디 (선택)"
                      className="rounded-lg border border-[var(--line)] bg-[var(--quiet)] px-2.5 py-1.5 text-xs"
                    />
                  )}
                </div>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
              상세 안내 *
            </label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[var(--line-strong)] text-sm font-semibold"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 text-white text-sm font-semibold"
            >
              <Save className="w-4 h-4" />
              {saving ? "저장 중..." : "변경 사항 저장"}
            </button>
          </div>
          </fieldset>
        </form>
      </div>
    </Modal>
  );
}
