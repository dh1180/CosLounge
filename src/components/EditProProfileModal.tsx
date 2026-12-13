"use client";

import React, { useState } from "react";
import { Plus, RefreshCw, Save, Trash2, X } from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { PRO_CATEGORY_META, ProProfile } from "@/lib/types";

export function EditProProfileModal({
  profile,
  onClose,
}: {
  profile: ProProfile;
  onClose: () => void;
}) {
  const {
    events,
    isSyncingEvents,
    syncOfficialEvents,
    updateProProfile,
  } = useCosMeet();

  const [title, setTitle] = useState(profile.title);
  const [summary, setSummary] = useState(profile.summary);
  const [region, setRegion] = useState(profile.region);
  const [leadTime, setLeadTime] = useState(profile.leadTime);
  const [basePriceLabel, setBasePriceLabel] = useState(profile.basePriceLabel);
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
    setSelectedEvents((prev) =>
      prev.includes(evId) ? prev.filter((id) => id !== evId) : [...prev, evId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validPrices = priceItems.filter((p) => p.name.trim() && p.price.trim());
    updateProProfile(profile.id, {
      title: title.trim(),
      summary: summary.trim(),
      region: region.trim(),
      leadTime: leadTime.trim(),
      basePriceLabel: basePriceLabel.trim(),
      availableDatesLabel: availableDatesLabel.trim(),
      availableEventIds: selectedEvents,
      styleTags: tagsInput
        .split(",")
        .map((t) => t.trim().replace(/^#/, ""))
        .filter(Boolean),
      priceItems:
        validPrices.length > 0
          ? validPrices
          : [{ name: "기본 작업", price: basePriceLabel.trim(), detail: "" }],
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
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
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Dynamic Official Events Selector */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className="text-sm font-semibold text-[var(--ink)]">
                예약 가능한 공식 행사 선택 (6월 이후 일정 포함)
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
                    className="sm:col-span-1 p-1.5 text-[var(--muted)] hover:text-[var(--accent)]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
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
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold"
            >
              <Save className="w-4 h-4" />
              변경 사항 저장
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
