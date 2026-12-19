import { ArrowUpRight } from "lucide-react";
import { getContactEmail } from "@/lib/env";
import type { findTeamLinks } from "@/lib/x-teams";

export function XTeamLinks({ external, list }: {
  external: ReturnType<typeof findTeamLinks>;
  list: boolean;
}) {
  if (!external.length) return null;
  return (
    <section aria-labelledby="x-team-heading" className="mt-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="x-team-heading" className="text-lg font-bold">
          X 팀코 모집 <span className="text-[var(--accent)]">{external.length}건</span>
        </h2>
        <a target="_blank" rel="noopener noreferrer nofollow"
          href={"https://x.com/search?f=live&q=" + encodeURIComponent("(#팀코모집 OR #팀코_모집) -filter:retweets")}
          className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent)]">
          X 최신 글 <ArrowUpRight size={15} aria-hidden />
        </a>
      </div>
      <p className="text-sm leading-relaxed text-[var(--sub)]">
        외부 모집글이에요. 빈자리와 참여 조건은 X 원문과 답글에서 확인해 주세요.
      </p>
      <ul className={list ? "space-y-2" : "grid gap-3 md:grid-cols-2 xl:grid-cols-3"}>
        {external.map((team) => (
          <li key={team.statusId}>
            <a href={team.url} target="_blank" rel="noopener noreferrer nofollow"
              className="group flex h-full flex-col gap-2 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--accent)] hover:bg-[var(--wash)]">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--sub)]">
                <span className="rounded-md bg-[var(--wash)] px-2 py-1 text-[var(--accent)]">{team.event}</span>
                {team.when}
                <ArrowUpRight size={17} className="ml-auto group-hover:text-[var(--accent)]" aria-hidden />
              </div>
              <h3 className="text-base font-bold leading-snug">{team.title} · {team.role}</h3>
              <p className="text-[13px] leading-relaxed text-[var(--sub)]">{team.note}</p>
              <span className="mt-auto pt-1 text-xs font-medium text-[var(--sub)]">@{team.handle} · X 원문 보기</span>
            </a>
          </li>
        ))}
      </ul>
      <a href={`mailto:${getContactEmail()}?subject=${encodeURIComponent("X 팀코 모집글 마감·수정·삭제 요청")}`}
        className="inline-block text-xs text-[var(--sub)] underline underline-offset-2">
        마감 알림·링크 수정 및 삭제 요청
      </a>
    </section>
  );
}
