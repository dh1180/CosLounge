"use client";

import { proCover } from "@/lib/mascots";
import { BoardHeading } from "@/components/BoardHeading";
import { SaveButton } from "@/components/SaveButton";

import React, { Suspense, use, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  Hammer,
  MapPin,
  Pencil,
  Plus,
  Scissors,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useEventFields } from "@/context/useEventFields";
import { useCosMeet } from "@/context/CosMeetContext";
import {
  ClientRequest,
  PRO_CATEGORY_META,
  ProCategory,
  ProProfile,
} from "@/lib/types";
import {
  MembersOnlyLockCard,
  ReportButton,
  UserInlineCard,
} from "@/components/UserBadges";
import { EditProProfileModal } from "@/components/EditProProfileModal";
import { WorkDirectory } from "@/components/XDirectory";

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
    isBlocked,
    currentUser,
    setLoginModalOpen,
    events,
    proProfiles,
    clientRequests,
    getUserByHandle,
    openApplicationModal,
    createClientRequest,
    updateClientRequest,
    deleteClientRequest,
  } = useCosMeet();

  const [subTab, setSubTab] = useState<"catalog" | "requests">("catalog");
  const [eventFilter, setEventFilter] = useState<string>(initialEvent);
  const [editingPro, setEditingPro] = useState<ProProfile | null>(null);
  const [editingRequest, setEditingRequest] = useState<ClientRequest | null>(
    null
  );

  const [reqModalOpen, setReqModalOpen] = useState(false);
  const [reqTitle, setReqTitle] = useState("");
  const [reqGenreChar, setReqGenreChar] = useState("");
  const { eventId: reqEventId, event, selectEvent, date: reqDate, setDate: setReqDate,
    region: reqRegion, setRegion: setReqRegion } = useEventFields(events);
  const [reqBudget, setReqBudget] = useState("50,000원 내외");
  const [reqDesc, setReqDesc] = useState("");

  const categoryPros = proProfiles.filter((p) => {
    if (isBlocked(p.userHandle)) return false;
    if (p.category !== validCategory) return false;
    if (eventFilter !== "all" && !p.availableEventIds.includes(eventFilter)) {
      return false;
    }
    return true;
  });

  const categoryRequests = clientRequests.filter((r) => {
    if (isBlocked(r.authorHandle)) return false;
    if (r.category !== validCategory) return false;
    if (eventFilter !== "all" && r.eventId !== eventFilter) return false;
    return true;
  });

  const openEditRequestModal = (req: ClientRequest) => {
    setEditingRequest(req);
    setReqTitle(req.title);
    setReqGenreChar(req.genreCharacter);
    selectEvent(req.eventId ?? "none");
    setReqDate(req.targetDate);
    setReqRegion(req.region);
    setReqBudget(req.budgetText);
    setReqDesc(req.description);
    setReqModalOpen(true);
  };

  const handleCreateRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingRequest) {
      updateClientRequest(editingRequest.id, {
        eventId: reqEventId === "none" ? undefined : reqEventId,
        title: reqTitle.trim(),
        genreCharacter: reqGenreChar.trim(),
        targetDate: reqDate,
        region: reqRegion.trim(),
        budgetText: reqBudget.trim(),
        description: reqDesc.trim(),
      });
    } else {
      createClientRequest({
        category: validCategory,
        eventId: reqEventId === "none" ? undefined : reqEventId,
        title: reqTitle.trim(),
        genreCharacter: reqGenreChar.trim(),
        targetDate: reqDate,
        region: reqRegion.trim(),
        budgetText: reqBudget.trim(),
        description: reqDesc.trim(),
      });
    }
    setReqModalOpen(false);
    setEditingRequest(null);
    selectEvent("none");
    setReqTitle("");
    setReqGenreChar("");
    setReqDesc("");
  };

  return (
    <div className="pro-board space-y-6">
      <nav className="pro-nav" aria-label="작업 분야">
        {ALL_PRO_KEYS.map(({ key, icon }) => (
          <Link key={key} href={`/pro/${key}${eventFilter === "all" ? "" : "?event=" + encodeURIComponent(eventFilter)}`}
            aria-current={key === validCategory ? "page" : undefined}>
            {icon} {key === "craft" ? "의상·소품" : PRO_CATEGORY_META[key].shortLabel}
          </Link>
        ))}
        <Link href="/partner">작업자 등록</Link>
      </nav>

      {/* Header & Sub-tab Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--line)]">
        <BoardHeading art={validCategory}>
          <Link className="pro-signup" href="/partner">작업자 등록</Link>
          <h1 className="page-heading">
            {meta.label}
          </h1>
          <p className="text-sm text-[var(--sub)] mt-1">{meta.description}</p>
        </BoardHeading>

        <div className="inline-flex rounded-xl bg-[var(--quiet)] p-1 self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setSubTab("catalog")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              subTab === "catalog"
                ? "bg-[var(--surface)] text-[var(--ink)] shadow-xs"
                : "text-[var(--sub)] hover:text-[var(--ink)]"
            }`}
          >
            작업자 찾기
          </button>
          <button
            type="button"
            onClick={() => setSubTab("requests")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              subTab === "requests"
                ? "bg-[var(--surface)] text-[var(--ink)] shadow-xs"
                : "text-[var(--sub)] hover:text-[var(--ink)]"
            }`}
          >
            구인글 ({categoryRequests.length})
          </button>
        </div>
      </div>

      {/* Event Schedule Filter */}
      <div className="pro-events flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setEventFilter("all")}
            className={`px-3.5 py-1.5 rounded-lg text-[13px] font-semibold border shrink-0 transition-colors ${
              eventFilter === "all"
                ? "bg-[var(--ink)] text-[var(--surface)] border-[var(--ink)]"
                : "bg-[var(--surface)] border-[var(--line)] text-[var(--sub)] hover:text-[var(--ink)]"
            }`}
          >
            전체 일정
          </button>
          {events.map((ev) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => setEventFilter(ev.id)}
              className={`px-3.5 py-1.5 rounded-lg text-[13px] font-semibold border shrink-0 transition-colors ${
                eventFilter === ev.id
                  ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                  : "bg-[var(--surface)] border-[var(--line)] text-[var(--sub)] hover:text-[var(--ink)]"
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
              setEditingRequest(null);
              if (!reqTitle && !reqDesc) selectEvent(eventFilter);
              setReqModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-sm font-semibold shrink-0 transition-colors"
          >
            <Plus className="w-4 h-4" />
            {meta.shortLabel} 구인글 등록
          </button>
        )}
      </div>

      {/* SUB-TAB 1: Crepe + Artmug Split Editorial Portfolio Catalog */}
      {subTab === "catalog" && (
        <div className="space-y-5">
          {categoryPros.length > 0 && (
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold">코스라운지 작업자 ({categoryPros.length})</h2>
              {eventFilter === "all" && (
                <a href="#x-directory" className="text-sm font-semibold text-[var(--accent)]">
                  외부 작업자 보기 ↓
                </a>
              )}
            </div>
          )}
          {categoryPros.length === 0 && eventFilter !== "all" && (
            <div className="cm-panel p-6 text-center text-sm text-[var(--sub)]">
              선택한 행사 일정에 등록된 {meta.shortLabel} 프로필이 없습니다.
            </div>
          )}
          {categoryPros.map((pro) => {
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

              const canEdit = currentUser?.handle === (pro.createdBy ?? pro.userHandle);
              return (
                <article
                  key={pro.id} id={pro.id}
                  className="pro-entry cm-panel overflow-hidden"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12">
                    {/* Left Visual Cover + Schedule Info */}
                    <div className="pro-visual lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[var(--line)] flex flex-col">
                      <div className="relative aspect-[4/3] bg-[var(--quiet)] overflow-hidden">
                        <Image
                          src={proCover(pro.category, pro.coverImage)}
                          alt={pro.title}
                          fill
                          sizes="(max-width: 1024px) 100vw, 480px"
                          className="object-cover"
                        />
                        <SaveButton item={"pro:" + pro.id} title={pro.title} compact />
                        <div className="absolute top-3.5 left-3.5 flex items-center gap-1.5">
                          <span className="px-2.5 py-1 rounded-md bg-[var(--surface)]/95 backdrop-blur-xs text-xs font-bold text-[var(--ink)] shadow-xs">
                            {meta.shortLabel}
                          </span>
                          {pro.isBoosted && (
                            <span className="px-2.5 py-1 rounded-md bg-[var(--accent)] text-white text-xs font-bold">
                              추천
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="p-5 space-y-2.5 text-[13px] bg-[var(--surface)] flex-1">
                        <div className="flex items-start gap-2">
                          <Calendar className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                          <span className="text-[var(--ink)] font-semibold">
                            {pro.availableDatesLabel}
                          </span>
                        </div>
                        <div className="flex items-start gap-2 text-[var(--sub)]">
                          <MapPin className="w-4 h-4 text-[var(--muted)] shrink-0 mt-0.5" />
                          <span>{pro.region}</span>
                        </div>
                        <div className="flex items-start gap-2 text-[var(--sub)]">
                          <Clock className="w-4 h-4 text-[var(--muted)] shrink-0 mt-0.5" />
                          <span>{pro.leadTime}</span>
                        </div>
                      </div>
                    </div>

                    {/* Right Structured Detail & Artmug-style Price Table */}
                    <div className="pro-details lg:col-span-7 p-6 flex flex-col justify-between gap-5">
                      <div>
                        <div className="pro-heading flex items-start justify-between gap-4">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap gap-1.5 text-xs text-[var(--sub)]">
                              {pro.styleTags.map((tag) => (
                                <span
                                  key={tag}
                                  className="px-2 py-0.5 rounded-md bg-[var(--quiet)] font-medium"
                                >
                                  #{tag}
                                </span>
                              ))}
                            </div>
                            <h2 className="text-lg sm:text-xl font-bold text-[var(--ink)] leading-snug">
                              {pro.title}
                            </h2>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-[11px] font-medium text-[var(--muted)] block">
                              시작가
                            </span>
                            <span className="tnum text-lg font-extrabold text-[var(--ink)]">
                              {pro.basePriceLabel}
                            </span>
                          </div>
                        </div>

                        <p className="text-sm text-[var(--sub)] mt-2.5 leading-relaxed">
                          {pro.summary}
                        </p>

                        {/* Structured Option / Price Table */}
                        <div className="price-table mt-5 rounded-xl border border-[var(--line)] divide-y divide-[var(--line)]">
                          {pro.priceItems.map((item, idx) => (
                            <div
                              key={idx}
                              className="px-4 py-3 flex items-center justify-between gap-4"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-sm text-[var(--ink)]">
                                  {item.name}
                                </p>
                                {item.detail && (
                                  <p className="text-xs text-[var(--sub)] mt-0.5">
                                    {item.detail}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-3 shrink-0">
                                <span className="tnum font-bold text-sm text-[var(--ink)]">
                                  {item.price}
                                </span>
                                {!canEdit && <button
                                  type="button"
                                  onClick={() =>
                                    openApplicationModal({
                                      contextType: "pro",
                                      contextTitle: `[${meta.shortLabel} 의뢰] ${pro.title}`,
                                      contextLink: `/pro/${validCategory}#${pro.id}`,
                                      schedule: events.find(e => e.id === eventFilter)?.shortName,
                                      partnerHandle: pro.userHandle,
                                      presetRoleOrOption: `${item.name} (${item.price})`,
                                      openChatUrl: owner?.openChatUrl,
                                    })
                                  }
                                  className="px-3 py-1.5 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-xs font-semibold transition-colors"
                                >
                                  의뢰
                                </button>}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="pt-4 border-t border-[var(--line)] flex items-center justify-between flex-wrap gap-3">
                        {owner && (
                          <UserInlineCard user={owner} showAge={false} />
                        )}
                        <div className="flex items-center gap-3">
                          {canEdit && (
                          <button
                            type="button"
                            onClick={() => setEditingPro(pro)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--ink)] transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5 text-[var(--accent)]" />
                            일정 · 단가 수정
                          </button>
                          )}
                          {!canEdit && (
                            <ReportButton
                              targetType="pro"
                              targetId={pro.id}
                              targetHandle={pro.userHandle}
                              targetLabel={pro.title}
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          {eventFilter === "all" ? (
            <WorkDirectory key={validCategory} category={validCategory} />
          ) : (
            <button type="button" onClick={() => setEventFilter("all")}
              className="w-full rounded-xl bg-[var(--wash)] p-3 text-sm font-semibold text-[var(--accent)]">
              행사 필터 해제하고 외부 작업자도 보기
            </button>
          )}
        </div>
      )}

      {/* SUB-TAB 2: 코스어 구인 게시판 */}
      {subTab === "requests" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {categoryRequests.length === 0 ? (
            <div className="md:col-span-2 cm-panel p-12 text-center text-sm text-[var(--sub)]">
              현재 등록된 {meta.shortLabel} 구인글이 없습니다.
            </div>
          ) : (
            categoryRequests.map((req) => {
              const author = getUserByHandle(req.authorHandle);
              const linkedEv = events.find((e) => e.id === req.eventId);
              const isMine = currentUser?.handle === req.authorHandle;
              const isClosed = req.status === "closed";
              return (
                <article
                  key={req.id}
                  className={`cm-panel p-5 sm:p-6 flex flex-col justify-between gap-4 ${
                    isClosed ? "opacity-75" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 flex-wrap text-xs font-semibold">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-md ${
                            isClosed
                              ? "bg-[var(--quiet)] text-[var(--muted)]"
                              : "bg-[var(--wash)] text-[var(--accent)]"
                          }`}
                        >
                          {isClosed ? "마감됨" : "구인중"}
                        </span>
                        <span className="text-[var(--accent)] font-bold">
                          {req.genreCharacter}
                        </span>
                        {linkedEv && (
                          <span className="text-[var(--sub)]">
                            · {linkedEv.shortName}
                          </span>
                        )}
                      </div>
                      <span className="tnum font-bold text-sm text-[var(--ink)]">
                        예산 {req.budgetText}
                      </span>
                    </div>

                    <h3 className="font-bold text-base text-[var(--ink)] mt-3 leading-snug">
                      {req.title}
                    </h3>
                    <p className="text-sm text-[var(--sub)] mt-2 leading-relaxed">
                      {req.description}
                    </p>

                    <div className="tnum flex items-center gap-4 mt-3.5 text-xs text-[var(--sub)]">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[var(--muted)]" />
                        {req.targetDate}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[var(--muted)]" />
                        {req.region}
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[var(--line)] flex items-center justify-between gap-3 flex-wrap">
                    {author && <UserInlineCard user={author} />}

                    {isMine ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            updateClientRequest(req.id, {
                              status: isClosed ? "open" : "closed",
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--ink)]"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                          {isClosed ? "재오픈" : "마감"}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditRequestModal(req)}
                          className="p-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--quiet)] text-[var(--sub)] hover:text-[var(--ink)]"
                          title="구인글 수정"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm("이 구인글을 삭제하시겠습니까?")
                            ) {
                              deleteClientRequest(req.id);
                            }
                          }}
                          className="p-1.5 rounded-lg border border-[var(--line)] hover:border-[var(--accent)] text-[var(--sub)] hover:text-[var(--accent)]"
                          title="구인글 삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 shrink-0">
                        <ReportButton
                          targetType="other"
                          targetId={req.id}
                          targetHandle={req.authorHandle}
                          targetLabel={req.title}
                        />
                        {!isClosed && (
                          <button
                            type="button"
                            onClick={() =>
                              openApplicationModal({
                                contextType: "request",
                                contextTitle: `[${meta.shortLabel} 구인 제안] ${req.title}`,
                                contextLink: `/pro/${validCategory}`,
                                partnerHandle: req.authorHandle,
                                schedule: req.targetDate,
                                presetRoleOrOption: `${meta.shortLabel} 포트폴리오 제안 (${req.budgetText})`,
                                openChatUrl: author?.openChatUrl,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-xs font-semibold shrink-0 transition-colors"
                          >
                            <Send className="w-3.5 h-3.5" />
                            제안하기
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* New Client Request Modal */}
      {reqModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-7 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-[var(--ink)]">
                {editingRequest
                  ? `${meta.shortLabel} 구인글 수정`
                  : `${meta.shortLabel} 구인글 등록`}
              </h3>
              <button
                onClick={() => {
                  setReqModalOpen(false);
                  setEditingRequest(null);
                }}
                className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRequest} className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  제목
                </label>
                <input
                  type="text"
                  required
                  value={reqTitle}
                  onChange={(e) => setReqTitle(e.target.value)}
                  placeholder={`예: 1월 서코 일요일 남캐 ${meta.shortLabel} 구합니다`}
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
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
                    className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    희망 예산
                  </label>
                  <input
                    type="text"
                    required
                    value={reqBudget}
                    onChange={(e) => setReqBudget(e.target.value)}
                    className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    연동 행사
                  </label>
                  <select
                    value={reqEventId}
                    onChange={(e) => selectEvent(e.target.value)}
                    className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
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
                  <label className="block text-sm font-semibold mb-1.5">
                    희망 날짜
                  </label>
                  <input
                    type="date" required min={event?.startDate} max={event?.endDate}
                    value={reqDate}
                    onChange={(e) => setReqDate(e.target.value)}
                    className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  희망 지역 · 수령 방식
                </label>
                <input
                  type="text"
                  required
                  value={reqRegion}
                  onChange={(e) => setReqRegion(e.target.value)}
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  상세 요청 사항
                </label>
                <textarea
                  rows={3}
                  required
                  value={reqDesc}
                  onChange={(e) => setReqDesc(e.target.value)}
                  placeholder="원하시는 스타일, 시간대, 특이사항을 적어주세요."
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setReqModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[var(--line-strong)] text-sm font-semibold"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold"
                >
                  {editingRequest ? "수정 저장" : "등록하기"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {editingPro && (
        <EditProProfileModal
          profile={editingPro}
          onClose={() => setEditingPro(null)}
        />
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
        <div className="p-10 text-center text-sm text-[var(--sub)]">
          전문 직군 정보를 불러오는 중...
        </div>
      }
    >
      <ProCategoryInner category={category} />
    </Suspense>
  );
}
