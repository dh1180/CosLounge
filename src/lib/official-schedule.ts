import { cache } from "react";
import { unstable_cache } from "next/cache";
import {
  comicUrl, illustarUrl, inspectSchedule, eventFrom, koreaDate, resolveScheduleSource, scheduleForDay,
  type ScheduleCheck,
} from "@/lib/events-data";
import type { CosEvent } from "@/lib/types";

// Only accept structured Event records from sites with no consistent schedule table.
function structuredEvents(url: string, name: string, alias: string, title: RegExp) {
  function parse(html: string): ScheduleCheck {
    const events = new Map<string, CosEvent>();
    const cancelled = new Set<string>();
    for (const block of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        const root = JSON.parse(block[1]);
        const rows = Array.isArray(root) ? root : root?.["@graph"] ?? [root];
        for (const row of rows) {
          if (row?.["@type"] !== "Event" || typeof row.name !== "string" || !title.test(row.name)
            || typeof row.startDate !== "string") continue;
          const id = "ev-" + alias + "-" + row.startDate.slice(0, 10);
          if (String(row.eventStatus).endsWith("EventCancelled")) {
            cancelled.add(id);
            continue;
          }
          if (typeof row.location?.name !== "string" || !/킨텍스|KINTEX/i.test(row.location.name)
            || typeof row.endDate !== "string" || (row.eventStatus && !String(row.eventStatus).endsWith("EventScheduled"))) continue;
          const event = eventFrom({
            id,
            title: row.name, venue: row.location.name, organizer: name, officialUrl: url,
            startDate: row.startDate.slice(0, 10), endDate: row.endDate.slice(0, 10),
          }, alias);
          if (event) events.set(id, event);
        }
      } catch {
        // Ignore malformed metadata and continue checking the remaining blocks.
      }
    }
    if (!events.size && !cancelled.size) return inspectSchedule(html, url);
    return { rows: [...events.values()], cancelled: [...cancelled] };
  }
  return { name, url, parse };
}

const sources = [
  { name: "코믹월드", url: comicUrl, parse: (html: string) => inspectSchedule(html, comicUrl) },
  { name: "일러스타 페스", url: illustarUrl, parse: (html: string) => inspectSchedule(html, illustarUrl) },
  structuredEvents("https://www.agfkorea.com", "AGF Korea", "AGF", /^(?:20\d\d )?AGF(?: Korea)?(?: 20\d\d)?$/i),
  structuredEvents("https://www.playx4.or.kr", "플레이엑스포", "플엑", /^(?:20\d\d )?(?:PlayX4|플레이엑스포)(?: 20\d\d)?$/i),
];

// The data cache serves stale records while revalidating. Retain the last
// successful set per organizer for a transient failure during revalidation.
type SourceRecord = ReturnType<typeof resolveScheduleSource>;
const recent = new Map<string, SourceRecord>();
const readSource = unstable_cache(async (index: number) => {
  const { name, url, parse } = sources[index];
  let check: ScheduleCheck | null = null;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "CosLoungeEventSyncBot/2.0", Accept: "text/html" },
      signal: AbortSignal.timeout(1400),
      cache: "no-store",
    });
    if (res.ok) check = parse(await res.text());
  } catch {
    // Network failure is distinct from a successful but unrecognized page.
  }
  const result = resolveScheduleSource({ name, url }, check, new Date().toISOString(), recent.get(url));
  recent.set(url, result);
  return result;
}, ["official-event-source-v3"], { revalidate: 300 });

export const officialSchedule = cache(async () => {
  const results = await Promise.all(sources.map(async ({ url }, index) => {
    const record = await readSource(index);
    if (!recent.has(url)) recent.set(url, record);
    return record;
  }));
  return scheduleForDay(results, koreaDate());
});
