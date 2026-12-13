"use client";

import { SaveButton } from "@/components/SaveButton";

import React, { useState } from "react";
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
import { useCosMeet } from "@/context/CosMeetContext";

function computeDDayLabel(startDate: string, endDate: string): {
  label: string;
  isUrgent: boolean;
} {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T23:59:59`);

  if (now >= start && now <= end) {
    return { label: "진행중", isUrgent: true };
  }
  const diffDays = Math.ceil(
    (start.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays < 0) return { label: "종료", isUrgent: false };
  if (diffDays === 0) return { label: "D-DAY", isUrgent: true };
  return { label: `D-${diffDays}`, isUrgent: diffDays <= 21 };
}

export default function EventsHubPage() {
  const {
    events,
    isSyncingEvents,
    eventsSyncedAt,
    syncOfficialEvents,
    teamPosts,
    proProfiles,
    showToast,
  } = useCosMeet();
  const [regionFilter, setRegionFilter] = useState<string>("all");

  const regions = Array.from(new Set(events.map((e) => e.region)));
  const filteredEvents = events.filter((e) =>
    regionFilter === "all" ? true : e.region === regionFilter
  );

  const handleCopyEventPromo = async (
    eventId: string,
    shortName: string,
    dateLabel: string,
    teamCount: number,
    proCount: number
  ) => {
    const shareUrl = `${window.location.origin}/team?event=${eventId}`;
    const text = `[${shortName} (${dateLabel}) 코스프레 모아보기]\n• 현재 모집 중인 팀코: ${teamCount}팀\n• 해당 행사 예약 가능 작업자(메쿠·진사·가발·수주): ${proCount}명\n공석 확인 및 예약 바로가기 👉 ${shareUrl}\n#${shortName.replace(/\s+/g, "")} #코스프레_팀구 #메쿠사 #코스밋`;
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${shortName} X(트위터) 홍보 문구가 클립보드에 복사되었습니다.`);
    } catch {
      showToast(`${shortName} 링크: ${shareUrl}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--line)]">
        <div>
          <h1 className="text-2xl font-bold text-[var(--ink)] tracking-tight">
            공식 행사 일정
          </h1>
          <p className="text-sm text-[var(--sub)] mt-1">
            행사별 장소와 참가 안내, 모집 중인 팀과 작업자를 확인하세요.
          </p>
        </div>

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
            공식 일정 동기화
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
        {filteredEvents.map((ev) => {
          const dday = computeDDayLabel(ev.startDate, ev.endDate);
          const evTeams = teamPosts.filter((t) => t.eventId === ev.id && t.slots.some(s => s.status === "open"));
          const openTeamSlots = evTeams.reduce(
            (sum, post) =>
              sum + post.slots.filter((s) => s.status === "open").length,
            0
          );
          const evPros = proProfiles.filter((p) =>
            p.availableEventIds.includes(ev.id)
          );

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
                        {ev.dateLabel}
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

              {/* Flat Key-Value Info Strip (Zero Card-ception) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[var(--line)] text-[13.5px]">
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

              {/* Footer Actions */}
              <div className="pt-4 border-t border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="tnum flex items-center gap-3 text-[13px] font-semibold">
                  <span className="text-[var(--ink)]">
                    모집 팀코{" "}
                    <strong className="text-[var(--accent)]">
                      {evTeams.length}팀
                    </strong>{" "}
                    (공석 {openTeamSlots}자리)
                  </span>
                  <span className="text-[var(--line-strong)]">·</span>
                  <span className="text-[var(--sub)]">
                    예약 가능 작업자 {evPros.length}명
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <SaveButton item={"event:" + ev.id} title={ev.title} />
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
                        ev.dateLabel,
                        evTeams.length,
                        evPros.length
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--sub)] hover:text-[var(--ink)] transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    X 홍보 문구
                  </button>
                  <Link
                    href={`/pro/makeup?event=${ev.id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line-strong)] hover:bg-[var(--quiet)] text-xs font-semibold text-[var(--ink)] transition-colors"
                  >
                    작업자 보기
                  </Link>
                  <Link
                    href={`/team?event=${ev.id}`}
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
