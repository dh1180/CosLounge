import { cache } from "react";
import { unstable_cache } from "next/cache";
import {
  comicUrl, illustarUrl, parseComicWorld, parseIllustar, upcoming, eventFrom,
} from "@/lib/events-data";
import type { CosEvent } from "@/lib/types";

// Only accept structured Event records from sites with no consistent schedule table.
function structuredEvents(url: string, name: string, alias: string, title: RegExp) {
  function parse(html: string) {
    const events: CosEvent[] = [];
    for (const block of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        const root = JSON.parse(block[1]);
        const rows = Array.isArray(root) ? root : root?.["@graph"] ?? [root];
        for (const row of rows) {
          if (row?.["@type"] !== "Event" || typeof row.name !== "string" || !title.test(row.name)
            || typeof row.location?.name !== "string" || !/킨텍스|KINTEX/i.test(row.location.name)
            || typeof row.startDate !== "string" || typeof row.endDate !== "string"
            || (row.eventStatus && !String(row.eventStatus).endsWith("EventScheduled"))) continue;
          const event = eventFrom({
            id: "ev-" + alias + "-" + row.startDate.slice(0, 10),
            title: row.name, venue: row.location.name, organizer: name, officialUrl: url,
            startDate: row.startDate.slice(0, 10), endDate: row.endDate.slice(0, 10),
          }, alias);
          if (event) events.push(event);
        }
      } catch {
        // Ignore malformed metadata and continue checking the remaining blocks.
      }
    }
    return events;
  }
  return { name, url, parse };
}

const sources = [
  { name: "코믹월드", url: comicUrl, parse: parseComicWorld },
  { name: "일러스타 페스", url: illustarUrl, parse: parseIllustar },
  structuredEvents("https://www.agfkorea.com", "AGF Korea", "AGF", /^(?:20\d\d )?AGF(?: Korea)?(?: 20\d\d)?$/i),
  structuredEvents("https://www.playx4.or.kr", "플레이엑스포", "플엑", /^(?:20\d\d )?(?:PlayX4|플레이엑스포)(?: 20\d\d)?$/i),
];

// Cache only the public source records. Expiration must still run at Korean midnight.
const sourceRecords = unstable_cache(async () => {
  const results = await Promise.all(sources.map(async ({ name, url, parse }) => {
    let rows: CosEvent[] = [];
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "CosLoungeEventSyncBot/2.0", Accept: "text/html" },
        signal: AbortSignal.timeout(5000),
        next: { revalidate: 3600 },
      });
      if (res.ok) rows = parse(await res.text());
    } catch {
      // Keep the verified schedule available if an organizer is unreachable.
    }
    return { rows, status: { name, url, ok: rows.length > 0, detectedDates: rows.length } };
  }));
  return { results, fetchedAt: new Date().toISOString() };
}, ["official-event-sources-v1"], { revalidate: 300 });

export const officialSchedule = cache(async () => {
  const { results, fetchedAt } = await sourceRecords();
  const rows = results.flatMap(result => result.rows);
  const events = upcoming(rows);
  const live = new Set(rows.map(event => event.id));
  return {
    events: events.map(event => ({ ...event, fromSnapshot: !live.has(event.id) })),
    sources: results.map(result => result.status),
    includesSnapshot: events.some(event => !live.has(event.id)),
    syncedAt: events.some(event => live.has(event.id)) ? fetchedAt : null,
  };
});
