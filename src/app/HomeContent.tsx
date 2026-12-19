"use client";

import { mascotImage, proCover, type Illustration } from "@/lib/mascots";
import { SaveButton } from "@/components/SaveButton";

import { useEffect, useRef, useState } from "react";
import { initialSlides, posterQueue, updateSlides } from "@/lib/poster-queue";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight, CalendarDays, Camera, ChevronLeft, ChevronRight,
  Hammer, MapPin, Scissors, Search, Sparkles,
} from "lucide-react";
import { XTeamLinks } from "@/components/XTeamLinks";
import { WorkLinks } from "@/components/XDirectory";
import { koreaDate } from "@/lib/events-data";
import { findTeamLinks, teamEvents } from "@/lib/x-teams";
import { homeDirectory } from "@/lib/work-directory";
import { xAccounts } from "@/lib/x-directory";
import { eventListings } from "@/lib/event-listings";
import { useCosMeet } from "@/context/CosMeetContext";
import { PRO_CATEGORY_META, type CosEvent } from "@/lib/types";
import { useTeamView } from "@/components/TeamView";
import { TeamCard } from "@/components/TeamCard";
import { MannerTempPill, MembersOnlyLockCard, UserAvatar } from "@/components/UserBadges";

const services = [
  ["makeup", Sparkles], ["photo", Camera], ["wig", Scissors], ["craft", Hammer],
] as const;

const scenes = ["ilsan", "suwon", "illustar", "busan", "spring", "cheongju"] as const;
type Scene = typeof scenes[number];
const posters: Record<Scene, Illustration> = {
  ilsan: "cafe", suwon: "winter", illustar: "guide", busan: "busan", spring: "field", cheongju: "atrium",
};
const sceneByEvent: Partial<Record<string, Scene>> = {
  "ev-cw-341": "ilsan", "ev-cw-342": "suwon", "ev-illustar-15": "illustar",
  "ev-cw-343": "busan", "ev-cw-344": "spring", "ev-cw-345": "cheongju",
};

