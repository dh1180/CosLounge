"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Copy,
  ExternalLink,
  Info,
  MapPin,
  ShieldCheck,
  Sparkles,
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
  if (diffDays < 0) {
    return { label: "종료", isUrgent: false };
  }
  if (diffDays === 0) {
    return { label: "D-DAY", isUrgent: true };
  }
  return { label: `D-${diffDays}`, isUrgent: diffDays <= 21 };
}

export default function EventsHubPage() {
  const { events, teamPosts, proProfiles, showToast } = useCosMeet();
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
      showToast(`${shortName} X(트위터) 홍보 문구가 클립보드에 복사되었습니다!`);
    } catch {
      showToast(`${shortName} 링크: ${shareUrl}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-gray-200 dark:border-gray-800">
        <div>
          <h1 className="text-2xl font-bold text-gray-950 dark:text-white">
            공식 행사 일정 캘린더
          </h1>
          <p className="text-[15px] text-gray-600 dark:text-gray-400 mt-1.5">
            서코·일페·부코·디쿠·플엑 등 국내 주요 코스프레 공식 일정과 탈의실·소품 규정을 한눈에 확인하고, 행사별 팀코와 예약 가능한 작업자를 바로 연결하세요.
          </p>
        </div>

        <Link
          href="/partner"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-indigo-600 text-white text-sm font-semibold shrink-0"
        >
          <Sparkles className="w-4 h-4" />
          작업자 초기 무료 입점 안내
        </Link>
      </div>

      {/* Region Filter Strip */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setRegionFilter("all")}
          className={`px-4 py-2 rounded-xl text-sm font-semibold border shrink-0 cursor-pointer transition-colors ${
            regionFilter === "all"
              ? "bg-gray-900 text-white border-gray-900 dark:bg-indigo-600 dark:border-indigo-600"
              : "bg-white dark:bg-[#181b23] border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50"
          }`}
        >
          전체 지역 ({events.length})
        </button>
        {regions.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRegionFilter(r)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border shrink-0 cursor-pointer transition-colors ${
              regionFilter === r
                ? "bg-indigo-600 text-white border-indigo-600"
                : "bg-white dark:bg-[#181b23] border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50"
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      {/* Event Cards List */}
      <div className="space-y-4">
        {filteredEvents.map((ev) => {
          const dday = computeDDayLabel(ev.startDate, ev.endDate);
          const evTeams = teamPosts.filter((t) => t.eventId === ev.id);
          const openTeamSlots = evTeams.reduce(
            (sum, post) =>
              sum + post.slots.filter((s) => s.status === "open").length,
            0
          );
          const evPros = proProfiles.filter((p) =>
            p.availableEventIds.includes(ev.id)
          );

          return (
            <article
              key={ev.id}
              className="rounded-2xl bg-white dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-6 sm:p-7 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${
                        dday.isUrgent
                          ? "bg-indigo-600 text-white"
                          : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300"
                      }`}
                    >
                      {dday.label}
                    </span>
                    <span className="text-[13px] font-semibold text-indigo-700 dark:text-indigo-400">
                      {ev.organizer}
                    </span>
                    <span className="text-gray-300 dark:text-gray-700">·</span>
                    <span className="text-[13px] font-medium text-gray-600 dark:text-gray-400">
                      {ev.region}
                    </span>
                    {ev.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-xs font-medium text-gray-600 dark:text-gray-300"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>

                  <h2 className="text-xl font-bold text-gray-950 dark:text-white">
                    {ev.title}
                  </h2>

                  <div className="flex items-center gap-5 flex-wrap text-sm text-gray-700 dark:text-gray-300">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      {ev.dateLabel} ({ev.startDate})
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-gray-400" />
                      {ev.venue}
                    </span>
                  </div>
                </div>

                <a
                  href={ev.officialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-sm font-semibold shrink-0 self-start"
                >
                  공식 홈페이지
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Ticket & Cosplay Rules Guide Box */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-gray-50 dark:bg-[#111318] border border-gray-100 dark:border-gray-800 p-4 flex items-start gap-2.5">
                  <Ticket className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold block text-gray-900 dark:text-white">
                      예매 · 탈의실 안내
                    </span>
                    <p className="text-gray-600 dark:text-gray-400 mt-0.5">
                      {ev.ticketInfo}
                    </p>
                  </div>
                </div>
                <div className="rounded-xl bg-gray-50 dark:bg-[#111318] border border-gray-100 dark:border-gray-800 p-4 flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold block text-gray-900 dark:text-white">
                      코스어 소품 · 촬영 체크포인트
                    </span>
                    <p className="text-gray-600 dark:text-gray-400 mt-0.5">
                      {ev.cosplayGuide}
                    </p>
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-4 text-sm font-semibold">
                  <span className="text-indigo-700 dark:text-indigo-400">
                    모집 팀코 {evTeams.length}팀 (남은 공석 {openTeamSlots}자리)
                  </span>
                  <span className="text-gray-300 dark:text-gray-700">|</span>
                  <span className="text-gray-700 dark:text-gray-300">
                    예약 가능 작업자 {evPros.length}명
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-[13px] font-semibold cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    X 홍보 문구 복사
                  </button>
                  <Link
                    href={`/pro/makeup?event=${ev.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-[13px] font-semibold"
                  >
                    예약 가능 작업자
                  </Link>
                  <Link
                    href={`/team?event=${ev.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-indigo-600 text-white text-[13px] font-semibold"
                  >
                    <Users className="w-3.5 h-3.5" />
                    팀코 보드 보기
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Note about Official Information */}
      <div className="rounded-2xl bg-gray-50 dark:bg-[#181b23] border border-gray-200 dark:border-gray-800 p-4 flex items-start gap-3 text-sm text-gray-600 dark:text-gray-400">
        <Info className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
        <p>
          행사 일정 및 규정은 각 주최 측 공식 공지를 기준으로 정리되며, 세부 예매 시간과 소품 규정은 방문 전 공식 홈페이지에서 최종 확인해 주세요.
        </p>
      </div>
    </div>
  );
}
