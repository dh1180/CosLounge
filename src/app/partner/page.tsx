"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarCheck,
  CheckCircle2,
  Copy,
  Link2,
  Plus,
  Sparkles,
  Trash2,
  Wallet,
  Zap,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { PRO_CATEGORY_META, ProCategory } from "@/lib/types";

const BENEFITS = [
  {
    icon: <Zap className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />,
    title: "오픈 초기 무료 상단 추천 노출",
    desc: "초기 입점 작업자분께 해당 직군 영업 카탈로그 최상단 추천 배지를 무료로 적용해 드립니다.",
  },
  {
    icon: <Wallet className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />,
    title: "중개 수수료 0원 · 직접 정산",
    desc: "예약금 및 작업 비용은 플랫폼 수수료 없이 기존처럼 당사자 간 계좌이체로 직접 정산합니다.",
  },
  {
    icon: <Link2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />,
    title: "X 바이오용 고유 포트폴리오 링크",
    desc: "단가표, 예약 가능 일정, 매너온도를 한 페이지에 담은 cosmeet.kr/@아이디 링크를 무료 제공합니다.",
  },
  {
    icon: <CalendarCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />,
    title: "서코·일페 행사 일정 자동 연동",
    desc: "예약 가능한 행사만 체크해 두시면 해당 행사 참가 코스어에게 작업자 프로필이 자동 추천됩니다.",
  },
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
    const dmText = `안녕하세요! 국내 코스프레 팀코·메쿠·사진·가발·수주 통합 플랫폼 '코스밋(CosMeet)' 운영팀입니다.\nX에서 올려주신 작업 포트폴리오를 인상 깊게 보고 정중히 초기 무료 입점을 제안드립니다.\n\n• 중개 수수료 0원 (기존처럼 직접 정산·오픈채팅 병기 가능)\n• 오픈 초기 입점 작업자 무료 상단 추천 노출 & 고유 링크(/@아이디) 제공\n• 서코·일페 등 행사 일정별 예약 가능 작업자로 자동 노출\n\n관심 있으시면 아래 안내 페이지에서 30초 만에 무료 등록하실 수 있습니다!\n👉 ${partnerUrl}\n번거로우시면 편하게 답장 주셔도 저희가 초안 세팅을 도와드리겠습니다. 감사합니다!`;
    try {
      await navigator.clipboard.writeText(dmText);
      showToast("작업자 섭외용 X DM 안내 문구와 입점 링크가 복사되었습니다!");
    } catch {
      showToast(`입점 안내 링크: ${partnerUrl}`);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Intro Header */}
      <section className="pb-6 border-b border-gray-200 dark:border-gray-800 space-y-3">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold">
          <Sparkles className="w-3.5 h-3.5" />
          메쿠사 · 사진사 · 가발 세팅 · 의상/소품 수주 작업자 얼리버드 모집
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-950 dark:text-white leading-tight">
          수수료 0원으로 행사 시즌 예약 고객을 만나세요
        </h1>
        <p className="text-[15px] text-gray-600 dark:text-gray-400 leading-relaxed">
          트위터(X)에서 금방 묻히는 영업글 대신, 행사별 예약 가능 일정과 단가표가 깔끔하게 정리되는 코스밋 초기 입점 작업자를 모집합니다. 무단 수집 없이 작업자 본인의 동의로만 등록됩니다.
        </p>
      </section>

      {/* 4 Benefits Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {BENEFITS.map((item) => (
          <div
            key={item.title}
            className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-5 flex items-start gap-3.5"
          >
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center shrink-0">
              {item.icon}
            </div>
            <div>
              <h2 className="font-bold text-base text-gray-950 dark:text-white">
                {item.title}
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 leading-relaxed">
                {item.desc}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* 30-Second Live Partner Application Form */}
      <section className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-6 sm:p-8">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-950 dark:text-white">
            30초 무료 초기 입점 신청
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            아래 정보를 입력하시면 즉시 해당 전문 직군 카탈로그 최상단에 추천 배지와 함께 등록됩니다.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Category Selection */}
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
                    className={`py-2.5 px-3 rounded-xl border text-sm font-bold cursor-pointer transition-colors ${
                      category === key
                        ? "bg-gray-900 text-white border-gray-900 dark:bg-indigo-600 dark:border-indigo-600"
                        : "bg-gray-50 dark:bg-[#111318] border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300"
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
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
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
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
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
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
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
              className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1.5">
              상세 소개 및 강점
            </label>
            <textarea
              rows={3}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="작업 스타일, 장비/재료, 납기 보장, 취소·환불 기준 등을 간단히 적어주세요."
              className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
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
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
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
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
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
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Available Events Multi-Select */}
          <div>
            <label className="block text-sm font-semibold mb-2">
              예약 가능한 공식 행사 선택 (해당 행사 페이지에 자동 노출)
            </label>
            <div className="flex flex-wrap gap-2">
              {events.map((ev) => {
                const active = selectedEvents.includes(ev.id);
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => toggleEvent(ev.id)}
                    className={`px-3.5 py-2 rounded-xl border text-sm font-semibold cursor-pointer transition-colors ${
                      active
                        ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300"
                        : "border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111318] text-gray-700 dark:text-gray-300"
                    }`}
                  >
                    {active ? "✓ " : "+ "}
                    {ev.shortName} ({ev.dateLabel})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dynamic Price Table */}
          <div className="rounded-xl bg-gray-50 dark:bg-[#111318] border border-gray-200 dark:border-gray-800 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold">세부 단가표 항목</span>
              <button
                type="button"
                onClick={() =>
                  setPriceItems((prev) => [
                    ...prev,
                    { name: "", price: "", detail: "" },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 cursor-pointer"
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
                  className="sm:col-span-4 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#181b23] px-3 py-2 text-sm"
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
                  className="sm:col-span-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#181b23] px-3 py-2 text-sm"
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
                  className="sm:col-span-4 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#181b23] px-3 py-2 text-sm"
                />
                {priceItems.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setPriceItems((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="sm:col-span-1 p-2 text-gray-400 hover:text-rose-600 cursor-pointer"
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
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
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
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-sm font-bold cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              초기 혜택으로 무료 입점 등록하기
            </button>
          </div>
        </form>
      </section>

      {/* Operator DM Outreach Helper */}
      <section className="rounded-2xl bg-gray-50 dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-base text-gray-950 dark:text-white">
            운영자용 · X 작업자 섭외 DM 템플릿
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            X에서 활동 중인 메쿠사·사진사·가발·수주 작업자분께 정중히 입점을 제안할 때 바로 복사해 사용할 수 있는 안내 문구입니다.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopyDmTemplate}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-[#111318] border border-gray-300 dark:border-gray-700 hover:bg-gray-100 text-sm font-semibold shrink-0 cursor-pointer"
        >
          <Copy className="w-4 h-4" />
          섭외 DM 문구 복사
        </button>
      </section>
    </div>
  );
}
