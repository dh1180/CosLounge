"use client";

import React, { Suspense, use, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Calendar,
  Camera,
  Clock,
  Hammer,
  MapPin,
  Plus,
  Scissors,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { PRO_CATEGORY_META, ProCategory } from "@/lib/types";
import {
  MembersOnlyLockCard,
  ReportButton,
  UserInlineCard,
} from "@/components/UserBadges";

const ALL_PRO_KEYS: { key: ProCategory; icon: React.ReactNode }[] = [
  { key: "makeup", icon: <Sparkles className="w-4 h-4" /> },
  { key: "photo", icon: <Camera className="w-4 h-4" /> },
  { key: "wig", icon: <Scissors className="w-4 h-4" /> },
  { key: "craft", icon: <Hammer className="w-4 h-4" /> },
];

function ProCategoryInner({ category }: { category: string }) {
  const searchParams = useSearchParams();
  const initialEvent = searchParams.get("event") || "all";

  const validCategory: ProCategory =
    category === "photo" || category === "wig" || category === "craft"
      ? category
      : "makeup";

  const meta = PRO_CATEGORY_META[validCategory];

  const {
    isLoggedIn,
    setLoginModalOpen,
    events,
    proProfiles,
    clientRequests,
    getUserByHandle,
    openApplicationModal,
    createClientRequest,
  } = useCosMeet();

  const [subTab, setSubTab] = useState<"catalog" | "requests">("catalog");
  const [eventFilter, setEventFilter] = useState<string>(initialEvent);

  const [reqModalOpen, setReqModalOpen] = useState(false);
  const [reqTitle, setReqTitle] = useState("");
  const [reqGenreChar, setReqGenreChar] = useState("");
  const [reqEventId, setReqEventId] = useState("ev-seoko-12");
  const [reqDate, setReqDate] = useState("2026-12-26");
  const [reqRegion, setReqRegion] = useState("일산 킨텍스 / 서울");
  const [reqBudget, setReqBudget] = useState("50,000원 내외");
  const [reqDesc, setReqDesc] = useState("");

  const categoryPros = proProfiles.filter((p) => {
    if (p.category !== validCategory) return false;
    if (eventFilter !== "all" && !p.availableEventIds.includes(eventFilter)) {
      return false;
    }
    return true;
  });

  const categoryRequests = clientRequests.filter((r) => {
    if (r.category !== validCategory) return false;
    if (eventFilter !== "all" && r.eventId !== eventFilter) return false;
    return true;
  });

  const handleCreateRequest = (e: React.FormEvent) => {
    e.preventDefault();
    createClientRequest({
      category: validCategory,
      eventId: reqEventId === "none" ? undefined : reqEventId,
      title: reqTitle,
      genreCharacter: reqGenreChar,
      targetDate: reqDate,
      region: reqRegion,
      budgetText: reqBudget,
      description: reqDesc,
    });
    setReqModalOpen(false);
    setReqTitle("");
    setReqGenreChar("");
    setReqDesc("");
  };

  return (
    <div className="space-y-6">
      {/* Clean 4-Domain Segmented Tab Navigation */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {ALL_PRO_KEYS.map(({ key, icon }) => {
          const itemMeta = PRO_CATEGORY_META[key];
          const active = key === validCategory;
          return (
            <Link
              key={key}
              href={`/pro/${key}`}
              className={`rounded-xl px-4 py-3 border text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                active
                  ? "bg-gray-900 text-white border-gray-900 dark:bg-indigo-600 dark:border-indigo-600"
                  : "bg-white dark:bg-[#181b23] border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              {icon}
              <span>{itemMeta.shortLabel}</span>
            </Link>
          );
        })}
      </div>

      {/* Header & Sub-tab Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-gray-200 dark:border-gray-800">
        <div>
          <h1 className="text-2xl font-bold text-gray-950 dark:text-white">
            {meta.label}
          </h1>
          <p className="text-[15px] text-gray-600 dark:text-gray-400 mt-1.5">
            {meta.description}
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-gray-100 dark:bg-gray-800/80 p-1 self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setSubTab("catalog")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              subTab === "catalog"
                ? "bg-white dark:bg-[#181b23] text-gray-950 dark:text-white shadow-xs"
                : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
            }`}
          >
            영업 프로필 ({categoryPros.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("requests")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              subTab === "requests"
                ? "bg-white dark:bg-[#181b23] text-gray-950 dark:text-white shadow-xs"
                : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
            }`}
          >
            코스어 구인글 ({categoryRequests.length})
          </button>
        </div>
      </div>

      {/* Event Filter & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setEventFilter("all")}
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold border shrink-0 cursor-pointer ${
              eventFilter === "all"
                ? "bg-gray-900 text-white border-gray-900 dark:bg-indigo-600 dark:border-indigo-600"
                : "bg-white dark:bg-[#181b23] border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300"
            }`}
          >
            전체 일정
          </button>
          {events.map((ev) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => setEventFilter(ev.id)}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold border shrink-0 cursor-pointer ${
                eventFilter === ev.id
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white dark:bg-[#181b23] border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              {ev.shortName}
            </button>
          ))}
        </div>

        {subTab === "requests" && (
          <button
            type="button"
            onClick={() => {
              if (!isLoggedIn) {
                setLoginModalOpen(true);
                return;
              }
              setReqModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-indigo-600 text-white text-sm font-semibold cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            {meta.shortLabel} 구인글 등록
          </button>
        )}
      </div>

      {/* SUB-TAB 1: 영업 프로필 카탈로그 */}
      {subTab === "catalog" && (
        <div className="space-y-5">
          {categoryPros.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 bg-white dark:bg-[#181b23] p-10 text-center text-sm text-gray-600">
              선택한 행사 일정에 예약 가능한 {meta.shortLabel} 프로필이 없습니다.
            </div>
          ) : (
            categoryPros.map((pro) => {
              const owner = getUserByHandle(pro.userHandle);
              const isLocked = pro.visibility === "members_only" && !isLoggedIn;

              if (isLocked) {
                return (
                  <MembersOnlyLockCard
                    key={pro.id}
                    label="회원에게만 공개된 작업자 영업 포트폴리오입니다"
                  />
                );
              }

              return (
                <div
                  key={pro.id}
                  className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-6 sm:p-7 space-y-6"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 flex-wrap text-[13px]">
                        {pro.isBoosted && (
                          <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold">
                            추천
                          </span>
                        )}
                        {pro.styleTags.map((tag) => (
                          <span
                            key={tag}
                            className="text-gray-600 dark:text-gray-400 font-medium"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                      <h2 className="text-xl font-bold text-gray-950 dark:text-white leading-snug">
                        {pro.title}
                      </h2>
                      <p className="text-[15px] text-gray-700 dark:text-gray-300 leading-relaxed">
                        {pro.summary}
                      </p>
                    </div>

                    <div className="sm:text-right shrink-0">
                      <span className="text-xs font-medium text-gray-500 block">
                        기본 시작가
                      </span>
                      <span className="text-xl font-bold text-gray-950 dark:text-white">
                        {pro.basePriceLabel}
                      </span>
                    </div>
                  </div>

                  {/* Portfolio Samples (Restrained Clean Cards) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {pro.portfolioSamples.map((sample, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-[#111318] p-4 flex flex-col justify-between min-h-24"
                      >
                        <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                          {sample.tag}
                        </span>
                        <p className="font-semibold text-[15px] text-gray-900 dark:text-gray-100 mt-2">
                          {sample.title}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Info & Structured Price Table */}
                  <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
                    <div className="lg:col-span-2 rounded-xl bg-gray-50 dark:bg-[#111318] border border-gray-100 dark:border-gray-800 p-4 space-y-3.5 text-sm">
                      <div className="flex items-start gap-2.5">
                        <Calendar className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                        <div>
                          <span className="font-semibold block text-gray-900 dark:text-gray-100">
                            예약 가능 일정
                          </span>
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                            {pro.availableDatesLabel}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <MapPin className="w-4 h-4 text-gray-400 shrink-0 mt-1" />
                        <div>
                          <span className="font-semibold block text-gray-900 dark:text-gray-100">
                            활동 지역 · 방식
                          </span>
                          <span className="text-gray-600 dark:text-gray-400">
                            {pro.region}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <Clock className="w-4 h-4 text-gray-400 shrink-0 mt-1" />
                        <div>
                          <span className="font-semibold block text-gray-900 dark:text-gray-100">
                            소요 시간 · 납기
                          </span>
                          <span className="text-gray-600 dark:text-gray-400">
                            {pro.leadTime}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-3 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
                      <span className="text-sm font-bold text-gray-900 dark:text-white">
                        세부 단가표
                      </span>
                      <div className="mt-3 divide-y divide-gray-100 dark:divide-gray-800">
                        {pro.priceItems.map((item, idx) => (
                          <div
                            key={idx}
                            className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                          >
                            <div>
                              <p className="font-semibold text-[15px] text-gray-900 dark:text-gray-100">
                                {item.name}
                              </p>
                              {item.detail && (
                                <p className="text-[13px] text-gray-600 dark:text-gray-400 mt-0.5">
                                  {item.detail}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="font-bold text-[15px] text-gray-950 dark:text-white">
                                {item.price}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  openApplicationModal({
                                    contextType: "pro",
                                    contextTitle: `[${meta.shortLabel} 의뢰] ${pro.title}`,
                                    contextLink: `/pro/${validCategory}`,
                                    partnerHandle: pro.userHandle,
                                    presetRoleOrOption: `${item.name} (${item.price})`,
                                    openChatUrl: owner?.openChatUrl,
                                  })
                                }
                                className="px-3.5 py-2 rounded-lg bg-gray-900 hover:bg-gray-800 dark:bg-indigo-600 text-white text-[13px] font-semibold cursor-pointer"
                              >
                                문의
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between flex-wrap gap-3">
                    {owner && <UserInlineCard user={owner} showAge={false} />}
                    <ReportButton targetLabel={pro.title} />
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* SUB-TAB 2: 코스어 구인 게시판 */}
      {subTab === "requests" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {categoryRequests.length === 0 ? (
            <div className="md:col-span-2 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 bg-white dark:bg-[#181b23] p-10 text-center text-sm text-gray-600">
              현재 등록된 {meta.shortLabel} 구인글이 없습니다.
            </div>
          ) : (
            categoryRequests.map((req) => {
              const author = getUserByHandle(req.authorHandle);
              const linkedEv = events.find((e) => e.id === req.eventId);
              return (
                <div
                  key={req.id}
                  className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-6 flex flex-col justify-between gap-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 flex-wrap text-[13px] font-semibold">
                      <div className="flex items-center gap-2">
                        <span className="text-emerald-700 dark:text-emerald-400">
                          구인중
                        </span>
                        <span className="text-gray-300 dark:text-gray-700">·</span>
                        <span className="text-indigo-700 dark:text-indigo-400">
                          {req.genreCharacter}
                        </span>
                        {linkedEv && (
                          <>
                            <span className="text-gray-300 dark:text-gray-700">·</span>
                            <span className="text-gray-700 dark:text-gray-300">
                              {linkedEv.shortName}
                            </span>
                          </>
                        )}
                      </div>
                      <span className="font-bold text-gray-950 dark:text-white">
                        예산 {req.budgetText}
                      </span>
                    </div>

                    <h3 className="font-bold text-[17px] text-gray-950 dark:text-white mt-3 leading-snug">
                      {req.title}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 leading-relaxed">
                      {req.description}
                    </p>

                    <div className="flex items-center gap-4 mt-4 text-[13px] text-gray-600 dark:text-gray-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        {req.targetDate}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-gray-400" />
                        {req.region}
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-3">
                    {author && <UserInlineCard user={author} />}

                    <button
                      type="button"
                      onClick={() =>
                        openApplicationModal({
                          contextType: "request",
                          contextTitle: `[${meta.shortLabel} 구인 제안] ${req.title}`,
                          contextLink: `/pro/${validCategory}`,
                          partnerHandle: req.authorHandle,
                          presetRoleOrOption: `${meta.shortLabel} 포트폴리오 제안 (${req.budgetText})`,
                          openChatUrl: author?.openChatUrl,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-indigo-600 text-white text-[13px] font-semibold cursor-pointer shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      제안하기
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* New Client Request Modal */}
      {reqModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-7 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold">
                {meta.shortLabel} 구인글 등록
              </h3>
              <button
                onClick={() => setReqModalOpen(false)}
                className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRequest} className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1.5">제목</label>
                <input
                  type="text"
                  required
                  value={reqTitle}
                  onChange={(e) => setReqTitle(e.target.value)}
                  placeholder={`예: 12월 서코 일요일 남캐 ${meta.shortLabel} 구합니다`}
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    작품 · 캐릭터명
                  </label>
                  <input
                    type="text"
                    required
                    value={reqGenreChar}
                    onChange={(e) => setReqGenreChar(e.target.value)}
                    placeholder="예: 원신 - 느비예트"
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">희망 예산</label>
                  <input
                    type="text"
                    required
                    value={reqBudget}
                    onChange={(e) => setReqBudget(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1.5">연동 행사</label>
                  <select
                    value={reqEventId}
                    onChange={(e) => setReqEventId(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
                  >
                    <option value="none">개인 일정</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.shortName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">희망 날짜</label>
                  <input
                    type="date"
                    value={reqDate}
                    onChange={(e) => setReqDate(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">희망 지역 · 수령 방식</label>
                <input
                  type="text"
                  required
                  value={reqRegion}
                  onChange={(e) => setReqRegion(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">상세 요청 사항</label>
                <textarea
                  rows={3}
                  required
                  value={reqDesc}
                  onChange={(e) => setReqDesc(e.target.value)}
                  placeholder="원하시는 스타일, 시간대, 특이사항을 적어주세요."
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111318] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setReqModalOpen(false)}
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
    </div>
  );
}

export default function ProCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = use(params);
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-sm text-gray-500">
          전문 직군 정보를 불러오는 중...
        </div>
      }
    >
      <ProCategoryInner category={category} />
    </Suspense>
  );
}
