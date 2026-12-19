"use client";

import { useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { getContactEmail } from "@/lib/env";
import type { ProCategory } from "@/lib/types";
import { directoryFor, filterListings, specialties } from "@/lib/work-directory";
import { xAccounts, xSearchTerms } from "@/lib/x-directory";

export function WorkDirectory({ category }: { category: ProCategory }) {
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [source, setSource] = useState("");
  const listings = directoryFor(category, xAccounts);
  const sources = Array.from(new Set(listings.map((item) => item.source))).sort();
  const results = filterListings(listings, query, specialty, source);
  const latest = "https://x.com/search?f=live&q=" + encodeURIComponent(xSearchTerms[category]);

  return (
    <section id="x-directory" aria-labelledby="x-directory-title" className="cm-panel scroll-mt-24 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="x-directory-title" className="flex items-center gap-2 text-lg font-bold">
          외부 작업자
          <span aria-live="polite" className="rounded-md bg-[var(--wash)] px-2 py-0.5 text-sm text-[var(--accent)]">
            {results.length}건
          </span>
        </h2>
        <a href={latest} rel="noopener noreferrer nofollow" target="_blank"
          className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent)] hover:underline">
          X에서 최신 글 보기 <ArrowUpRight size={15} aria-hidden />
        </a>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-[var(--sub)]">
        공개된 의뢰 글과 포트폴리오를 모았어요. 가격과 예약 가능 여부는 원문에서 확인해 주세요.
      </p>
      <div className="my-4 flex flex-wrap items-center gap-3">
        <label className="flex min-w-0 flex-[1_1_260px] items-center gap-2 rounded-xl border border-[var(--line)] px-3 focus-within:border-[var(--accent)]">
          <Search size={17} className="shrink-0 text-[var(--sub)]" aria-hidden />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
            aria-label="외부 작업자 검색" placeholder="이름, @아이디, 작업 종류 검색"
            className="h-11 w-full min-w-0 bg-transparent text-base outline-none sm:text-sm" />
        </label>
        <select aria-label="플랫폼" value={source} onChange={(e) => setSource(e.target.value)}
          className="h-11 min-w-0 max-w-full flex-[1_0_8rem] rounded-xl border border-[var(--line)] bg-[var(--surface)] px-2 text-sm font-semibold sm:flex-none">
          <option value="">모든 플랫폼</option>
          {sources.map((platform) => (
            <option key={platform} value={platform}>{platform}</option>
          ))}
        </select>
        {specialties[category] && (
          <div role="group" aria-label="작업 종류" className="flex gap-1">
            {["", ...specialties[category]].map((item) => (
              <button key={item} type="button" aria-pressed={item === specialty}
                onClick={() => setSpecialty(item)}
                className="rounded-lg px-2.5 sm:px-4 py-2.5 text-sm font-semibold text-[var(--sub)] hover:bg-[var(--quiet)] aria-pressed:bg-[var(--wash)] aria-pressed:text-[var(--accent)]">
                {item || "전체"}
              </button>
            ))}
          </div>
        )}
      </div>
      <WorkLinks results={results} />
      {results.length === 0 && (
        <div className="py-6 text-center text-sm text-[var(--sub)]">
          조건에 맞는 작업자가 없어요.
          <button type="button" onClick={() => { setQuery(""); setSpecialty(""); setSource(""); }}
            className="ml-2 font-semibold text-[var(--accent)] underline">검색 초기화</button>
        </div>
      )}
      <div className="mt-4 flex flex-wrap justify-between gap-2 text-xs text-[var(--sub)]">
        <span>외부 링크 모음 · 2026. 12. 19. 정리</span>
        <a className="underline underline-offset-2" href={`mailto:${getContactEmail()}?subject=${encodeURIComponent("외부 작업자 링크 추가·수정·삭제 요청")}`}>
          링크 추가·수정·삭제 요청
        </a>
      </div>
    </section>
  );
}

export function WorkLinks({ results }: { results: ReturnType<typeof directoryFor> }) {
  return (
    <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
      {results.map(({ handle, name, service, url, notice, source: platform }) => (
        <li key={url} className="min-w-0">
          <a href={url} rel="noopener noreferrer nofollow" target="_blank"
            className="group flex h-full items-center justify-between gap-2 rounded-xl border border-[var(--line)] px-4 py-3 transition-colors hover:border-[var(--accent)] hover:bg-[var(--wash)]">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <strong className="text-[15px]">{name}</strong>
                {notice && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-bold text-amber-900">{notice}</span>}
                {handle && <span className="text-xs text-[var(--sub)]">@{handle}</span>}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="rounded bg-[var(--quiet)] px-1.5 py-0.5 text-xs font-medium text-[var(--sub)]">{platform}</span>
                <span className="text-[13px] text-[var(--sub)]">{service}</span>
              </div>
            </div>
            <ArrowUpRight aria-hidden size={18} className="shrink-0 text-[var(--sub)] group-hover:text-[var(--accent)]" />
            <span className="sr-only">원문 열기 (새 창)</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
