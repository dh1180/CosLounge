"use client";

import React, { useRef, useState } from "react";
import { ImagePlus, Plus, RefreshCw, Save, Trash2, X } from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { PRO_CATEGORY_META, ProProfile, VisibilityMode } from "@/lib/types";
import { availabilityLabel, profilePrices } from "@/lib/event-listings";
import { IMAGE_ACCEPT, readCropFile } from "@/lib/media-limits";
import { Modal } from "@/components/Modal";
import { ImageCropperModal } from "@/components/ImageCropperModal";

export function EditProProfileModal({
  profile,
  onClose,
}: {
  profile: ProProfile;
  onClose: () => void;
}) {
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const {
    events,
    isSyncingEvents,
    syncOfficialEvents,
    updateProProfile,
    deleteProProfile,
    showToast,
    getUserByHandle,
  } = useCosMeet();

  const [shopName, setShopName] = useState(
    profile.shopName || getUserByHandle(profile.userHandle)?.nickname || profile.userHandle
  );
  const [paused, setPaused] = useState(Boolean(profile.paused));
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState(profile.title);
  const [summary, setSummary] = useState(profile.summary);
  const [region, setRegion] = useState(profile.region);
  const [leadTime, setLeadTime] = useState(profile.leadTime);
  const [basePriceLabel, setBasePriceLabel] = useState(profile.basePriceLabel);
  const [coverImage, setCoverImage] = useState(profile.coverImage || "");
  const [visibility, setVisibility] = useState<VisibilityMode>(
    profile.visibility
  );
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [availableDatesLabel, setAvailableDatesLabel] = useState(
    profile.availableDatesLabel
  );
  const [selectedEvents, setSelectedEvents] = useState<string[]>(
    profile.availableEventIds
  );
  const [tagsInput, setTagsInput] = useState(profile.styleTags.join(", "));
  const [priceItems, setPriceItems] = useState(
    profile.priceItems.map((p) => ({
      name: p.name,
      price: p.price,
      detail: p.detail || "",
    }))
  );

  const toggleEvent = (evId: string) => {
    const next = selectedEvents.includes(evId)
      ? selectedEvents.filter(id => id !== evId) : [...selectedEvents, evId];
    if (availableDatesLabel === availabilityLabel(events, selectedEvents)) {
      setAvailableDatesLabel(availabilityLabel(events, next));
    }
    setSelectedEvents(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || deleting) return;
    const validPrices = profilePrices(priceItems);
    if (!validPrices || [shopName, title, summary, region, leadTime, basePriceLabel, availableDatesLabel].some(value => !value.trim())) {
      showToast("기본 정보와 각 옵션의 이름, 가격을 확인해 주세요.");
      return;
    }
    setSaving(true);
    const saved = await updateProProfile(profile.id, {
      shopName: shopName.trim(),
      paused,
      title: title.trim(),
      summary: summary.trim(),
      region: region.trim(),
      leadTime: leadTime.trim(),
      basePriceLabel: basePriceLabel.trim(),
      coverImage: coverImage || undefined,
      visibility,
      availableDatesLabel: availableDatesLabel.trim(),
      availableEventIds: selectedEvents,
      styleTags: tagsInput
        .split(",")
        .map((t) => t.trim().replace(/^#/, ""))
        .filter(Boolean),
      priceItems: validPrices,
    });
    setSaving(false);
    if (saved) onClose();
  };

  return (
    <Modal label="작업자 프로필 및 예약 일정 수정" closeOnBackdrop={false}
      onClose={() => { if (!saving && !deleting) onClose(); }}
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-6 sm:p-7 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-xs font-bold text-[var(--accent)]">
              {PRO_CATEGORY_META[profile.category].label} · @{profile.userHandle}
            </span>
            <h3 className="text-xl font-bold text-[var(--ink)] mt-0.5">
              작업자 프로필 · 예약 일정 수정
            </h3>
          </div>
          <button
            type="button"
            disabled={saving || deleting}
            aria-label="작업자 프로필 수정 닫기"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} aria-busy={saving || deleting}>
          <fieldset disabled={saving || deleting} className="min-w-0 mt-5 space-y-5">
          <label className="block text-sm font-semibold">
            활동명 / 샵 이름
            <input type="text" required value={shopName}
              onChange={e => setShopName(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-sm"
            />
          </label>
          {/* Dynamic Official Events Selector */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className="text-sm font-semibold text-[var(--ink)]">
                예약 가능한 공식 행사 선택
              </label>
              <button
                type="button"
                onClick={() => void syncOfficialEvents(false)}
                disabled={isSyncingEvents}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isSyncingEvents ? "animate-spin" : ""}`}
                />
                최신 공식 일정 동기화
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {events.map((ev) => {
                const active = selectedEvents.includes(ev.id);
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => toggleEvent(ev.id)}
                    className={`tnum px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                      active
                        ? "border-[var(--accent)] bg-[var(--wash)] text-[var(--accent)]"
                        : "border-[var(--line)] bg-[var(--surface)] text-[var(--sub)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {active ? "✓ " : "+ "}
                    {ev.shortName} ({ev.dateLabel})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Direct / Always-available Schedule Memo */}
          <div>
            <label className="block text-sm font-semibold text-[var(--ink)] mb-1.5">
              예약 가능 일정 · 상시 예약 안내
            </label>
            <input
              type="text"
              required
              value={availableDatesLabel}
              onChange={(e) => setAvailableDatesLabel(e.target.value)}
              placeholder="예: 주말·평일 상시 예약 가능 · 7월 서코 / 8월 일페 접수 중"
              className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[var(--ink)] mb-1.5">
              프로필 한줄 제목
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
            <label className="block text-sm font-semibold text-[var(--ink)] mb-1.5">
              상세 소개
            </label>
            <textarea
              rows={3}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--sub)] mb-1">
                활동 지역
              </label>
              <input
                type="text"
                required
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--sub)] mb-1">
                소요 시간 / 납기
              </label>
              <input
                type="text"
                required
                value={leadTime}
                onChange={(e) => setLeadTime(e.target.value)}
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--sub)] mb-1">
                대표 시작가
              </label>
              <input
                type="text"
                required
                value={basePriceLabel}
                onChange={(e) => setBasePriceLabel(e.target.value)}
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Price Table Editor */}
          <div className="rounded-xl bg-[var(--quiet)] border border-[var(--line)] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[var(--ink)]">
                세부 단가표 수정
              </span>
              <button
                type="button"
                onClick={() =>
                  setPriceItems((prev) => [
                    ...prev,
                    { name: "", price: "", detail: "" },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)]"
              >
                <Plus className="w-3.5 h-3.5" /> 옵션 추가
              </button>
            </div>
            {priceItems.map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
              >
                <input
                  type="text"
                  value={item.name}
                  onChange={(e) =>
                    setPriceItems((prev) =>
                      prev.map((p, i) =>
                        i === idx ? { ...p, name: e.target.value } : p
                      )
                    )
                  }
                  placeholder="옵션명"
                  className="sm:col-span-4 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1.5 text-sm"
                  required
                />
                <input
                  type="text"
                  value={item.price}
                  onChange={(e) =>
                    setPriceItems((prev) =>
                      prev.map((p, i) =>
                        i === idx ? { ...p, price: e.target.value } : p
                      )
                    )
                  }
                  placeholder="가격"
                  className="sm:col-span-3 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1.5 text-sm"
                  required
                />
                <input
                  type="text"
                  value={item.detail}
                  onChange={(e) =>
                    setPriceItems((prev) =>
                      prev.map((p, i) =>
                        i === idx ? { ...p, detail: e.target.value } : p
                      )
                    )
                  }
                  placeholder="세부 설명"
                  className="sm:col-span-4 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1.5 text-sm"
                />
                {priceItems.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setPriceItems((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label={`${idx + 1}번 가격 항목 삭제`}
                    className="sm:col-span-1 p-1.5 text-[var(--muted)] hover:text-[var(--accent)]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[var(--sub)] mb-1">
                대표 커버 사진
              </label>
              <div className="flex items-center gap-3">
                {coverImage && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={coverImage}
                    alt="커버 미리보기"
                    className="w-20 h-14 rounded-lg object-cover border border-[var(--line)] shrink-0"
                  />
                )}
                <input
                  ref={coverInputRef}
                  type="file"
                  accept={IMAGE_ACCEPT}
                  className="hidden"
                  onChange={(e) => readCropFile(e.currentTarget, setCropSrc, showToast)}
                />
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--line-strong)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--ink)]"
                >
                  <ImagePlus className="w-3.5 h-3.5 text-[var(--accent)]" />
                  커버 사진 변경
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--sub)] mb-1">
                예약 접수 중 공개 범위
              </label>
              <select
                aria-label="예약 접수 중 공개 범위"
                value={visibility}
                onChange={(e) =>
                  setVisibility(e.target.value as VisibilityMode)
                }
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-sm"
              >
                <option value="public">전체 공개</option>
                <option value="members_only">회원만 공개</option>
              </select>
              <label className="mt-3 flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={paused} onChange={e => setPaused(e.target.checked)} />
                잠시 휴식
              </label>
              <p className="mt-1 text-xs text-[var(--sub)]">
                휴식 중에는 본인만 프로필을 볼 수 있고 신규 작업 의뢰를 받지 않아요. 해제하면 위 공개 범위로 돌아갑니다.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--sub)] mb-1">
              강점 태그 (쉼표로 구분)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2 text-sm"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--line)]">
            <button
              type="button"
              disabled={deleting}
              onClick={async () => {
                if (
                  !window.confirm(
                    "이 작업자 프로필을 삭제하시겠습니까? 삭제 후 복구할 수 없습니다."
                  )
                ) {
                  return;
                }
                setDeleting(true);
                const ok = await deleteProProfile(profile.id);
                setDeleting(false);
                if (ok) onClose();
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[var(--line)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--sub)] hover:text-[var(--accent)] disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              프로필 삭제
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[var(--line-strong)] text-sm font-semibold"
              >
                취소
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold"
              >
                <Save className="w-4 h-4" />
                {saving ? "저장 중..." : "변경 사항 저장"}
              </button>
            </div>
          </div>
          </fieldset>
        </form>
      </div>

      {cropSrc && (
        <ImageCropperModal
          imageSrc={cropSrc}
          shape="rect"
          aspect={4 / 3}
          title="작업자 대표 커버 영역 조정"
          onCancel={() => setCropSrc(null)}
          onConfirm={(croppedUrl) => {
            setCoverImage(croppedUrl);
            setCropSrc(null);
          }}
        />
      )}
    </Modal>
  );
}
