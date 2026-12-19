"use client";

import { BoardHeading } from "@/components/BoardHeading";
import { SaveButton } from "@/components/SaveButton";

import React, { useState } from "react";
import { koreaDate, type EventSourceStatus } from "@/lib/events-data";
import { downloadEvent } from "@/lib/calendar";
import Link from "next/link";
import {
  Calendar,
  Copy,
  CalendarPlus,
  ExternalLink,
  Info,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Ticket,
  Users,
} from "lucide-react";
import { eventListings, eventRecruitment } from "@/lib/event-listings";
import { findTeamLinks, teamEvents } from "@/lib/x-teams";
import { xAccounts } from "@/lib/x-directory";
import { directoryFor } from "@/lib/work-directory";
import { PRO_CATEGORY_META } from "@/lib/types";
import { useCosMeet } from "@/context/CosMeetContext";

const fields = (["makeup", "photo", "wig", "craft"] as const).map(category => ({
  category,
  label: category === "craft" ? "의상·소품" : PRO_CATEGORY_META[category].shortLabel,
  links: directoryFor(category, xAccounts),
}));
const directoryCount = new Set(fields.flatMap(field => field.links.map(link => link.url))).size;

const sourceState: Record<EventSourceStatus["state"], string> = {
  updated: "공식 일정 확인",
  empty: "예정된 행사 없음",
  unreachable: "원문 조회 실패",
  unrecognized: "일정 형식 확인 필요",
  review: "장소 또는 날짜 확인 필요",
  cancelled: "취소 공지 확인",
};
function lastChecked(time: string) {
  return time.length === 10 ? time : new Date(time).toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul", year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

function computeDDayLabel(startDate: string, endDate: string): {
  label: string;
  isUrgent: boolean;
} {
  const today = koreaDate();
  if (startDate <= today && today <= endDate) {
    return { label: "진행중", isUrgent: true };
  }
  const diffDays = (Date.parse(startDate) - Date.parse(today)) / 86400000;
  if (diffDays < 0) return { label: "종료", isUrgent: false };
  return { label: `D-${diffDays}`, isUrgent: diffDays <= 21 };
}

export default function EventsHubPage() {
  const {
    events,
    isSyncingEvents,
    eventsSyncedAt,
    eventsSources,
    syncOfficialEvents,
    isBlocked,
    isLoggedIn,
    teamPosts,
    proProfiles,
    showToast,
  } = useCosMeet();
  const [expanded, setExpanded] = useState<string[]>([]);
  const [workerEvent, setWorkerEvent] = useState<string | null>(null);
  const [regionFilter, setRegionFilter] = useState<string>("all");

  const today = koreaDate();
  const dates = teamEvents(events, today);
  const linksFor = (members: boolean) => findTeamLinks(dates, {
    eventFilter: "all", purposeFilter: "all", searchQuery: "", onlyOpenSlots: false,
  }, today, teamPosts.filter(post => (members || post.visibility === "public") && !isBlocked(post.authorHandle)));
  const links = linksFor(isLoggedIn);
  const extraDates = dates.filter(date => !events.some(ev => ev.id === date.id) &&
    links.some(link => link.eventId === date.id));
  const regions = Array.from(new Set(events.map((e) => e.region)));
  const filteredEvents = events.filter((e) =>
    regionFilter === "all" ? true : e.region === regionFilter
  );

  const handleCopyEventPromo = async (
    eventId: string,
    shortName: string,
    dateLabel: string
  ) => {
    // Shared text only describes listings visible without a membership.
    const members = eventListings(eventId, teamPosts, proProfiles, false, isBlocked);
    const { total, breakdown } = eventRecruitment(eventId, members, linksFor(false));
    const shareUrl = `${window.location.origin}/events/${encodeURIComponent(eventId)}`;
    const text = [
      `[${shortName} (${dateLabel}) 코스프레 모아보기]`,
      total && `• 팀코 모집글 ${total}건 (${breakdown})`,
      members.proCount && `• 행사 등록 작업자 ${members.proCount}명`,
      `• 전체 외부 작업자 링크 ${directoryCount}건 (일정은 개별 확인)`,
      `행사 안내 👉 ${shareUrl}`,
      `#${shortName.replace(/\s+/g, "")} #코스프레_팀구 #메쿠사 #코스라운지`,
    ].filter(Boolean).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${shortName} X(트위터) 홍보 문구가 클립보드에 복사되었습니다.`);
    } catch {
      showToast(`${shortName} 링크: ${shareUrl}`);
    }
  };

  return (
    <div className="event-board space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--line)]">
        <BoardHeading art="hall">
          <h1 className="text-2xl font-bold text-[var(--ink)] tracking-tight">
            코스프레 행사 일정
          </h1>
          <p className="text-sm text-[var(--sub)] mt-1">
            행사 이름을 누르면 장소와 팀코 모집글을 확인할 수 있어요.
          </p>
        </BoardHeading>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => void syncOfficialEvents(false)}
            disabled={isSyncingEvents}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] hover:bg-[var(--quiet)] text-[13px] font-semibold text-[var(--ink)] disabled:opacity-50 transition-colors"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[var(--accent)] ${
                isSyncingEvents ? "animate-spin" : ""
              }`}
            />
            일정 새로고침
          </button>
          <Link
            href="/partner"
            className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-[13px] font-semibold transition-colors"
          >
            작업자 프로필 등록
          </Link>
        </div>
      </div>

      {/* Region Filter */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setRegionFilter("all")}
          className={`px-3.5 py-1.5 rounded-lg text-[13px] font-semibold border shrink-0 transition-colors ${
            regionFilter === "all"
              ? "bg-[var(--ink)] text-[var(--surface)] border-[var(--ink)]"
              : "bg-[var(--surface)] border-[var(--line)] text-[var(--sub)] hover:text-[var(--ink)]"
          }`}
        >
          전체 지역 ({events.length})
        </button>
        {regions.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRegionFilter(r)}
            className={`px-3.5 py-1.5 rounded-lg text-[13px] font-semibold border shrink-0 transition-colors ${
              regionFilter === r
                ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                : "bg-[var(--surface)] border-[var(--line)] text-[var(--sub)] hover:text-[var(--ink)]"
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      {/* Clean Editorial Event List */}
      <div className="space-y-4">
        {regionFilter === "all" && extraDates.map(date => (
          <Link key={date.id} href={`/team?event=${encodeURIComponent(date.id)}`}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--wash)] px-4 py-3 text-sm font-semibold">
            <span>{date.shortName} · {date.dateLabel}</span>
            <span className="text-[var(--accent)]">X 팀코 모집글 {links.filter(link => link.eventId === date.id).length}건 →</span>
          </Link>
        ))}
        {filteredEvents.length === 0 && <p className="py-8 text-center text-sm">현재 확인된 예정 행사가 없어요.</p>}
        {filteredEvents.map((ev) => {
          const dday = computeDDayLabel(ev.startDate, ev.endDate);
          const members = eventListings(ev.id, teamPosts, proProfiles, isLoggedIn, isBlocked);
          const recruitment = eventRecruitment(ev.id, members, links);
          const showWorkers = workerEvent === ev.id;
          const dateLabel = ev.startDate.slice(0, 4) + "." + ev.dateLabel;

          return (
            <article key={ev.id} id={ev.id} className="event-entry cm-panel p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <time
                    dateTime={ev.startDate}
                    className="event-stamp tnum"
                  >
                    <span className="text-[11px] font-semibold text-[var(--sub)]">
                      {Number(ev.startDate.slice(5, 7))}월
                    </span>
                    <span className="text-xl font-extrabold leading-tight">
                      {ev.startDate.slice(-2)}
                    </span>
                  </time>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`tnum px-2 py-0.5 rounded-md text-xs font-bold ${
                          dday.isUrgent
                            ? "bg-[var(--accent)] text-white"
                            : "bg-[var(--quiet)] text-[var(--sub)]"
                        }`}
                      >
                        {dday.label}
                      </span>
                      <span className="text-[13px] font-semibold text-[var(--accent)]">
                        {ev.organizer}
                        {ev.fromSnapshot && " · 이전 확인 일정"}
                        {ev.fromSnapshot && ev.verifiedAt && " · " + lastChecked(ev.verifiedAt)}
                      </span>
                      <span className="text-[var(--line-strong)]">·</span>
                      <span className="text-[13px] text-[var(--sub)]">
                        {ev.region}
                      </span>
                    </div>

                    <h2 className="text-lg sm:text-xl font-bold text-[var(--ink)]">
                      <Link className="hover:underline" href={`/events/${encodeURIComponent(ev.id)}`}>{ev.title}</Link>
                    </h2>

                    <div className="tnum flex items-center gap-x-4 gap-y-1 flex-wrap text-[15px] text-[var(--sub)]">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[var(--muted)]" />
                        {dateLabel}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[var(--muted)]" />
                        {ev.venue}
                      </span>
                    </div>
                  </div>
                </div>

                <a
                  href={ev.officialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--sub)] hover:text-[var(--ink)] shrink-0 self-start transition-colors"
                >
                  공식 홈페이지
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="guide-disclosure">
                <button type="button" aria-expanded={expanded.includes(ev.id)} aria-controls={"guide-" + ev.id}
                  onClick={() => setExpanded(prev => prev.includes(ev.id) ? prev.filter(id => id !== ev.id) : [...prev, ev.id])}>
                  예매 · 탈의실 · 촬영 안내
                </button>
              <div id={"guide-" + ev.id} className="event-guide grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[var(--line)] text-[13.5px]">
                <div className="flex items-start gap-2.5">
                  <Ticket className="w-4 h-4 text-[var(--muted)] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-[var(--ink)] block">
                      예매 · 탈의실
                    </span>
                    <p className="text-[var(--sub)] mt-0.5">{ev.ticketInfo}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[var(--muted)] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-[var(--ink)] block">
                      소품 · 촬영 가이드
                    </span>
                    <p className="text-[var(--sub)] mt-0.5">{ev.cosplayGuide}</p>
                  </div>
                </div>
              </div>

              </div>

              {/* Footer Actions */}
              <div className="event-footer pt-4 border-t border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="tnum space-y-1 text-[13px] font-semibold">
                  <Link href={recruitment.href} className="hover:underline">
                    {recruitment.total ? <>팀코 모집글 <strong className="text-[var(--accent)]">{recruitment.total}건</strong>
                      <span className="text-[var(--sub)]"> ({recruitment.breakdown})</span></> : "아직 팀코 모집글이 없어요"}
                  </Link>
                  <div className="text-[var(--sub)]">
                    {members.proCount > 0 && <Link className="text-[var(--accent)] hover:underline"
                      href={members.proHref}>행사 등록 작업자 {members.proCount}명 · </Link>}
                    전체 외부 작업자 링크 {directoryCount}건
                  </div>
                </div>

                <div className="event-buttons flex items-center gap-2 flex-wrap">
                  <SaveButton item={"event:" + ev.id} title={ev.title} compact />
                  <button type="button" className="save-button" onClick={() => downloadEvent(ev)}
                    title="캘린더에 추가할 .ics 파일 다운로드">
                    <CalendarPlus size={17} /> 일정 받기
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyEventPromo(
                        ev.id,
                        ev.shortName,
                        dateLabel
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--sub)] hover:text-[var(--ink)] transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    X 문구 복사
                  </button>
                  <button type="button" aria-expanded={showWorkers} aria-controls={`workers-${ev.id}`}
                    onClick={() => setWorkerEvent(showWorkers ? null : ev.id)}
                    className="worker-toggle inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line-strong)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--ink)] transition-colors"
                  >
                    {showWorkers ? "작업자 닫기" : "작업자 보기"}
                  </button>
                  <Link
                    href={recruitment.href}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-xs font-semibold transition-colors"
                  >
                    <Users className="w-3.5 h-3.5" />
                    팀코 보기
                  </Link>
                </div>
              </div>
              <div id={`workers-${ev.id}`} hidden={!showWorkers} className="rounded-xl bg-[var(--wash)] p-4 text-sm">
                {members.proCount > 0 && <Link className="mb-3 block font-bold text-[var(--accent)]"
                  href={members.proHref}>{ev.shortName} 등록 작업자 {members.proCount}명 보기 →</Link>}
                <p className="mb-3 text-[var(--sub)]">외부 작업자는 행사와 관계없이 모아둔 목록이에요. 예약 가능 여부는 각 링크에서 확인해 주세요.</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {fields.map(({ category, label, links }) => (
                    <Link key={category} href={`/pro/${category}#x-directory`}
                      className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-1 py-3 text-center font-semibold hover:border-[var(--accent)]">
                      {label} <span className="text-[var(--accent)]">{links.length}건</span>
                    </Link>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {eventsSources.length > 0 && (
        <details className="rounded-xl border border-[var(--line)] p-4 text-sm">
          <summary className="cursor-pointer font-semibold">주최 측별 일정 확인 내역</summary>
          <ul className="mt-3 space-y-2 text-[var(--sub)]">
            {eventsSources.map(source => (
              <li key={source.url}>
                <a className="font-bold underline" href={source.url} target="_blank" rel="noreferrer">{source.name}</a>
                {" · "}{sourceState[source.state]}
                {source.lastSuccessAt && " · 마지막 확인 " + lastChecked(source.lastSuccessAt)}
                {source.snapshotCount > 0 && " · 이전 일정 " + source.snapshotCount + "건 사용"}
                {source.pending.length > 0 && " · 확인 대기 " + source.pending.join(", ")}
                {source.cancelled.length > 0 && " · 취소 " + source.cancelled.join(", ")}
                {source.changed.length > 0 && " · 일정 변경 " + source.changed.join(", ")}
              </li>
            ))}
          </ul>
        </details>
      )}
      <div className="flex items-start gap-2.5 px-1 text-xs text-[var(--muted)]">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <p>
          {filteredEvents.some(event => event.fromSnapshot) && "‘이전 확인 일정’은 이번 조회에서 주최 측 원문을 읽지 못해 마지막으로 확인한 날짜를 표시한 행사예요. "}
          일정 받기를 누르면 캘린더용 파일(.ics)이 다운로드됩니다. 방문 전 주최 측 공지에서 날짜와 장소를 확인하세요.
          {eventsSyncedAt && (
            <span className="tnum ml-1.5 text-[var(--sub)]">
              (최근 확인 {lastChecked(eventsSyncedAt)})
            </span>
          )}
        </p>
      </div>
    </div>
  );
}
