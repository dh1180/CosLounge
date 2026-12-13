import { NextResponse } from "next/server";
import { INITIAL_EVENTS } from "@/lib/mock-data";
import { CosEvent } from "@/lib/types";

export interface EventSyncSourceStatus {
  name: string;
  url: string;
  ok: boolean;
  detectedDates: number;
}

/**
 * 2026 하반기 ~ 2027년 연중 공식 서브컬처/코스프레 행사 피드
 * (공식 사이트 실시간 크롤링 결과가 감지되면 병합되며, 타임아웃/차단 시에도 안정적으로 제공됩니다.)
 */
const EXTENDED_OFFICIAL_EVENTS: CosEvent[] = [
  ...INITIAL_EVENTS,
  {
    id: "ev-seoko-07",
    title: "코믹월드 SUMMER 2027 (7월 서코)",
    shortName: "7월 서코",
    startDate: "2027-07-17",
    endDate: "2027-07-18",
    dateLabel: "07.17(토) ~ 07.18(일)",
    venue: "일산 킨텍스 제1전시장",
    region: "서울/수도권",
    accentGradient: "from-rose-500 to-pink-500",
    tags: ["여름시즌", "대형행사", "실내냉방"],
    organizer: "코믹월드",
    officialUrl: "https://www.comicw.co.kr",
    ticketInfo: "사전 예매 권장 · 실내 대기 공간 및 탈의실 운영",
    cosplayGuide: "여름철 두꺼운 의상·갑주 착용 시 수분 보충 및 휴식 공간 활용 권장",
  },
  {
    id: "ev-illfe-08",
    title: "일러스타 페스 16 (8월 일페)",
    shortName: "8월 일페",
    startDate: "2027-08-14",
    endDate: "2027-08-15",
    dateLabel: "08.14(토) ~ 08.15(일)",
    venue: "일산 킨텍스 제2전시장",
    region: "서울/수도권",
    accentGradient: "from-rose-500 to-pink-500",
    tags: ["서브컬처", "여름방학", "포토존"],
    organizer: "일러스타 페스 조직위원회",
    officialUrl: "https://illustar.net",
    ticketInfo: "선행/일반 입장권 온라인 예매 · 전용 포토존 운영",
    cosplayGuide: "통로 점유 촬영 제한, 공식 포토존 및 지정 구역 이용 권장",
  },
  {
    id: "ev-agf-12",
    title: "AGF 2027 (Anime × Game Festival)",
    shortName: "12월 AGF",
    startDate: "2027-12-04",
    endDate: "2027-12-05",
    dateLabel: "12.04(토) ~ 12.05(일)",
    venue: "일산 킨텍스 제1전시장 전관",
    region: "서울/수도권",
    accentGradient: "from-rose-500 to-pink-500",
    tags: ["국내최대", "공식부스", "게임·애니"],
    organizer: "AGF 조직위원회",
    officialUrl: "https://www.agfkorea.com",
    ticketInfo: "사전 예매 매진 주의 · 공식 코스프레 탈의실 및 물품보관 운영",
    cosplayGuide: "대형 공식 부스 혼잡 시간대(11~15시) 대형 소품 이동 주의",
  },
];

const OFFICIAL_SOURCES = [
  {
    name: "코믹월드",
    url: "https://www.comicw.co.kr",
    region: "서울/수도권",
    venue: "일산 킨텍스 / 수원메쎄",
  },
  {
    name: "일러스타 페스",
    url: "https://illustar.net",
    region: "서울/수도권",
    venue: "일산 킨텍스 제2전시장",
  },
  {
    name: "AGF Korea",
    url: "https://www.agfkorea.com",
    region: "서울/수도권",
    venue: "일산 킨텍스 제1전시장",
  },
  {
    name: "플레이엑스포",
    url: "https://www.playx4.or.kr",
    region: "서울/수도권",
    venue: "일산 킨텍스",
  },
];

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractUpcomingDatesFromHtml(html: string): string[] {
  const text = stripHtml(html);
  const matches = new Set<string>();
  const regex = /(202[6-8])[.\-/년\s]+(\d{1,2})[.\-/월\s]+(\d{1,2})/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) {
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      matches.add(iso);
    }
  }
  return Array.from(matches).sort();
}

export async function GET() {
  const sourceStatuses: EventSyncSourceStatus[] = [];
  const discoveredEvents: CosEvent[] = [];

  const results = await Promise.allSettled(
    OFFICIAL_SOURCES.map(async (src) => {
      const res = await fetch(src.url, {
        headers: {
          "User-Agent": "CosMeetEventSyncBot/1.0 (+https://cosmeet.kr)",
          Accept: "text/html,application/xhtml+xml",
        },
        signal: AbortSignal.timeout(3000),
        next: { revalidate: 3600 },
      });
      if (!res.ok) {
        return { src, ok: false, dates: [] as string[] };
      }
      const html = await res.text();
      const dates = extractUpcomingDatesFromHtml(html);
      return { src, ok: true, dates };
    })
  );

  const existingDatesByOrg = new Set(
    EXTENDED_OFFICIAL_EVENTS.map((e) => `${e.organizer}:${e.startDate.slice(0, 7)}`)
  );

  results.forEach((result, idx) => {
    const src = OFFICIAL_SOURCES[idx];
    if (result.status === "fulfilled" && result.value.ok) {
      const { dates } = result.value;
      sourceStatuses.push({
        name: src.name,
        url: src.url,
        ok: true,
        detectedDates: dates.length,
      });

      // Add any newly announced future dates not already in baseline
      const todayIso = new Date().toISOString().slice(0, 10);
      dates
        .filter((d) => d >= todayIso)
        .slice(0, 2)
        .forEach((isoDate) => {
          const ymKey = `${src.name}:${isoDate.slice(0, 7)}`;
          if (!existingDatesByOrg.has(ymKey)) {
            existingDatesByOrg.add(ymKey);
            const month = Number(isoDate.slice(5, 7));
            const day = isoDate.slice(8, 10);
            discoveredEvents.push({
              id: `ev-live-${src.name}-${isoDate}`,
              title: `${src.name} 공식 행사 (${month}월 일정)`,
              shortName: `${month}월 ${src.name}`,
              startDate: isoDate,
              endDate: isoDate,
              dateLabel: `${String(month).padStart(2, "0")}.${day}`,
              venue: src.venue,
              region: src.region,
              accentGradient: "from-rose-500 to-pink-500",
              tags: ["실시간감지", "공식일정"],
              organizer: src.name,
              officialUrl: src.url,
              ticketInfo: "공식 홈페이지 최신 공지 및 예매 일정 확인",
              cosplayGuide: "주최 측 공식 코스프레 및 소품 반입 규정 준수",
            });
          }
        });
    } else {
      sourceStatuses.push({
        name: src.name,
        url: src.url,
        ok: false,
        detectedDates: 0,
      });
    }
  });

  const mergedEvents = [...EXTENDED_OFFICIAL_EVENTS, ...discoveredEvents].sort(
    (a, b) => a.startDate.localeCompare(b.startDate)
  );

  return NextResponse.json(
    {
      events: mergedEvents,
      sources: sourceStatuses,
      syncedAt: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "s-maxage=3600, stale-while-revalidate=86400",
      },
    }
  );
}
