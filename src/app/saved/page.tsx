"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, CalendarPlus, ChevronRight } from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { SaveButton } from "@/components/SaveButton";
import { downloadEvent } from "@/lib/calendar";
import type { CosEvent } from "@/lib/types";

const tabs = { all: "전체", team: "팀코", pro: "작업자", event: "행사", post: "커뮤니티" };
type Kind = keyof typeof tabs;
type Entry = {
  title: string;
  info: string;
  href: string;
  event?: CosEvent;
};

export default function SavedPage() {
  const { saved, teamPosts, proProfiles, communityPosts, events, getUserByHandle,
    isLoggedIn, setLoginModalOpen } = useCosMeet();
  const [tab, setTab] = useState<Kind>("all");
  const entries = new Map<string, Entry>();
  for (const team of teamPosts) {
    if (!isLoggedIn && team.visibility === "members_only") continue;
    const count = team.slots.filter(s => s.status === "open").length;
    entries.set("team:" + team.id, {
      title: team.title,
      info: [team.targetDate, team.region, count ? "공석 " + count + "명" : "모집 마감"].join(" · "),
      href: "/team/" + team.id,
    });
  }
  for (const pro of proProfiles) {
    if (!isLoggedIn && pro.visibility === "members_only") continue;
    entries.set("pro:" + pro.id, {
      title: pro.title,
      info: [getUserByHandle(pro.userHandle)?.nickname ?? pro.userHandle, pro.basePriceLabel, pro.availableDatesLabel].join(" · "),
      href: "/pro/" + pro.category + "#" + pro.id,
    });
  }
  for (const event of events) {
    entries.set("event:" + event.id, {
      title: event.title, info: event.dateLabel + " · " + event.venue,
      href: "/events#" + event.id, event,
    });
  }
  for (const post of communityPosts) {
    if (!isLoggedIn && post.visibility === "members_only") continue;
    entries.set("post:" + post.id, {
      title: post.title, info: "@" + post.authorHandle + " · 댓글 " + post.comments.length,
      href: "/community#" + post.id,
    });
  }
  const items = saved.filter(key => tab === "all" || key.startsWith(tab + ":"));
  return (
    <section className="shelf">
      <h1 className="page-heading">보관함</h1>
      <p>이 브라우저에 저장한 항목을 최근 저장한 순서로 보여드려요.</p>
      <div className="shelf-tabs" aria-label="보관함 분류">
        {(Object.keys(tabs) as Kind[]).map(key => (
          <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>
            {tabs[key]} {key === "all" ? saved.length : saved.filter(s => s.startsWith(key + ":")).length}
          </button>
        ))}
      </div>
      {items.length === 0 && (
        <div className="empty-results">
          <Bookmark className="mx-auto mb-3" />
          <p>관심 있는 항목에서 북마크를 눌러 보세요.</p>
          <Link href={tab === "event" ? "/events" : tab === "post" ? "/community" : tab === "pro" ? "/pro/makeup" : "/"}>
            둘러보기 <ChevronRight size={16} />
          </Link>
        </div>
      )}
      {items.map(key => {
        const entry = entries.get(key);
        return (
          <article key={key}>
            <div>
              <small>{tabs[key.split(":")[0] as Kind]}</small>
              {entry ? (
                <Link href={entry.href}><h2>{entry.title}</h2><p>{entry.info}</p></Link>
              ) : !isLoggedIn ? (
                <button onClick={() => setLoginModalOpen(true)}>로그인 후 확인하기</button>
              ) : <p>아직 불러오지 못했거나 더 이상 볼 수 없는 항목입니다.</p>}
            </div>
            {entry?.event && (
              <button type="button" className="save-button" onClick={() => entry.event && downloadEvent(entry.event)}>
                <CalendarPlus size={17} /> 일정 받기
              </button>
            )}
            <SaveButton item={key} title={entry?.title ?? "항목"} compact />
          </article>
        );
      })}
    </section>
  );
}