function Spotlight({ events, onPick, teamEventIds }: { events: CosEvent[]; teamEventIds: Set<string>; onPick: (id: string, teams: boolean) => void }) {
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const [slides, setSlides] = useState(initialSlides);
  const [idle, setIdle] = useState(false);
  const canWarmPosters = slides.ready.length >= 2 && slides.ready.length < events.length;
  useEffect(() => {
    if (!canWarmPosters || idle) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (connection?.saveData || connection?.effectiveType?.includes("2g")) return;
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(() => setIdle(true), { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(() => setIdle(true), 2000);
    return () => window.clearTimeout(timer);
  }, [canWarmPosters, idle]);
  const { teamPosts, proProfiles, isBlocked, isLoggedIn } = useCosMeet();
  if (!events.length) return null;
  const index = slides.position % events.length;
  const event = events[index];
  const edition = event.title.match(/^제\d+회/)?.[0];
  const theme = edition && event.title.match(/\(([^()]+)\)$/)?.[1];
  const name = edition ? event.title.slice(edition.length).split(" (")[0].trim() : event.title;
  const lineup = events.map((item, i) => sceneByEvent[item.id] ?? scenes[i % scenes.length]);
  const scene = lineup[index];
  const { teamCount, proCount } = eventListings(event.id, teamPosts, proProfiles, isLoggedIn, isBlocked);
  const hasTeams = teamCount > 0 || teamEventIds.has(event.id);
  const hasPros = proCount > 0;

  // Count rapid taps from the requested slide, but keep the current artwork and
  // details together until the destination is decoded.
  function move(step: number) {
    setSlides(state => updateSlides(state, lineup, { step }));
  }

  function posterSettled(art: Scene) {
    // A failed image must not make the event details unreachable.
    setSlides(state => updateSlides(state, lineup, { settled: art }));
  }

  return (
    <section className="spotlight" data-art={scene} aria-label="주요 행사"
      onTouchStart={e => {
        const point = e.touches[0];
        swipe.current = e.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
      }}
      onTouchCancel={() => { swipe.current = null; }}
      onTouchEnd={e => {
        const start = swipe.current;
        swipe.current = null;
        if (!start || !events.length) return;
        const dx = e.changedTouches[0].clientX - start.x;
        const dy = e.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          move(dx < 0 ? 1 : -1);
        }
      }}>
      <span aria-hidden="true" className="issue-number">{edition?.slice(1, -1) ?? event.startDate.slice(5, 7)}</span>
      <div className="poster" aria-hidden="true">
        {posterQueue(slides, lineup, idle).map(({ art, priority }) => (
          <Image key={art} src={mascotImage(posters[art])} alt="" fill
            sizes="(max-width: 760px) 100vw, 640px" loading="eager"
            fetchPriority={priority}
            style={{ opacity: art === scene ? 1 : 0 }}
            onLoad={() => posterSettled(art)} onError={() => posterSettled(art)} />
        ))}
      </div>
      <div className="feature-copy" aria-live="polite">
        <div className="feature-tag">행사 캘린더{edition && <span>{edition}{theme && " · " + theme}</span>}</div>
        <h1><span className="sr-only">코스라운지 코스프레 행사 일정 · </span>{name}</h1>
        <div className="feature-info">
          <span><CalendarDays size={17} />{event.startDate.slice(0,4)}.{event.dateLabel}</span>
          <span><MapPin size={17} />{event.venue}</span>
        </div>
        <div className="feature-cta">
          {(hasTeams || hasPros) && (
            <button onClick={() => onPick(event.id, hasTeams)}>
              {hasTeams ? "모집글 보기" : "작업자 보기"} <ArrowRight size={17} />
            </button>
          )}
          <Link href={`/events/${encodeURIComponent(event.id)}`}>행사 안내</Link>
          <SaveButton item={"event:" + event.id} title={event.title} compact />
        </div>
      </div>
      {events.length > 1 && (
        <div className="slide-controls">
          <button aria-label="이전 행사" onClick={() => move(-1)}>
            <ChevronLeft size={19} />
          </button>
          <span><b>{index + 1}</b> / {events.length}</span>
          <button aria-label="다음 행사" onClick={() => move(1)}>
            <ChevronRight size={19} />
          </button>
        </div>
      )}
    </section>
  );
}

export default function HomeContent() {
  const view = useTeamView();
  const {
    currentUser,
    isLoggedIn,
    isBlocked,
    events,
    teamPosts,
    proProfiles,
    users,
    getUserByHandle,
    openApplicationModal,
  } = useCosMeet();

  const eventStrip = useRef<HTMLDivElement>(null);
  const [selectedEventId, setSelectedEventId] = useState<string>("all");

  const [board, setBoard] = useState<"teams" | "pros">("teams");
  const isTeams = board === "teams";
  const today = koreaDate();
  const teamDates = teamEvents(events, today);
  const filterEvents = isTeams ? teamDates : events;
  const activeEvent = filterEvents.find(e => e.id === selectedEventId);
  const [limit, setLimit] = useState(6);
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const matches = (...values: string[]) =>
    !term || values.some((value) => value.toLowerCase().includes(term));

  const filteredTeams = teamPosts.filter((post) => {
    if (isBlocked(post.authorHandle)) return false;
    if (activeEvent && post.eventId !== activeEvent.id) return false;
    if (!post.slots.some((slot) => slot.status === "open")) return false;
    if (!isLoggedIn && post.visibility === "members_only") {
      return matches(post.genre);
    }
    return matches(
      post.genre,
      post.title,
      post.region,
      ...post.slots.map((s) => s.characterName)
    );
  });

  const filteredPros = proProfiles.filter(
    (pro) =>
      !pro.paused &&
      !isBlocked(pro.userHandle) &&
      (!activeEvent || pro.availableEventIds.includes(activeEvent.id)) &&
      (isLoggedIn || pro.visibility !== "members_only" || !term) &&
      matches(
        pro.shopName ?? "",
        pro.title,
        pro.summary,
        PRO_CATEGORY_META[pro.category].label,
        pro.region,
        getUserByHandle(pro.userHandle)?.nickname ?? ""
      )
  );

  const visibleImports = teamPosts.filter(post => (isLoggedIn || post.visibility === "public") && !isBlocked(post.authorHandle));
  const linksFor = (searchQuery: string) => findTeamLinks(teamDates, {
    eventFilter: "all", purposeFilter: "all", searchQuery, onlyOpenSlots: false,
  }, today, visibleImports);
  const allLinks = linksFor("");
  const externalTeams = isTeams ? (term ? linksFor(query) : allLinks)
    .filter(link => !activeEvent || link.eventId === activeEvent.id) : [];
  const externalPros = isTeams ? [] : homeDirectory(xAccounts, query, {
    makeup: PRO_CATEGORY_META.makeup.label, photo: PRO_CATEGORY_META.photo.label,
    wig: PRO_CATEGORY_META.wig.label, craft: PRO_CATEGORY_META.craft.label,
  });
  const memberCount = isTeams ? filteredTeams.length : filteredPros.length;
  const count = memberCount + externalTeams.length + externalPros.length;
  const firstCategory = filteredPros.find(pro => isLoggedIn || pro.visibility === "public")?.category ?? externalPros[0]?.category ?? "makeup";
  const boardPath = isTeams ? "/team" : "/pro/" + firstCategory;

  function switchBoard(next: typeof board) {
    if (board === next) return;
    setBoard(next);
    setQuery("");
    setLimit(6);
    if (!events.some(event => event.id === selectedEventId)) setSelectedEventId("all");
  }

  function showEvent(id: string, teams: boolean) {
    setSelectedEventId(id);
    const strip = eventStrip.current;
    const chip = Array.from(strip?.querySelectorAll("button") ?? []).find(el => el.dataset.event === id);
    if (strip && chip) strip.scrollLeft = chip.offsetLeft - strip.clientWidth / 2 + chip.offsetWidth / 2;
    setQuery("");
    setBoard(teams ? "teams" : "pros");
    const listings = document.getElementById("listings");
    listings?.focus({ preventScroll: true });
    listings?.scrollIntoView({ block: "start" });
  }

  const params = new URLSearchParams();
  if (activeEvent && (isTeams || filteredPros.some(pro => isLoggedIn || pro.visibility === "public"))) {
    params.set("event", activeEvent.id);
    if (!isTeams) params.set("all", "1");
  }
  if (isTeams && term) params.set("q", query.trim());
  const boardHref = boardPath + (params.size ? "?" + params : "");
  return (
    <div className="discover">
      <Spotlight teamEventIds={new Set(allLinks.map(link => link.eventId))} events={events} onPick={showEvent} />
      <section id="listings" tabIndex={-1} aria-label="모집글 탐색">
        <div className="board-actions">
          <div className="board-switch">
            <button aria-pressed={isTeams} onClick={() => switchBoard("teams")}>팀코 모집</button>
            <button aria-pressed={!isTeams} onClick={() => switchBoard("pros")}>작업자 예약</button>
            <Link className="board-all" href={boardHref}>
              {isTeams ? "게시판" : "직군별"} <ChevronRight size={15} />
            </Link>
          </div>
          <div className="board-tools">
          <label className="board-search">
            <Search size={18} />
            <input type="search" aria-label="모집글 검색" value={query}
              onChange={(e) => { setQuery(e.target.value); setLimit(6); }}
              placeholder={isTeams ? "작품, 캐릭터, 지역 검색" : "작업자, 직군 검색"} />
          </label>
          {isTeams && view.switcher}
          </div>
        </div>
        <div className="event-filters">
          <div ref={eventStrip} className="no-scrollbar" aria-label="행사 필터">
            <button aria-pressed={!activeEvent} onClick={() => setSelectedEventId("all")}>전체</button>
            {filterEvents.map((ev) => (
              <button key={ev.id} data-event={ev.id} aria-pressed={ev === activeEvent} title={ev.title + " · " + ev.dateLabel}
                onClick={() => setSelectedEventId(ev === activeEvent ? "all" : ev.id)}>
                {ev.shortName}
              </button>
            ))}
          </div>
          <select className="event-picker"
            value={activeEvent?.id ?? "all"} aria-label="전체 행사 중 선택"
            onChange={(e) => setSelectedEventId(e.target.value)}>
            <option value="all">모든 행사</option>
            {filterEvents.map((ev) => <option key={ev.id} value={ev.id}>{ev.shortName} · {ev.dateLabel}</option>)}
          </select>
          <Link href={boardHref}>
            {isTeams ? "팀코 게시판" : "직군별 보기"} <ChevronRight size={16} />
          </Link>
        </div>
        <p className="sr-only" role="status">검색 결과 {count}건</p>
        {!count ? (
          <div className="empty-results">
            <p>조건에 맞는 {isTeams ? "팀이" : "작업자가"} 없어요.</p>
            <button onClick={() => { setSelectedEventId("all"); setQuery(""); }}>조건 초기화</button>
          </div>
        ) : memberCount > 0 ? (
          <div className={isTeams && view.list ? "team-list" : "discovery-grid"}>
            {isTeams ? filteredTeams.map((post) => (
              <TeamCard key={post.id} post={post} />
            )) : filteredPros.map((pro) => {
              const owner = getUserByHandle(pro.userHandle);
              const meta = PRO_CATEGORY_META[pro.category];
              if (!isLoggedIn && pro.visibility === "members_only") {
                return <MembersOnlyLockCard key={pro.id} label="회원 전용 작업자 프로필입니다" />;
              }
              return (
                <article className="casting" key={pro.id}>
                  <SaveButton item={"pro:" + pro.id} title={pro.title} compact />
                  <Link href={`/pro/${pro.category}${activeEvent ? "?event=" + encodeURIComponent(activeEvent.id) : ""}#${pro.id}`} className="casting-link">
                    <div className="casting-art">
                      <Image
                        src={proCover(pro.category, pro.coverImage)}
                        alt=""
                        fill
                        sizes="(max-width: 640px) 100vw, 400px"
                      />
                      <span className="casting-count">{meta.shortLabel}{pro.isBoosted && " · 추천"}</span>
                    </div>
                    <div className="casting-meta">{pro.basePriceLabel}</div>
                    <h3>{pro.title}</h3>
                    <div className="casting-date">{pro.availableDatesLabel}</div>
                  </Link>
                  <footer>
                    {owner && (
                      <Link href={`/@${owner.handle}`}>
                        {pro.shopName || owner.nickname} <MannerTempPill temp={owner.mannerTemp} />
                      </Link>
                    )}
                    {currentUser?.handle === (pro.createdBy ?? pro.userHandle) ? (
                      <Link href={`/pro/${pro.category}#${pro.id}`}>프로필 관리</Link>
                    ) : <button className="inquire" onClick={() => openApplicationModal({
                      contextType: "pro",
                      contextTitle: `[${meta.shortLabel} 의뢰] ${pro.title}`,
                      contextLink: `/pro/${pro.category}#${pro.id}`,
                      schedule: activeEvent?.shortName,
                      partnerHandle: pro.userHandle,
                      presetRoleOrOption: pro.priceItems[0]?.name,
                      openChatUrl: owner?.openChatUrl,
                    })}>예약 문의</button>}
                  </footer>
                </article>
              );
            })}
          </div>
        ) : null}
        <XTeamLinks external={externalTeams} list={view.list} />
        {externalPros.length > 0 && (
          <section aria-label="외부 작업자" className="mt-5 space-y-3">
            <h2 className="text-lg font-bold">외부 작업자 <span className="text-[var(--accent)]">{externalPros.length}건</span></h2>
            <p className="text-sm text-[var(--sub)]">
              {activeEvent && !memberCount && <>{activeEvent.shortName}에 예약 가능한 회원 작업자가 없어요. </>}
              외부 목록은 행사 필터와 무관해요. 일정과 예약 가능 여부는 원문에서 확인해 주세요.
            </p>
            <WorkLinks results={externalPros.slice(0, limit)} />
            {externalPros.length > limit && (
              <button type="button" className="w-full rounded-xl bg-[var(--quiet)] py-3 text-sm font-semibold hover:text-[var(--accent)]"
                onClick={() => setLimit(limit + 12)}>작업자 더 보기 ({limit}/{externalPros.length})</button>
            )}
          </section>
        )}
      </section>

      <section className="directory">
        <div className="section-title">
          <h2>작업자 찾기</h2>
          <Link href="/partner">작업자 등록 <ChevronRight size={16} /></Link>
        </div>
        <div className="service-row">
          {services.map(([key, Icon]) => (
            <Link key={key} href={`/pro/${key}`}>
              <Image src={mascotImage(key)} alt="" fill sizes="(max-width: 760px) 50vw, 320px" />
              <span><Icon size={20} />{PRO_CATEGORY_META[key].shortLabel}</span>
            </Link>
          ))}
        </div>
      </section>
      <div className="lower-row">
        <section>
          <div className="section-title">
            <h2>행사 일정</h2>
            <Link href="/events">전체 보기 <ChevronRight size={16} /></Link>
          </div>
          {events.slice(0, 4).map((ev) => (
            <Link key={ev.id} className="directory-item" href={`/events/${encodeURIComponent(ev.id)}`}>
              <time dateTime={ev.startDate}>{ev.startDate.slice(5).replace("-", ".")}</time>
              <div><b>{ev.title}</b><p>{ev.venue}</p></div>
              <ChevronRight size={18} />
            </Link>
          ))}
        </section>
        <section>
          <div className="section-title">
            <h2>코스친소</h2>
            <Link href="/promo">더보기 <ChevronRight size={16} /></Link>
          </div>
          <Link href="/promo" className="directory-item">
            <div><b>내 코스친소 만들기</b><p>좋아하는 작품과 함께하고 싶은 활동을 알려주세요.</p></div>
            <ChevronRight size={18} />
          </Link>
          {users.filter((u) => !isBlocked(u.handle) && (isLoggedIn || u.visibility !== "members_only")).slice(0, 4).map((u) => (
            <Link key={u.id} className="directory-item" href={`/@${u.handle}`}>
              <UserAvatar nickname={u.nickname} avatarUrl={u.avatarUrl} size="md" />
              <div><b>{u.nickname}</b><p>{u.tendency.headline}</p></div>
              <small>{u.bumpedAt}</small>
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}
