import Link from "next/link";
import { connection } from "next/server";
import { PublicIntro } from "@/components/PublicIntro";
import { listPublicPromoForSeo } from "@/lib/supabase/server-queries";
import { ActivityRole, ROLE_LABEL_MAP } from "@/lib/types";
import PromoBoardClient from "./PromoBoardClient";

export default async function AccountPromoPage() {
  await connection();
  const profiles = await listPublicPromoForSeo(12);

  return (
    <PublicIntro
      preview={
        <div className="space-y-6">
          <section className="cm-panel space-y-2 p-6">
            <h1 className="text-2xl font-bold text-[var(--ink)] tracking-tight">
              코스친소
            </h1>
            <p className="text-sm text-[var(--sub)] leading-relaxed">
              주력 장르, 활동 지역, 즐코·퀄코 성향과 대표 코스프레 사진으로 코스어·사진사·메쿠사·작업자 계정을 소개하고 팀코·촬영 동료를 찾는 코스친소 보드입니다.
            </p>
            <div className="flex flex-wrap gap-2 pt-2 text-xs font-semibold">
              <Link href="/team" className="rounded-lg bg-[var(--quiet)] px-3 py-1.5">
                팀코 모집 보기
              </Link>
              <Link href="/events" className="rounded-lg bg-[var(--quiet)] px-3 py-1.5">
                공식 행사 일정
              </Link>
              <Link href="/pro/makeup" className="rounded-lg bg-[var(--quiet)] px-3 py-1.5">
                작업자 찾기
              </Link>
            </div>
          </section>
          {profiles.length > 0 && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {profiles.map((profile) => {
                const roleLabels = profile.roles
                  .map((r) => ROLE_LABEL_MAP[r as ActivityRole] ?? r)
                  .join(" · ");
                return (
                  <article key={profile.id} className="cm-panel space-y-2 p-5">
                    <h2 className="text-base font-bold text-[var(--ink)]">
                      <Link href={`/@${profile.handle}`}>
                        {profile.nickname} (@{profile.handle})
                      </Link>
                    </h2>
                    <p className="text-xs text-[var(--sub)]">
                      {profile.region}
                      {roleLabels ? ` · ${roleLabels}` : ""}
                    </p>
                    {profile.bio && (
                      <p className="text-sm text-[var(--ink)] line-clamp-3">
                        {profile.bio}
                      </p>
                    )}
                    {profile.mainGenres.length > 0 && (
                      <p className="text-xs text-[var(--accent)]">
                        {profile.mainGenres.slice(0, 6).join(" · ")}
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
      <PromoBoardClient />
    </PublicIntro>
  );
}
