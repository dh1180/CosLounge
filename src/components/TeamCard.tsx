"use client";

import { SaveButton } from "@/components/SaveButton";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronDown, Lock, Share2 } from "lucide-react";
import type { TeamPost } from "@/lib/types";
import { useCosMeet } from "@/context/CosMeetContext";
import { MannerTempPill, MembersOnlyLockCard, XVerifiedBadge } from "./UserBadges";
import dynamic from "next/dynamic";

const ShareCardModal = dynamic(() => import("./ShareCardModal").then(module => module.ShareCardModal));

const features: Record<string, [string, string]> = {
  "tp-fontaine-seoko": ["opera", "폰타인 주연진 · 코스어와 전담 사진사 모집"],
  "tp-ba-dessert": ["dessert", "방과후 디저트부 자연광 스튜디오 촬영"],
  "tp-hsr-illfe": ["night", "페나코니 팀코 · 현장 리터칭 지원"],
  "tp-buko-proseka": ["stage", "원더랜즈×쇼타임 즐코 팀원 모집"],
};

type CoverData = Pick<TeamPost, "genre" | "purpose" | "targetDate" | "eventId" | "coverImage"> & {
  id?: string;
  slots: Pick<TeamPost["slots"][number], "characterName" | "status">[];
};

export function TeamCover({ post }: { post: CoverData }) {
  const { events } = useCosMeet();
  const [failed, setFailed] = useState<string>();
  if (post.coverImage && failed !== post.coverImage) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="team-photo" loading="lazy" decoding="async" alt="" src={post.coverImage} onError={() => setFailed(post.coverImage)} />;
  }
  const feature = post.id && features[post.id];
  if (feature && !post.coverImage) return <span className={`team-cover ${feature[0]}`} aria-hidden="true" />;

  const genre = post.genre.trim() || "작품명";
  const hash = Array.from(genre.normalize().toLowerCase()).reduce((v, c) => (31 * v + c.charCodeAt(0)) >>> 0, 0);
  const venue = events.find(e => e.id === post.eventId)?.shortName ??
    { event: "행사 팀코", studio: "스튜디오", outdoor: "야외 촬영" }[post.purpose];
  const roles = post.slots.filter(s => s.status === "open" && s.characterName.trim());
  return (
    <span className="team-poster" data-tone={hash % 6} aria-hidden="true">
      <svg viewBox="0 0 300 200" fill="none">
        <g transform={`rotate(${hash % 2 ? -38 : 38} 245 102)`} stroke="currentColor">
          <circle cx="245" cy="102" r="69" fill="currentColor" fillOpacity=".12" />
          <ellipse cx="245" cy="102" rx="121" ry="31" />
          <ellipse cx="245" cy="102" rx="132" ry="42" strokeDasharray="2 5" />
          <circle cx="143" cy="119" r="4" fill="currentColor" />
        </g>
        <path fill="currentColor" d="M244 50Q248 98 284 102Q248 106 244 154Q240 106 204 102Q240 98 244 50M191 28Q192 41 204 42Q192 43 191 56Q190 43 178 42Q190 41 191 28M278 135Q280 153 295 154Q280 156 278 173Q276 156 261 154Q276 153 278 135"/>
      </svg>
      <small>{venue} {post.targetDate && " / " + post.targetDate.slice(5).replace("-", ".")}</small>
      <strong data-long={genre.length > 7}>{genre}</strong>
      <span>{roles.slice(0, 2).map(s => s.characterName.trim()).join(" · ") || "모집 완료"}
        {roles.length > 2 && ` 외 ${roles.length - 2}명`}</span>
    </span>
  );
}

export function TeamCard({ post }: { post: TeamPost }) {
  const { isLoggedIn, currentUser, events, getUserByHandle } = useCosMeet();
  const [shareOpen, setShareOpen] = useState(false);
  const author = getUserByHandle(post.authorHandle);
  const event = events.find((e) => e.id === post.eventId);
  const open = post.slots.filter((s) => s.status === "open");
  const href = `/team/${post.id}`;
  const venue = event?.shortName ?? (post.purpose === "studio" ? "스튜디오" : post.purpose === "outdoor" ? "야외 촬영" : "행사");
  if (post.visibility === "members_only" && !isLoggedIn) {
    return <MembersOnlyLockCard label={`[${post.genre}] 회원 전용 모집글입니다`} />;
  }

  return (
    <article className="casting">
      <SaveButton item={"team:" + post.id} title={post.title} compact />
      <Link href={href} className="casting-link" title={post.title}>
        <div className="casting-art">
          <TeamCover post={post} />
          <span className="casting-count">{open.length ? `공석 ${open.length}명` : "모집 마감"}</span>
        </div>
        <div className="casting-meta">
          {post.genre}
          {post.ageLimit === "adult_only" && <span>성인 한정</span>}
          {post.visibility === "members_only" && <Lock size={14} aria-label="회원 전용" />}
        </div>
        <h3>{features[post.id]?.[1] ?? post.title}</h3>
        <div className="casting-date">
          <CalendarDays size={16} />
          <time dateTime={post.targetDate}>{post.targetDate.replaceAll("-", ".")}</time>
          <span>{venue}</span>
        </div>
      </Link>
      <details>
        <summary>
          <span>{open.map((slot) => slot.characterName).join(" · ") || "모집 마감"}</span>
          <ChevronDown size={16} aria-label="모집 현황 펼치기" />
        </summary>
        <div className="casting-details">
          <b>{post.region}</b>
          <p>{post.description}</p>
          {post.slots.map((slot) => (
            <Link key={slot.id} href={href}>
              {slot.characterName}
              <strong data-open={slot.status === "open"}>
                {{open:"공석", pending:"조율 중", filled:"확정"}[slot.status]}
              </strong>
            </Link>
          ))}
          {author && (
            <Link href={`/@${author.handle}`}>
              {author.nickname}
              {author.xVerified && <XVerifiedBadge />}
              <MannerTempPill temp={author.mannerTemp} />
            </Link>
          )}
        </div>
      </details>
      <footer>
        <button type="button" onClick={() => setShareOpen(true)}><Share2 size={16} /> 모집표</button>
        <Link href={href}>{currentUser?.handle === post.authorHandle ? "모집 관리" : open.length && (!isLoggedIn || post.authorHandle) ? "지원하기" : "상세 보기"}</Link>
      </footer>
      {shareOpen && <ShareCardModal post={post} event={event} onClose={() => setShareOpen(false)} />}
    </article>
  );
}
