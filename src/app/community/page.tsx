import Link from "next/link";
import { connection } from "next/server";
import { PublicIntro } from "@/components/PublicIntro";
import { communityPreview } from "@/lib/community-tags";
import { listPublicCommunityForSeo } from "@/lib/supabase/server-queries";
import CommunityFeedClient from "./CommunityFeedClient";

const BOARD_LABELS = {
  gallery: "코스 사진",
  tips: "질문 · 팁",
  review: "행사 후기",
  free: "자유",
} as const;

export default async function CommunityPage() {
  await connection();
  const posts = await listPublicCommunityForSeo(12);

  return (
    <PublicIntro
      preview={
        <div className="space-y-6">
          <section className="cm-panel space-y-2 p-6">
            <h1 className="text-2xl font-bold text-[var(--ink)] tracking-tight">
              커뮤니티
            </h1>
            <p className="text-sm text-[var(--sub)] leading-relaxed">
              스튜디오·행사 코스프레 사진 공유, 가발 세팅·메이크업·소품 제작 질문과 팁, 코믹월드·일러스타 페스 행사 후기까지 자유롭게 나누는 코스라운지 커뮤니티입니다.
            </p>
            <div className="flex flex-wrap gap-2 pt-2 text-xs font-semibold">
              <Link href="/events" className="rounded-lg bg-[var(--quiet)] px-3 py-1.5">
                공식 행사 일정
              </Link>
              <Link href="/team" className="rounded-lg bg-[var(--quiet)] px-3 py-1.5">
                팀코 모집 보드
              </Link>
              <Link href="/promo" className="rounded-lg bg-[var(--quiet)] px-3 py-1.5">
                코스친소 · 계정 홍보
              </Link>
            </div>
          </section>
          {posts.length > 0 && (
            <section className="space-y-3">
              {posts.map((post) => {
                const boardLabel = BOARD_LABELS[post.board] ?? "커뮤니티";
                const display = communityPreview(post, boardLabel);
                return (
                  <article key={post.id} className="cm-panel space-y-2 p-5 [overflow-wrap:anywhere]">
                    {display.heading !== boardLabel && (
                      <p className="text-xs font-semibold text-[var(--accent)]">
                        {boardLabel}
                      </p>
                    )}
                    <h2 className="text-base font-bold text-[var(--ink)]">
                      <Link href={`/community/post/${post.id}`}>
                        {display.heading}
                      </Link>
                    </h2>
                    {display.body && (
                      <p className="text-sm text-[var(--sub)] line-clamp-3">
                        {display.body}
                      </p>
                    )}
                    {display.tags.length > 0 && (
                      <p className="text-xs text-[var(--accent)]">
                        {display.tags.map((tag) => `#${tag}`).join(" ")}
                      </p>
                    )}
                  </article>
                );
              })}
            </section>
          )}
        </div>
      }
    >
      <CommunityFeedClient />
    </PublicIntro>
  );
}
