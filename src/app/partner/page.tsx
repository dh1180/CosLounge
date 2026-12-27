"use client";

import { availabilityLabel, profilePrices } from "@/lib/event-listings";
import { proCover } from "@/lib/mascots";
import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Copy,
  ImagePlus,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { PRO_CATEGORY_META, ProCategory } from "@/lib/types";
import { IMAGE_ACCEPT, readCropFile } from "@/lib/media-limits";
import { ImageCropperModal } from "@/components/ImageCropperModal";

const GUARANTEES = [
  "수수료 없이 기존처럼 1:1 채팅이나 오픈채팅으로 직접 조율·정산해요.",
  "서코·일페 등 참여 가능한 행사만 체크해 두면 해당 행사 코스어에게 바로 보여져요.",
  "X 바이오에 걸어둘 수 있는 나만의 단가표·포트폴리오 링크(coslounge.com/@아이디)가 생겨요.",
  "언제든 내용을 수정하거나 잠시 휴식(비공개) 상태로 바꿀 수 있어요.",
];

export default function PartnerOnboardingPage() {
  const router = useRouter();
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const {
    backendMode,
    events,
    isSyncingEvents,
    syncOfficialEvents,
    currentUser,
    setLoginModalOpen,
    createProProfile,
    showToast,
  } = useCosMeet();

  const [category, setCategory] = useState<ProCategory>("makeup");
  // Profile details may arrive after the first render. Keep any edits made meanwhile.
  const [nameDraft, setShopName] = useState<string>();
  const [handleDraft, setHandle] = useState<string>();
  const [xDraft, setXHandle] = useState<string>();
  const [chatDraft, setOpenChatUrl] = useState<string>();
  const shopName = nameDraft ?? currentUser?.nickname ?? "";
  const handle = handleDraft ?? currentUser?.handle ?? "";
  const xHandle = xDraft ?? currentUser?.xHandle ?? "";
  const openChatUrl = chatDraft ?? currentUser?.openChatUrl ?? "";
  const [coverImage, setCoverImage] = useState<string | undefined>(undefined);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [region, setRegion] = useState("");
  const [leadTime, setLeadTime] = useState("");
  const [basePriceLabel, setBasePriceLabel] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [priceItems, setPriceItems] = useState<
    { name: string; price: string; detail: string }[]
  >([{ name: "", price: "", detail: "" }]);

  const toggleEvent = (evId: string) => {
    setSelectedEvents((prev) =>
      prev.includes(evId) ? prev.filter((id) => id !== evId) : [...prev, evId]
    );
  };

  const [saving, setSaving] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (!currentUser) {
      setLoginModalOpen(true);
      return;
    }
    const validPrices = profilePrices(priceItems);
    if (!validPrices || [shopName, title, summary, region, leadTime, basePriceLabel].some(value => !value.trim())) {
      showToast("기본 정보와 각 옵션의 이름, 가격을 확인해 주세요.");
      return;
    }

    setSaving(true);
    const created = await createProProfile({
      category,
      shopName: shopName.trim(),
      handle:
        backendMode === "supabase"
          ? currentUser.handle
          : handle.trim() || currentUser.handle,
      xHandle: xHandle.trim() || undefined,
      openChatUrl: openChatUrl.trim() || undefined,
      coverImage,
      title: title.trim(),
      summary: summary.trim(),
      region: region.trim(),
      leadTime: leadTime.trim(),
      basePriceLabel: basePriceLabel.trim(),
      priceItems: validPrices,
      styleTags: tagsInput
        .split(",")
        .map((t) => t.trim().replace(/^#/, ""))
        .filter(Boolean),
      availableEventIds: selectedEvents,
      availableDatesLabel: availabilityLabel(events, selectedEvents),
    });

    if (created) router.push(`/pro/${category}`);
    else setSaving(false);
  };

  const handleCopyDmTemplate = async () => {
    const partnerUrl = `${window.location.origin}/partner`;
    const dmText = `안녕하세요! 국내 코스프레 팀코·메쿠·사진·가발·수주 통합 플랫폼 '코스라운지(CosLounge)'입니다.\nX에서 올려주신 작업물 보고 너무 멋져서 프로필 등록을 정중히 제안드려요!\n\n• 수수료 0원 (기존처럼 직접 정산 · 오픈채팅 연결 가능)\n• 서코·일페 등 행사별 예약 가능 일정 & 단가표 한 페이지 정리\n• X 바이오용 고유 링크(/@아이디) 무료 제공\n\n관심 있으시면 아래에서 가볍게 프로필 올려보실 수 있어요!\n👉 ${partnerUrl}`;
    try {
      await navigator.clipboard.writeText(dmText);
      showToast("작업자 초대용 X DM 문구와 링크가 복사되었습니다.");
    } catch {
      showToast(`작업자 등록 링크: ${partnerUrl}`);
    }
  };

  return (
    <div className="partner-page max-w-5xl mx-auto space-y-8">
      {/* Editorial Split Header + Live Preview Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pb-8 border-b border-[var(--line)]">
        <div className="lg:col-span-7 space-y-4">
          <div className="text-xs font-bold text-[var(--accent)]">
            메쿠사 · 사진사 · 가발 세팅 · 의상/소품 수주
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--ink)] leading-tight tracking-tight">
            내 작업 스타일과 가능 일정을{" "}
            <br />
            한 페이지에 가볍게 정리해 보세요
          </h1>
          <p className="text-[15px] text-[var(--sub)] leading-relaxed">
            행사별 예약 가능 일정과 단가를 등록하면 코스어가 프로필에서 바로 의뢰할 수 있어요.
          </p>

          <a className="partner-jump" href="#partner-form">프로필 작성하기</a>
          <ul className="space-y-2.5 pt-2">
            {GUARANTEES.map((line) => (
              <li
                key={line}
                className="flex items-start gap-2.5 text-sm text-[var(--ink)]"
              >
                <span className="w-5 h-5 rounded-full bg-[var(--wash)] text-[var(--accent)] inline-flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5" />
                </span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Realistic Listing Preview Card */}
        <div className="lg:col-span-5">
          <div className="cm-panel overflow-hidden shadow-sm">
            <div className="relative aspect-[16/10] bg-[var(--quiet)] overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={proCover(category, coverImage)}
                alt="입점 미리보기"
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 left-3 flex items-center gap-1.5">
                <span className="px-2.5 py-1 rounded-md bg-[var(--surface)]/95 text-xs font-bold text-[var(--ink)]">
                  {PRO_CATEGORY_META[category].shortLabel}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-black/60 text-white text-xs font-bold">
                  미리보기
                </span>
              </div>
            </div>
            <div className="p-4 space-y-1.5">
              <div className="truncate text-xs text-[var(--muted)]">{shopName.trim() || "프로필 카드 미리보기"}</div>
              <p className="font-bold text-[15px] text-[var(--ink)] line-clamp-1">
                {title.trim() || "작업자 프로필 제목이 이곳에 표시됩니다"}
              </p>
              <div className="flex items-center justify-between pt-1">
                <span className="tnum text-base font-extrabold text-[var(--ink)]">
                  {basePriceLabel || "45,000원~"}
                </span>
                <span className="text-xs font-semibold text-[var(--sub)]">
                  @
                  {backendMode === "supabase"
                    ? currentUser?.handle || "my_studio"
                    : handle.trim() || currentUser?.handle || "my_studio"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 30-Second Live Partner Application Form */}
      <section id="partner-form" className="cm-panel p-6 sm:p-8">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-[var(--ink)]">
            작업자 프로필 등록
          </h2>
          <p className="text-sm text-[var(--sub)] mt-1">
            입력하신 정보는 즉시 해당 직군 목록에 올라가며, 언제든 수정하거나 숨길 수 있어요.
          </p>
        </div>

        <form onSubmit={handleSubmit} aria-busy={saving}>
          <fieldset disabled={saving} className="min-w-0 space-y-5">
          <div>
            <label className="block text-sm font-semibold mb-2">
              전문 직군 선택
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(["makeup", "photo", "wig", "craft"] as ProCategory[]).map(
                (key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategory(key)}
                    className={`py-2.5 px-3 rounded-xl border text-sm font-semibold transition-colors ${
                      category === key
                        ? "bg-[var(--ink)] text-[var(--surface)] border-[var(--ink)]"
                        : "bg-[var(--surface)] border-[var(--line)] text-[var(--sub)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {PRO_CATEGORY_META[key].shortLabel}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label htmlFor="shop-name" className="block text-sm font-semibold mb-1.5">
                활동명 / 샵 이름
              </label>
              <input
                id="shop-name"
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="예: 스튜디오 루나"
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
              />
              <p className="mt-1 text-xs text-[var(--sub)]">계정 닉네임과 별도로 표시돼요.</p>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5">
                고유 링크 아이디 {backendMode === "supabase" && currentUser ? "(내 계정 자동 연동)" : "(영문)"}
              </label>
              <input
                type="text"
                required
                disabled={backendMode === "supabase" && Boolean(currentUser)}
                value={
                  backendMode === "supabase" && currentUser
                    ? currentUser.handle
                    : handle
                }
                onChange={(e) => setHandle(e.target.value)}
                placeholder="예: luna_makeup"
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm disabled:opacity-65"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5">
                X (트위터) 계정 {currentUser?.xVerified ? "(인증 계정)" : "(선택)"}
              </label>
              <input
                type="text"
                disabled={currentUser?.xVerified}
                value={currentUser?.xVerified ? currentUser.xHandle ?? "" : xHandle}
                onChange={(e) => setXHandle(e.target.value)}
                placeholder="예: @luna_cos_mu"
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1.5">
              프로필 한줄 제목
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: [킨텍스 도보 5분] 남캐·여캐 1:1 맞춤 코스 메이크업 및 가발 착용 케어"
              className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1.5">
              상세 소개 및 작업 강점
            </label>
            <textarea
              rows={3}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="작업 스타일, 장비·재료, 납기 보장, 취소·환불 기준 등을 간단히 적어주세요."
              className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-sm font-semibold mb-1.5">
                활동 지역 / 방식
              </label>
              <input
                type="text"
                required
                placeholder="예: 서울/수도권 · 일산 킨텍스"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5">
                소요 시간 / 납기
              </label>
              <input
                type="text"
                required
                placeholder="예: 시술 약 60분 소요"
                value={leadTime}
                onChange={(e) => setLeadTime(e.target.value)}
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5">
                대표 시작가 표기
              </label>
              <input
                type="text"
                required
                placeholder="예: 45,000원~"
                value={basePriceLabel}
                onChange={(e) => setBasePriceLabel(e.target.value)}
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className="text-sm font-semibold">
                예약 가능한 공식 행사 선택 (공식 일정 자동 동기화)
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
                최신 일정 불러오기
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
                    className={`tnum px-3.5 py-2 rounded-xl border text-sm font-semibold transition-colors ${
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

          <div className="rounded-xl bg-[var(--quiet)] border border-[var(--line)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[var(--ink)]">
                세부 단가표 항목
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
                  className="sm:col-span-4 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-sm"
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
                  placeholder="가격 (예: 50,000원)"
                  className="sm:col-span-3 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-sm"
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
                  placeholder="포함 내역 (선택)"
                  className="sm:col-span-4 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-sm"
                />
                {priceItems.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setPriceItems((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label={`${idx + 1}번 가격 항목 삭제`}
                    className="sm:col-span-1 p-2 text-[var(--muted)] hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-sm font-semibold mb-1.5">
                강점 태그 (쉼표로 구분)
              </label>
              <input
                type="text"
                placeholder="예: 킨텍스출장, 맞춤시공, 새벽예약"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5">
                외부 카카오 오픈채팅 링크 (선택)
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

          {/* Custom Pro Cover Upload */}
          <div className="rounded-xl bg-[var(--quiet)] border border-[var(--line)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-[var(--ink)]">
                대표 작업물 커버 사진 (선택)
              </div>
              <p className="text-xs text-[var(--sub)] mt-0.5">
                직접 올리면 직군 목록 카드의 대표 이미지로 표시됩니다. 미등록 시 직군 기본 이미지가 적용돼요.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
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
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--ink)]"
              >
                <ImagePlus className="w-4 h-4 text-[var(--accent)]" />
                {coverImage ? "커버 사진 변경" : "내 작업물 사진 선택"}
              </button>
              {coverImage && (
                <button
                  type="button"
                  onClick={() => setCoverImage(undefined)}
                  className="px-2.5 py-2 rounded-lg text-xs font-semibold text-[var(--sub)] hover:text-[var(--accent)]"
                >
                  제거
                </button>
              )}
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-bold transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              {saving ? "등록 중..." : "작업자 프로필 등록하기"}
            </button>
          </div>
          </fieldset>
        </form>
      </section>

      {/* Friendly Invite Helper */}
      <section className="cm-panel p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-[15px] text-[var(--ink)]">
            주변 작업자 초대하기
          </h3>
          <p className="text-sm text-[var(--sub)] mt-0.5">
            같이 활동하는 메쿠사·사진사·가발·수주 지인분께 가볍게 공유할 수 있는 안내 문구예요.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopyDmTemplate}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--line-strong)] hover:bg-[var(--quiet)] text-sm font-semibold shrink-0"
        >
          <Copy className="w-4 h-4" />
          초대 문구 복사
        </button>
      </section>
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
    </div>
  );
}
