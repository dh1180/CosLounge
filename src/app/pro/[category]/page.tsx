"use client";

import React, { use, useState } from "react";
import Link from "next/link";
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
  Zap,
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

export default function ProCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = use(params);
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

  // Sub-tab: 'catalog' (영업 프로필 카탈로그) vs 'requests' (코스어 구인 게시판)
  const [subTab, setSubTab] = useState<"catalog" | "requests">("catalog");
  const [eventFilter, setEventFilter] = useState<string>("all");

  // New Client Request modal state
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
    if (
      eventFilter !== "all" &&
      !p.availableEventIds.includes(eventFilter)
    ) {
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
      {/* Top 4 Independent Pro Domain Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {ALL_PRO_KEYS.map(({ key, icon }) => {
          const itemMeta = PRO_CATEGORY_META[key];
          const active = key === validCategory;
          return (
            <Link
              key={key}
              href={`/pro/${key}`}
              className={`rounded-2xl p-3.5 border font-extrabold text-xs sm:text-sm flex items-center gap-2 transition-all ${
                active
                  ? `bg-gradient-to-r ${itemMeta.accentBg} text-white border-transparent shadow-md`
                  : "bg-white dark:bg-[#161424] border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200 hover:border-violet-300"
              }`}
            >
              {icon}
              <span>{itemMeta.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Domain Header Banner */}
      <div className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border ${meta.badgeClass}`}
          >
            전문 직군 전용관
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold mt-2">
            {meta.label} 영업 · 구인 허브
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            {meta.description}
          </p>
        </div>

        {/* Sub-tab Switcher (영업 프로필 카탈로그 vs 코스어 구인 게시판) */}
        <div className="inline-flex rounded-2xl bg-zinc-100 dark:bg-zinc-900 p-1.5 self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setSubTab("catalog")}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
              subTab === "catalog"
                ? "bg-white dark:bg-[#1e1b2e] text-violet-700 dark:text-violet-300 shadow-xs"
                : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            }`}
          >
            영업 프로필 카탈로그 ({categoryPros.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("requests")}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
              subTab === "requests"
                ? "bg-white dark:bg-[#1e1b2e] text-rose-600 dark:text-rose-300 shadow-xs"
                : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            }`}
          >
            코스어 구인 게시판 ({categoryRequests.length})
          </button>
        </div>
      </div>

      {/* Event Schedule Filter & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setEventFilter("all")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border shrink-0 cursor-pointer ${
              eventFilter === "all"
                ? "bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-900"
                : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800"
            }`}
          >
            전체 일정
          </button>
          {events.map((ev) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => setEventFilter(ev.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border shrink-0 cursor-pointer ${
                eventFilter === ev.id
                  ? "bg-violet-600 text-white border-violet-600"
                  : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-violet-300"
              }`}
            >
              🎪 {ev.shortName} 가능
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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-fuchsia-600 text-white text-xs font-bold shadow-xs cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            {meta.shortLabel} 구인글 올리기
          </button>
        )}
      </div>

      {/* SUB-TAB 1: 영업 프로필 카탈로그 */}
      {subTab === "catalog" && (
        <div className="space-y-5">
          {categoryPros.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-zinc-300 dark:border-zinc-800 p-10 text-center text-sm text-zinc-500">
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
                  className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/90 dark:border-zinc-800 p-6 shadow-xs space-y-5"
                >
                  {/* Top Header */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        {pro.isBoosted && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 text-[11px] font-extrabold">
                            <Zap className="w-3 h-3" /> 추천 상단 노출
                          </span>
                        )}
                        {pro.styleTags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-[11px] font-semibold"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                      <h2 className="text-lg sm:text-xl font-extrabold">
                        {pro.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                        {pro.summary}
                      </p>
                    </div>

                    <div className="sm:text-right shrink-0">
                      <span className="text-xs text-zinc-400 block">기본 시작가</span>
                      <span className="text-xl font-extrabold text-violet-700 dark:text-violet-300">
                        {pro.basePriceLabel}
                      </span>
                    </div>
                  </div>

                  {/* Portfolio Showcase Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {pro.portfolioSamples.map((sample, idx) => (
                      <div
                        key={idx}
                        className={`h-32 rounded-2xl bg-gradient-to-br ${sample.gradient} p-4 flex flex-col justify-between text-white shadow-xs`}
                      >
                        <span className="text-[11px] font-bold bg-black/30 backdrop-blur-xs px-2.5 py-0.5 rounded-full w-fit">
                          {sample.tag}
                        </span>
                        <p className="font-extrabold text-sm drop-shadow-xs">
                          {sample.title}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Meta Info & Price Table */}
                  <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                    <div className="lg:col-span-2 rounded-2xl bg-zinc-50 dark:bg-zinc-900/70 p-4 space-y-2.5 text-xs">
                      <div className="flex items-start gap-2">
                        <Calendar className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold block text-zinc-900 dark:text-zinc-100">
                            예약 가능 행사 · 일정
                          </span>
                          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                            {pro.availableDatesLabel}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold block text-zinc-900 dark:text-zinc-100">
                            활동 지역 · 방식
                          </span>
                          <span className="text-zinc-600 dark:text-zinc-400">
                            {pro.region}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <Clock className="w-4 h-4 text-violet-500 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold block text-zinc-900 dark:text-zinc-100">
                            소요 시간 · 납기
                          </span>
                          <span className="text-zinc-600 dark:text-zinc-400">
                            {pro.leadTime}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Structured Price Items */}
                    <div className="lg:col-span-3 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-4">
                      <span className="text-xs font-extrabold text-zinc-500 uppercase tracking-wider">
                        세부 단가표 · 옵션 선택 의뢰
                      </span>
                      <div className="mt-2.5 divide-y divide-zinc-100 dark:divide-zinc-800">
                        {pro.priceItems.map((item, idx) => (
                          <div
                            key={idx}
                            className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                          >
                            <div>
                              <p className="font-bold text-xs sm:text-sm">
                                {item.name}
                              </p>
                              {item.detail && (
                                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                  {item.detail}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0">
                              <span className="font-extrabold text-xs sm:text-sm text-violet-700 dark:text-violet-300">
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
                                className="px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold cursor-pointer"
                              >
                                의뢰
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Owner Footer */}
                  <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between flex-wrap gap-3">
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
            <div className="md:col-span-2 rounded-3xl border border-dashed border-zinc-300 dark:border-zinc-800 p-10 text-center text-sm text-zinc-500">
              현재 등록된 {meta.shortLabel} 구인 게시글이 없습니다. 우측 상단 버튼으로 조건을 등록해 보세요!
            </div>
          ) : (
            categoryRequests.map((req) => {
              const author = getUserByHandle(req.authorHandle);
              const linkedEv = events.find((e) => e.id === req.eventId);
              return (
                <div
                  key={req.id}
                  className="rounded-3xl bg-white dark:bg-[#161424] border border-zinc-200/80 dark:border-zinc-800 p-5 flex flex-col justify-between gap-4 shadow-2xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold">
                          구인중
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-violet-50 dark:bg-violet-950 text-violet-700 dark:text-violet-300 text-xs font-bold">
                          {req.genreCharacter}
                        </span>
                        {linkedEv && (
                          <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                            🎪 {linkedEv.shortName}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-extrabold text-violet-700 dark:text-violet-300">
                        예산 {req.budgetText}
                      </span>
                    </div>

                    <h3 className="font-extrabold text-base mt-3">
                      {req.title}
                    </h3>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1.5 leading-relaxed">
                      {req.description}
                    </p>

                    <div className="flex items-center gap-4 mt-3 text-xs text-zinc-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-violet-500" />
                        {req.targetDate}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-rose-500" />
                        {req.region}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                    {author && <UserInlineCard user={author} />}

                    <button
                      type="button"
                      onClick={() =>
                        openApplicationModal({
                          contextType: "request",
                          contextTitle: `[${meta.shortLabel} 구인 역제안] ${req.title}`,
                          contextLink: `/pro/${validCategory}`,
                          partnerHandle: req.authorHandle,
                          presetRoleOrOption: `${meta.shortLabel} 포트폴리오 제안 (${req.budgetText})`,
                          openChatUrl: author?.openChatUrl,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-zinc-900 dark:bg-violet-600 text-white text-xs font-bold hover:opacity-90 cursor-pointer shrink-0"
                    >
                      <Send className="w-3 h-3" />
                      1:1 제안하기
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
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#181526] border border-zinc-200 dark:border-zinc-800 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">
                {meta.shortLabel} 구인 조건 등록하기
              </h3>
              <button
                onClick={() => setReqModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRequest} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold mb-1">구인 제목</label>
                <input
                  type="text"
                  required
                  value={reqTitle}
                  onChange={(e) => setReqTitle(e.target.value)}
                  placeholder={`예: 12월 서코 일요일 남캐 ${meta.shortLabel} 구합니다!`}
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold mb-1">
                    작품 · 캐릭터명
                  </label>
                  <input
                    type="text"
                    required
                    value={reqGenreChar}
                    onChange={(e) => setReqGenreChar(e.target.value)}
                    placeholder="예: 원신 - 느비예트"
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">희망 예산</label>
                  <input
                    type="text"
                    required
                    value={reqBudget}
                    onChange={(e) => setReqBudget(e.target.value)}
                    placeholder="예: 50,000원 ~ 60,000원"
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold mb-1">연동 행사</label>
                  <select
                    value={reqEventId}
                    onChange={(e) => setReqEventId(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs"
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
                  <label className="block text-xs font-bold mb-1">
                    희망 날짜 / 마감일
                  </label>
                  <input
                    type="date"
                    value={reqDate}
                    onChange={(e) => setReqDate(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">희망 지역 / 수령 방식</label>
                <input
                  type="text"
                  required
                  value={reqRegion}
                  onChange={(e) => setReqRegion(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">상세 요청 사항</label>
                <textarea
                  rows={3}
                  required
                  value={reqDesc}
                  onChange={(e) => setReqDesc(e.target.value)}
                  placeholder="원하시는 스타일, 시간대, 특이사항을 적어주시면 작업자가 1:1 채팅으로 제안드립니다."
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReqModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                >
                  구인글 등록
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
