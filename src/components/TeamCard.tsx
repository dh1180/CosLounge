"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Calendar, Lock, MapPin, Share2 } from "lucide-react";
import { TeamPost } from "@/lib/types";
import { useCosMeet } from "@/context/CosMeetContext";
import { MembersOnlyLockCard, MannerTempPill, XVerifiedBadge } from "./UserBadges";
import { ShareCardModal } from "./ShareCardModal";

export function TeamCard({ post }: { post: TeamPost }) {
  const { isLoggedIn, events, getUserByHandle } = useCosMeet();
  const [shareOpen, setShareOpen] = useState(false);

  const author = getUserByHandle(post.authorHandle);
  const linkedEvent = events.find((e) => e.id === post.eventId);
  const openSlots = post.slots.filter((s) => s.status === "open");
  const totalSlots = post.slots.length;
  const isLocked = post.visibility === "members_only" && !isLoggedIn;

  return (
    <>
      <article className="cm-team">
        {isLocked ? (
          <MembersOnlyLockCard label={`[${post.genre}] 회원 전용 팀코 모집글입니다`} />
        ) : (
          <>
            <div className="cm-meta">
              <strong>{post.genre}</strong>
              {linkedEvent?.shortName ?? (post.purpose === "studio" ? "스튜디오 촬영" : "야외 촬영")}
              {post.ageLimit === "adult_only" && <span>성인 한정</span>}
              {post.visibility === "members_only" && <Lock size={14} aria-label="회원 공개" />}
              <b>{openSlots.length ? `공석 ${openSlots.length} / ${totalSlots}` : "모집 마감"}</b>
            </div>
            <Link className="cm-title" href={`/team/${post.id}`}>
              <h3>{post.title}</h3>
              <p className="line-clamp-1">{post.description}</p>
            </Link>
            <div className="cm-location">
              <span><Calendar size={15} />{post.targetDate}</span>
              <span><MapPin size={15} />{post.region}</span>
            </div>
            <div className="cm-slots">
              {post.slots.map((slot) => (
                <Link key={slot.id} href={`/team/${post.id}`} data-status={slot.status}>
                  {slot.characterName}
                  <small>{slot.status === "open" ? "공석" : slot.status === "pending" ? "조율 중" : "확정"}</small>
                </Link>
              ))}
            </div>
            <footer>
              {author ? (
                <Link href={`/@${author.handle}`}>
                  {author.nickname}
                  {author.xVerified && <XVerifiedBadge />}
                  <MannerTempPill temp={author.mannerTemp} />
                </Link>
              ) : <span>@{post.authorHandle}</span>}
              <div>
                <button onClick={() => setShareOpen(true)}><Share2 size={15} /> 모집표</button>
                <Link href={`/team/${post.id}`}>{openSlots.length ? "지원하기" : "상세 보기"}</Link>
              </div>
            </footer>
          </>
        )}
      </article>

      {shareOpen && (
        <ShareCardModal
          post={post}
          event={linkedEvent}
          onClose={() => setShareOpen(false)}
        />
      )}
    </>
  );
}
