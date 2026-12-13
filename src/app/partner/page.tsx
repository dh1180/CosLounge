"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Copy,
  Plus,
  Trash2,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { PRO_CATEGORY_META, ProCategory } from "@/lib/types";

const GUARANTEES = [
  "중개 수수료 0원 — 예약금과 작업비는 기존처럼 당사자 간 직접 정산합니다.",
  "초기 입점 작업자 전원 해당 직군 카탈로그 상단 '초기 입점 추천' 배지 무료 적용",
  "X 바이오에 바로 걸 수 있는 고유 포트폴리오 주소(cosmeet.kr/@아이디) 무료 제공",
  "서코·일페 등 참가 가능 행사만 체크해 두면 해당 행사 코스어에게 자동 노출",
];

export default function PartnerOnboardingPage() {
  const router = useRouter();
  const { events, createProProfile, showToast } = useCosMeet();

  const [category, setCategory] = useState<ProCategory>("makeup");
  const [nickname, setNickname] = useState("");
  const [handle, setHandle] = useState("");
  const [xHandle, setXHandle] = useState("");
  const [openChatUrl, setOpenChatUrl] = useState("");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [region, setRegion] = useState("서울/수도권 · 일산 킨텍스");
  const [leadTime, setLeadTime] = useState("시술 약 60분 소요");
  const [basePriceLabel, setBasePriceLabel] = useState("45,000원~");
  const [tagsInput, setTagsInput] = useState("킨텍스출장, 맞춤시공, 새벽예약");
  const [selectedEvents, setSelectedEvents] = useState<string[]>([
    "ev-seoko-12",
    "ev-illfe-01",
  ]);
  const [priceItems, setPriceItems] = useState<
    { name: string; price: string; detail: string }[]
  >([
    {
      name: "기본 코스프레 작업 옵션",
      price: "45,000원",
      detail: "기본 시공 및 상담 포함",
    },
    {
      name: "프리미엄 / 특수 맞춤 옵션",
      price: "60,000원",
      detail: "특수 연출·디테일 보정 포함",
    },
  ]);

  const toggleEvent = (evId: string) => {
    setSelectedEvents((prev) =>
      prev.includes(evId) ? prev.filter((id) => id !== evId) : [...prev, evId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validPrices = priceItems.filter((p) => p.name.trim() && p.price.trim());
    const chosenEventNames = events
      .filter((ev) => selectedEvents.includes(ev.id))
      .map((ev) => ev.shortName)
      .join(" · ");

    createProProfile({
      category,
      nickname: nickname.trim(),
      handle: handle.trim() || nickname.trim(),
      xHandle: xHandle.trim() || undefined,
      openChatUrl: openChatUrl.trim() || undefined,
      title: title.trim(),
      summary: summary.trim(),
      region: region.trim(),
      leadTime: leadTime.trim(),
      basePriceLabel: basePriceLabel.trim(),
      priceItems:
        validPrices.length > 0
          ? validPrices
          : [{ name: "기본 작업", price: basePriceLabel.trim() }],
      styleTags: tagsInput
        .split(",")
        .map((t) => t.trim().replace(/^#/, ""))
        .filter(Boolean),
      availableEventIds: selectedEvents,
      availableDatesLabel: chosenEventNames
        ? `${chosenEventNames} 예약 슬롯 접수 중`
        : "상시 예약 문의 가능",
    });

    router.push(`/pro/${category}`);
  };

  const handleCopyDmTemplate = async () => {
    const partnerUrl = `${window.location.origin}/partner`;
    const dmText = `안녕하세요! 국내 코스프레 팀코·메쿠·사진·가발·수주 통합 플랫폼 '코스밋(CosMeet)' 운영팀입니다.\nX에서 올려주신 작업 포트폴리오를 인상 깊게 보고 정중히 초기 무료 입점을 제안드립니다.\n\n• 중개 수수료 0원 (기존처럼 직접 정산·오픈채팅 병기 가능)\n• 오픈 초기 입점 작업자 무료 상단 추천 노출 & 고유 링크(/@아이디) 제공\n• 서코·일페 등 행사 일정별 예약 가능 작업자로 자동 노출\n\n관심 있으시면 아래 안내 페이지에서 30초 만에 무료 등록하실 수 있습니다.\n👉 ${partnerUrl}\n번거로우시면 편하게 답장 주셔도 저희가 초안 세팅을 도와드리겠습니다. 감사합니다!`;
    try {
      await navigator.clipboard.writeText(dmText);
      showToast("작업자 섭외용 X DM 안내 문구와 입점 링크가 복사되었습니다.");
    } catch {
      showToast(`입점 안내 링크: ${partnerUrl}`);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Editorial Split Header + Live Preview Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pb-8 border-b border-[var(--line)]">
        <div className="lg:col-span-7 space-y-4">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
            Early Partner Program · 수수료 0원
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--ink)] leading-tight tracking-tight">
            트위터에서 묻히는 영업글 대신,
            <br />
            행사 일정에 맞춰 예약 고객을 만나세요
          </h1>
          <p className="text-[15px] text-[var(--sub)] leading-relaxed">
            메쿠사 · 사진사 · 가발 세팅 · 의상/소품 수주 작업자분들의 본인 동의로만 등록됩니다. 아래 30초 신청서를 작성하시면 즉시 카탈로그에 반영됩니다.
          </p>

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
            <div className="relative aspect-[16/10] bg-[var(--quiet)]">
              <Image
                src={`/images/pro-${category}.jpg`}
                alt="입점 미리보기"
                fill
                sizes="(max-width: 1024px) 100vw, 460px"
                className="object-cover"
              />
              <div className="absolute top-3 left-3 flex items-center gap-1.5">
                <span className="px-2.5 py-1 rounded-md bg-[var(--surface)]/95 text-xs font-bold text-[var(--ink)]">
                  {PRO_CATEGORY_META[category].shortLabel}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-[var(--accent)] text-white text-xs font-bold">
                  초기 입점 추천
                </span>
              </div>
            </div>
            <div className="p-4 space-y-1.5">
              <div className="text-xs text-[var(--muted)]">노출 미리보기</div>
              <p className="font-bold text-[15px] text-[var(--ink)] line-clamp-1">
                {title.trim() || "작업자 영업 프로필 제목이 이곳에 표시됩니다"}
              </p>
              <div className="flex items-center justify-between pt-1">
                <span className="tnum text-base font-extrabold text-[var(--ink)]">
                  {basePriceLabel || "45,000원~"}
                </span>
                <span className="text-xs font-semibold text-[var(--sub)]">
                  @{handle.trim() || "my_studio"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 30-Second Live Partner Application Form */}
      <section className="cm-panel p-6 sm:p-8">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-[var(--ink)]">
            30초 무료 초기 입점 신청
          </h2>
          <p className="text-sm text-[var(--sub)] mt-1">
            입력하신 정보는 즉시 해당 직군 카탈로그 최상단에 반영되며, 언제든 수정·비공개 처리할 수 있습니다.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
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
              <label className="block text-sm font-semibold mb-1.5">
                활동명 / 샵 이름
              </label>
              <input
                type="text"
                required
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="예: 스튜디오 루나"
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5">
                고유 링크 아이디 (영문)
              </label>
              <input
                type="text"
                required
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="예: luna_makeup"
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5">
                X (트위터) 계정 (선택)
              </label>
              <input
                type="text"
                value={xHandle}
                onChange={(e) => setXHandle(e.target.value)}
                placeholder="예: @luna_cos_mu"
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1.5">
              영업 프로필 제목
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
                value={basePriceLabel}
                onChange={(e) => setBasePriceLabel(e.target.value)}
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2">
              예약 가능한 공식 행사 선택
            </label>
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

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-bold transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              초기 혜택으로 무료 입점 등록하기
            </button>
          </div>
        </form>
      </section>

      {/* Operator DM Outreach Helper */}
      <section className="cm-panel p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-[15px] text-[var(--ink)]">
            운영자용 · X 작업자 섭외 DM 템플릿
          </h3>
          <p className="text-sm text-[var(--sub)] mt-0.5">
            X에서 활동 중인 작업자분께 정중히 초기 입점을 제안할 때 바로 복사해 쓸 수 있는 안내 문구입니다.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopyDmTemplate}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--line-strong)] hover:bg-[var(--quiet)] text-sm font-semibold shrink-0"
        >
          <Copy className="w-4 h-4" />
          섭외 DM 문구 복사
        </button>
      </section>
    </div>
  );
}
