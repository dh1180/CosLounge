"use client";

import { Modal } from "@/components/Modal";

import { proCover } from "@/lib/mascots";
import { BoardHeading } from "@/components/BoardHeading";
import { SaveButton } from "@/components/SaveButton";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { countWorkers, eventWorkers, eventWorkerHref, proBoardHref, requestVisible } from "@/lib/event-listings";
import { isListingDate, koreaDate } from "@/lib/events-data";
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

export default function ProCategoryClient({
  category,
  requests,
  eventFilter,
  allCategories,
}: {
  category: string;
  requests: boolean;
  eventFilter: string;
  allCategories: boolean;
}) {
  const router = useRouter();

  const validCategory: ProCategory =
    category === "photo" || category === "wig" || category === "craft"
      ? category
      : "makeup";

  const meta = PRO_CATEGORY_META[validCategory];

  const {
    isLoggedIn,
    isHydrating,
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

  const subTab = requests ? "requests" : "catalog";
  React.useEffect(() => {
    if (isHydrating || !window.location.hash) return;
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: "center" });
  }, [isHydrating, subTab, validCategory]);
  const setEventFilter = (id: string, showRequests = requests) => {
    const href = allCategories && id !== "all" ? eventWorkerHref(id) : proBoardHref(validCategory, id, showRequests);
    router.replace(href, { scroll: false });
  };
  const [editingPro, setEditingPro] = useState<ProProfile | null>(null);
  const [editingRequest, setEditingRequest] = useState<ClientRequest | null>(
    null
  );

  const [reqModalOpen, setReqModalOpen] = useState(false);
  const [reqSaving, setReqSaving] = useState(false);
  const [reqError, setReqError] = useState("");
  const [reqTitle, setReqTitle] = useState("");
  const [reqGenreChar, setReqGenreChar] = useState("");
  const today = koreaDate();
  const { eventId: reqEventId, event, selectEvent, date: reqDate, setDate: setReqDate,
    region: reqRegion, setRegion: setReqRegion } = useEventFields(events, today);
  const [reqBudget, setReqBudget] = useState("");
  const [reqDesc, setReqDesc] = useState("");

  const categoryPros = eventFilter === "all"
    ? proProfiles.filter(p => p.category === validCategory && !isBlocked(p.userHandle) &&
        (!p.paused || currentUser?.handle === (p.createdBy ?? p.userHandle)))
    : eventWorkers(eventFilter, proProfiles, isLoggedIn, isBlocked)
        .filter(p => allCategories || p.category === validCategory);
  const workerCount = countWorkers(categoryPros);

  const categoryRequests = clientRequests.filter((r) => {
    if (isBlocked(r.authorHandle)) return false;
    if (r.category !== validCategory) return false;
    if (eventFilter !== "all" && r.eventId !== eventFilter) return false;
    return requestVisible(r, today, currentUser?.handle);
  });

  const openEditRequestModal = (req: ClientRequest) => {
    setReqError("");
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

  const closeRequestModal = () => {
    if (reqSaving) return;
    setReqModalOpen(false);
    setEditingRequest(null);
    selectEvent("none");
    setReqDate("");
    setReqRegion("");
    setReqBudget("");
    setReqTitle("");
    setReqGenreChar("");
    setReqDesc("");
    setReqError("");
  };

  const saveRequest = async (write: () => Promise<boolean>) => {
    if (reqSaving) return false;
    setReqSaving(true);
    try {
      return await write();
    } finally {
      setReqSaving(false);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reqSaving) return;
    if (!isListingDate(reqDate, event) || (reqEventId !== "none" && !event)) {
      setReqError("행사와 의뢰 날짜를 다시 확인해 주세요.");
      return;
    }
    const fields = {
      eventId: reqEventId === "none" ? undefined : reqEventId,
      title: reqTitle.trim(),
      genreCharacter: reqGenreChar.trim(),
      targetDate: reqDate,
      region: reqRegion.trim(),
      budgetText: reqBudget.trim(),
      description: reqDesc.trim(),
    };
    if (!fields.title || !fields.genreCharacter || !fields.region || !fields.budgetText || !fields.description) {
      setReqError("빈 항목을 채워 주세요.");
      return;
    }
    setReqError("");
    const saved = await saveRequest(() => editingRequest
      ? updateClientRequest(editingRequest.id, fields)
      : createClientRequest({ category: validCategory, ...fields }));
    if (saved) closeRequestModal();
    else setReqError("구인글을 저장하지 못했어요. 다시 시도해 주세요.");
  };

  return (
    <div className="pro-board space-y-6">
      <nav className="pro-nav" aria-label="작업 분야">
        {eventFilter !== "all" && (
          <Link className="col-span-full" href={eventWorkerHref(eventFilter)} aria-current={allCategories ? "page" : undefined}>
            전체 분야
          </Link>
        )}
        {ALL_PRO_KEYS.map(({ key, icon }) => (
          <Link key={key} href={proBoardHref(key, eventFilter, requests)}
            aria-current={!allCategories && key === validCategory ? "page" : undefined}>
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
            {allCategories ? "행사 등록 작업자" : meta.label}
          </h1>
          <p className="text-sm text-[var(--sub)] mt-1">{allCategories
            ? "선택한 행사에 예약 가능 일정을 등록한 회원만 보여요. 실제 예약 가능 여부는 작업자에게 확인해 주세요."
            : meta.description}</p>
        </BoardHeading>

        {!allCategories && <div className="inline-flex rounded-xl bg-[var(--quiet)] p-1 self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setEventFilter(eventFilter, false)}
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
            onClick={() => setEventFilter(eventFilter, true)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              subTab === "requests"
                ? "bg-[var(--surface)] text-[var(--ink)] shadow-xs"
                : "text-[var(--sub)] hover:text-[var(--ink)]"
            }`}
          >
            구인글 ({categoryRequests.length})
          </button>
        </div>}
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
            disabled={reqSaving}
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
              <h2 className="font-bold">코스라운지 작업자 {workerCount}명{workerCount !== categoryPros.length && ` · 프로필 ${categoryPros.length}개`}</h2>
              {eventFilter === "all" && (
                <a href="#x-directory" className="text-sm font-semibold text-[var(--accent)]">
                  외부 작업자 보기 ↓
                </a>
              )}
            </div>
          )}
          {categoryPros.length === 0 && eventFilter !== "all" && (
            <div className="cm-panel p-6 text-center text-sm text-[var(--sub)]">
              선택한 행사 일정에 등록된 {allCategories ? "작업자" : meta.shortLabel} 프로필이 없습니다.
            </div>
          )}
          {categoryPros.map((pro) => {
              const owner = getUserByHandle(pro.userHandle);
              const proMeta = PRO_CATEGORY_META[pro.category];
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
                            {proMeta.shortLabel}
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
                            {pro.paused ? "휴식 중 · 본인만 볼 수 있어요" : pro.availableDatesLabel}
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
                                {!canEdit && !pro.paused && (!isLoggedIn || !!pro.userHandle) && <button
                                  type="button"
                                  onClick={() =>
                                    openApplicationModal({
                                      contextType: "pro",
                                      contextTitle: `[${proMeta.shortLabel} 의뢰] ${pro.title}`,
                                      contextLink: `/pro/${pro.category}#${pro.id}`,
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
                        {owner ? (
                          <UserInlineCard user={pro.shopName ? { ...owner, nickname: pro.shopName } : owner} showAge={false} />
                        ) : <span className="font-semibold text-sm">{pro.shopName || "회원"}</span>}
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
              행사 필터 해제하고 {meta.shortLabel} 외부 작업자도 보기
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
              const expired = req.targetDate < today;
              const isClosed = expired || req.status === "closed";
              return (
                <article
                  key={req.id} id={`request-${req.id}`}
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
                          {expired ? "일정 종료" : isClosed ? "마감됨" : "구인중"}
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
                    {author ? <UserInlineCard user={author} /> : <span>회원</span>}

                    {isMine ? (
                      <fieldset disabled={reqSaving} className="flex items-center gap-1.5 shrink-0">
                        {!expired && <button
                          type="button"
                          onClick={() => saveRequest(() => updateClientRequest(req.id, {
                            status: isClosed ? "open" : "closed",
                          }))}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--ink)]"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                          {isClosed ? "재오픈" : "마감"}
                        </button>}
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
                          onClick={async () => {
                            if (
                              window.confirm("이 구인글을 삭제하시겠습니까?")
                            ) {
                              await saveRequest(() => deleteClientRequest(req.id));
                            }
                          }}
                          className="p-1.5 rounded-lg border border-[var(--line)] hover:border-[var(--accent)] text-[var(--sub)] hover:text-[var(--accent)]"
                          title="구인글 삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </fieldset>
                    ) : (
                      <div className="flex items-center gap-2 shrink-0">
                        <ReportButton
                          targetType="other"
                          targetId={req.id}
                          targetHandle={req.authorHandle}
                          targetLabel={req.title}
                        />
                        {!isClosed && (!isLoggedIn || !!req.authorHandle) && (
                          <button
                            type="button"
                            onClick={() =>
                              openApplicationModal({
                                contextType: "request",
                                contextTitle: `[${meta.shortLabel} 구인 제안] ${req.title}`,
                                contextLink: `${proBoardHref(validCategory, "all", true)}#request-${req.id}`,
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
        <Modal label={editingRequest ? "구인글 수정" : "구인글 등록"} closeOnBackdrop={false}
          onClose={closeRequestModal}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-lg max-h-[91dvh] overflow-y-auto rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-7 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-[var(--ink)]">
                {editingRequest
                  ? `${meta.shortLabel} 구인글 수정`
                  : `${meta.shortLabel} 구인글 등록`}
              </h3>
              <button
                disabled={reqSaving}
                onClick={closeRequestModal}
                aria-label="구인글 작성 닫기"
                className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRequest} aria-busy={reqSaving}>
              <fieldset disabled={reqSaving} className="min-w-0 mt-5 space-y-4">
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
                    placeholder="예: 50,000원 내외"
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
                    type="date" required min={event && event.startDate > today ? event.startDate : today} max={event?.endDate}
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

              {reqError && <p role="alert" className="text-sm text-[var(--accent)]">{reqError}</p>}
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={closeRequestModal}
                  className="px-4 py-2.5 rounded-xl border border-[var(--line-strong)] text-sm font-semibold"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold"
                >
                  {reqSaving ? "저장 중..." : editingRequest ? "수정 저장" : "등록하기"}
                </button>
              </div>
              </fieldset>
            </form>
          </div>
        </Modal>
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
