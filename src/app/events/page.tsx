"use client";

import { BoardHeading } from "@/components/BoardHeading";
import { SaveButton } from "@/components/SaveButton";

import React, { useState } from "react";
import { koreaDate } from "@/lib/events-data";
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
import { eventListings } from "@/lib/event-listings";
import { useCosMeet } from "@/context/CosMeetContext";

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
    syncOfficialEvents,
    isBlocked,
    isLoggedIn,
    teamPosts,
    proProfiles,
    showToast,
  } = useCosMeet();
  const [expanded, setExpanded] = useState<string[]>([]);
  const [regionFilter, setRegionFilter] = useState<string>("all");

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
    const { teamCount, proCount } = eventListings(eventId, teamPosts, proProfiles, false, isBlocked);
    const shareUrl = `${window.location.origin}/events#${encodeURIComponent(eventId)}`;
    const text = `[${shortName} (${dateLabel}) 코스프레 모아보기]\n• 현재 모집 중인 팀코: ${teamCount}팀\n• 해당 행사 예약 가능 작업자(메쿠·진사·가발·수주): ${proCount}명\n공석 확인 및 예약 바로가기 👉 ${shareUrl}\n#${shortName.replace(/\s+/g, "")} #코스프레_팀구 #메쿠사 #코스라운지`;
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
            공식 행사 일정
          </h1>
          <p className="text-sm text-[var(--sub)] mt-1">
            행사별 일정과 모집 중인 팀을 확인하세요.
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
        {filteredEvents.length === 0 && <p className="py-8 text-center text-sm">현재 확인된 예정 행사가 없어요.</p>}
        {filteredEvents.map((ev) => {
          const dday = computeDDayLabel(ev.startDate, ev.endDate);
          const { teamCount, openTeamSlots, proCount, category } =
            eventListings(ev.id, teamPosts, proProfiles, isLoggedIn, isBlocked);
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
                      </span>
                      <span className="text-[var(--line-strong)]">·</span>
                      <span className="text-[13px] text-[var(--sub)]">
                        {ev.region}
                      </span>
                    </div>

                    <h2 className="text-lg sm:text-xl font-bold text-[var(--ink)]">
                      {ev.title}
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
                <div className="tnum flex items-center gap-3 text-[13px] font-semibold">
                  <span className="text-[var(--ink)]">
                    모집 팀코{" "}
                    <strong className="text-[var(--accent)]">
                      {teamCount}팀
                    </strong>{" "}
                    (공석 {openTeamSlots}자리)
                  </span>
                  <span className="text-[var(--line-strong)]">·</span>
                  <span className="text-[var(--sub)]">
                    작업자 {proCount}명
                  </span>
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
                  <Link
                    href={`/pro/${category}?event=${encodeURIComponent(ev.id)}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line-strong)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--ink)] transition-colors"
                  >
                    작업자 보기
                  </Link>
                  <Link
                    href={`/team?event=${encodeURIComponent(ev.id)}&open=1`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-white text-xs font-semibold transition-colors"
                  >
                    <Users className="w-3.5 h-3.5" />
                    팀코 보기
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="flex items-start gap-2.5 px-1 text-xs text-[var(--muted)]">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <p>
          {filteredEvents.some(event => event.fromSnapshot) && "‘이전 확인 일정’은 이번 조회에서 주최 측 원문을 읽지 못해 마지막으로 확인한 날짜를 표시한 행사예요. "}
          일정 받기를 누르면 캘린더용 파일(.ics)이 다운로드됩니다. 방문 전 주최 측 공지에서 날짜와 장소를 확인하세요.
          {eventsSyncedAt && (
            <span className="tnum ml-1.5 text-[var(--sub)]">
              (최근 조회:{" "}
              {new Date(eventsSyncedAt).toLocaleTimeString("ko-KR", {
                hour: "2-digit",
                minute: "2-digit",
              })}
              )
            </span>
          )}
        </p>
      </div>
    </div>
  );
}
