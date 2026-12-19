import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ChevronRight, ExternalLink, MapPin } from "lucide-react";
import { JsonLd } from "@/components/JsonLd";
import { eventPage } from "@/lib/event-page";
import { officialSchedule } from "@/lib/official-schedule";
import { DEFAULT_SHARE_IMAGE, SITE_URL } from "@/lib/seo";
import { EventTeams } from "./EventTeams";

type Props = { params: Promise<{ id: string }> };

async function getEvent(params: Props["params"]) {
  const { id } = await params;
  const { events } = await officialSchedule();
  const event = events.find(item => item.id === id);
  if (!event) notFound();
  return event;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { path, title, description } = eventPage(await getEvent(params), SITE_URL);
  return {
    title, description, alternates: { canonical: path },
    openGraph: { type: "website", locale: "ko_KR", title, description, url: path, images: [DEFAULT_SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [DEFAULT_SHARE_IMAGE] },
  };
}

export default async function EventPage({ params }: Props) {
  const event = await getEvent(params);
  const { schema, date, address } = eventPage(event, SITE_URL);
  return (
    <div className="space-y-6">
      <JsonLd data={schema} />
      <nav aria-label="현재 위치" className="flex flex-wrap items-center gap-2 text-sm text-[var(--sub)]">
        <Link href="/">홈</Link><ChevronRight size={14} />
        <Link href="/events">행사 일정</Link><ChevronRight size={14} />
        <span aria-current="page">{event.shortName}</span>
      </nav>
      <article className="cm-panel space-y-5 p-5 sm:p-8">
        <div>
          <p className="mb-2 text-sm font-bold text-[var(--accent)]">{event.shortName} · {event.region}</p>
          <h1 className="page-heading">{event.title}</h1>
        </div>
        <div className="space-y-3 font-semibold">
          <p className="flex items-center gap-2"><CalendarDays size={18} />{date}</p>
          <p className="flex flex-wrap items-center gap-2"><MapPin size={18} />{event.venue}
            <span className="text-sm font-normal text-[var(--sub)]">{address}</span>
          </p>
        </div>
        <div className="space-y-2 border-t border-[var(--line)] pt-5 text-sm leading-relaxed text-[var(--sub)]">
          <h2 className="font-bold text-[var(--ink)]">예매와 코스프레 참가 안내</h2>
          {event.fromSnapshot && <p>이전 확인 일정{event.verifiedAt && " · " + event.verifiedAt.slice(0, 10)}. 방문 전 주최 측 공지를 확인해 주세요.</p>}
          <p>{event.ticketInfo} {event.cosplayGuide}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm font-bold">
          <a className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3 text-white"
            href={event.officialUrl} target="_blank" rel="noreferrer">{event.organizer} 공식 안내 <ExternalLink size={15} /></a>
          <Link className="rounded-xl bg-[var(--quiet)] px-4 py-3" href={`/team?event=${encodeURIComponent(event.id)}`}>팀코 모집 보기</Link>
          <Link className="rounded-xl bg-[var(--quiet)] px-4 py-3" href={`/events#${event.id}`}>일정 저장 · 작업자 찾기</Link>
        </div>
      </article>
      <EventTeams event={event} />
    </div>
  );
}
