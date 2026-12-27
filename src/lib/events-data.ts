import type { CosEvent, TeamPost } from "./types";

export const comicUrl = "https://comicw.net/booth";
export const illustarUrl = "https://illustar.net/notice/Wb5O42ne";

export type EventSourceStatus = {
  name: string;
  url: string;
  ok: boolean;
  state: "updated" | "empty" | "unreachable" | "unrecognized" | "review" | "cancelled";
  detectedDates: number;
  snapshotCount: number;
  lastSuccessAt: string | null;
  checkedAt: string;
  cancelled: string[];
  changed: string[];
  pending: string[];
};

export function koreaDate(now = new Date()) {
  return new Date(now.getTime() + 9 * 3600000).toISOString().slice(0, 10);
}

export function untilKoreaMidnight(now: Date) {
  const start = Date.parse(koreaDate(now) + "T00:00:00+09:00");
  return start + 86400000 - now.getTime();
}

// Member posts use the selected shooting day, even for a multi-day event.
// Keep both groups in storage so changing the date is reversible.
export function splitTeamPosts(posts: TeamPost[], today: string) {
  const active: TeamPost[] = [];
  const ended: TeamPost[] = [];
  for (const post of posts) {
    (post.targetDate < today ? ended : active).push(post);
  }
  return { active, ended };
}

function label(date: string) {
  return date.slice(5).replace("-", ".") + "(" + "일월화수목금토"[new Date(date).getUTCDay()] + ")";
}

function validDate(date: string) {
  const time = Date.parse(date);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date;
}

export function isListingDate(date: string, event?: Pick<CosEvent, "startDate" | "endDate">, today = koreaDate()) {
  return validDate(date) && date >= today && (!event || (date >= event.startDate && date <= event.endDate));
}

type Listing = Pick<CosEvent, "id" | "title" | "venue" | "organizer" | "officialUrl" | "startDate" | "endDate">;

export function eventFrom(row: Listing, alias: string): CosEvent | null {
  const { startDate, endDate, venue } = row;
  if (!validDate(startDate) || !validDate(endDate) || endDate < startDate) return null;
  const year = endDate.slice(0, 4) === startDate.slice(0, 4) ? "" : endDate.slice(0, 4) + ".";
  return {
    ...row,
    dateLabel: label(startDate) + (endDate === startDate ? "" : " ~ " + year + label(endDate)),
    region: /부산|벡스코/.test(venue) ? "부산/경남" : /대전|청주|오스코/.test(venue) ? "충청/대전" : "서울/수도권",
    shortName: Number(startDate.slice(5, 7)) + "월 " + alias,
    accentGradient: "from-indigo-600 to-blue-500",
    tags: [row.organizer, "공식일정"],
    ticketInfo: "예매 일정과 입장 방법은 주최 측 공지를 확인하세요.",
    cosplayGuide: "촬영 구역과 소품 반입 기준은 행사별 공지를 확인하세요.",
  };
}

function visibleText(html: string) {
  return html.replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>|&nbsp;|&#160;/gi, " ")
    .replace(/&#126;|&#x7e;|～/gi, "~").replace(/\s+/g, " ").trim();
}

const comicVenues = new Map([
  ["일산", { venue: /^일산\s*킨텍스$/, alias: "서코" }],
  ["수원", { venue: /^수원\s*메쎄(?: 전관)?$/, alias: "수원코믹" }],
  ["부산", { venue: /^부산\s*벡스코$/, alias: "부코" }],
  ["청주", { venue: /^청주\s*오스코$/, alias: "청주코믹" }],
]);

export function inspectComicWorld(html: string) {
  const events = new Map<string, CosEvent>();
  const cancelled = new Set<string>();
  const pending = new Set<string>();
  const text = visibleText(html);
  const headers = [...text.matchAll(/(?<!\d)(\d{2,4})\s*회\s*코믹월드\s*([가-힣]{2,6})/g)];
  const listing = /^\s*(\([^()]{1,32}\))?\s*([가-힣 ]{2,28}?)\s*(20\d\d)\s*\.\s*(\d{1,2})\s*\.\s*(\d{1,2})\s*~\s*(?:(20\d\d)\s*\.\s*)?(\d{1,2})\s*\.\s*(\d{1,2})(?!\d)/;
  for (let i = 0; i < headers.length; i++) {
    const header = headers[i];
    const [, edition, city] = header;
    const id = "ev-cw-" + edition;
    const info = comicVenues.get(city);
    const rest = text.slice(header.index + header[0].length, headers[i + 1]?.index).trim();
    const m = rest.match(listing);
    const prefix = text.slice(Math.max(0, header.index - 12), header.index);
    if (/\[취소\]\s*제?\s*$/.test(prefix) || /^(?:\([^)]{1,32}\)\s*)?(?:행사\s*|개최\s*)?[[（(]?취소/.test(rest)
      || (m && /^\s*(?:행사\s*|개최\s*)?[[（(]?취소/.test(rest.slice(m[0].length)))) {
      cancelled.add(id);
      continue;
    }
    if (!m || !info || !info.venue.test(m[2])) {
      pending.add(id);
      continue;
    }
    const [, theme, venue, y, mo, d, ey, em, ed] = m;
    const date = (year: string, month: string, day: string) =>
      [year, month.padStart(2, "0"), day.padStart(2, "0")].join("-");
    const event = eventFrom({
      id,
      title: "제" + edition + "회 코믹월드 " + city + (theme ? " " + theme : ""),
      startDate: date(y, mo, d), endDate: date(ey || y, em, ed),
      venue, organizer: "코믹월드", officialUrl: comicUrl,
    }, info.alias);
    if (event) events.set(event.id, event);
    else pending.add(id);
  }
  for (const id of cancelled) events.delete(id);
  const rows = [...events.values()];
  return { rows, cancelled: [...cancelled], pending: [...pending].filter(id => !events.has(id) && !cancelled.has(id)) };
}

export function parseComicWorld(html: string): CosEvent[] {
  return inspectComicWorld(html).rows;
}

// Verified 2026-12-14. This edition's venue was confirmed separately.
export function parseIllustar(html: string): CosEvent[] {
  const m = visibleText(html).match(/(20\d\d)년\s*(\d{1,2})월\s*(\d{1,2})\s*,\s*(\d{1,2})일\s*(?:\([가-힣, ]+\)\s*)?개최되는\s*일러스타\s*페스\s*15(?!\d)/);
  if (!m) return [];
  const date = (day: string) => [m[1], m[2].padStart(2, "0"), day.padStart(2, "0")].join("-");
  const event = eventFrom({
    id: "ev-illustar-15", title: "일러스타 페스 15",
    startDate: date(m[3]), endDate: date(m[4]), venue: "일산 킨텍스 제2전시장",
    organizer: "일러스타 페스", officialUrl: illustarUrl,
  }, "일페");
  return event ? [event] : [];
}

// Last verified listings, also used during SSR and when organizers block automated requests.
export const EXTENDED_OFFICIAL_EVENTS = [
  ...parseComicWorld(`
    341회 코믹월드 일산 (회지테마전) 일산 킨텍스 2027.01.09 ~ 01.10
    342회 코믹월드 수원 수원메쎄 2027.02.13 ~ 02.14
    343회 코믹월드 부산 부산 벡스코 2027.02.27 ~ 02.28
    344회 코믹월드 일산 (밀리터리테마전) 일산 킨텍스 2027.03.20 ~ 03.21
    345회 코믹월드 청주 청주 오스코 2027.04.24 ~ 04.25
  `),
  ...parseIllustar("2027년 2월 13, 14일(토, 일) 개최되는 일러스타 페스 15"),
].map(event => ({ ...event, fromSnapshot: true, verifiedAt: "2026-12-19" }))
  .sort((a, b) => a.startDate.localeCompare(b.startDate));

export function upcoming(rows: CosEvent[] = [], today = koreaDate()) {
  const byId = new Map<string, CosEvent>(EXTENDED_OFFICIAL_EVENTS.map(event => [event.id, event]));
  for (const event of rows) byId.set(event.id, event);
  return [...byId.values()].filter(event => event.endDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export type ScheduleCheck = {
  rows: CosEvent[];
  pending?: string[];
  cancelled?: string[];
  empty?: boolean;
};

export function inspectSchedule(html: string, url: string): ScheduleCheck {
  const text = visibleText(html);
  if (/(?:예정된|예정|등록된|진행 예정인)\s*(?:행사|일정)(?:이|가|은|는)?\s*없(?:습니다|음)/.test(text)) {
    return { rows: [], empty: true };
  }
  if (url === comicUrl) return inspectComicWorld(html);
  if (url === illustarUrl) {
    if (/일러스타\s*페스\s*15(?!\d)\s*(?:행사|개최)?\s*취소|\[취소\]\s*일러스타\s*페스\s*15(?!\d)/.test(text)) {
      return { rows: [], cancelled: ["ev-illustar-15"] };
    }
    return { rows: parseIllustar(html) };
  }
  return { rows: [] };
}

// A parsed schedule supersedes the backup. Never merge a cancelled or missing
// edition back into the list just because its original date is still ahead.
export function resolveScheduleSource(
  source: { name: string; url: string }, check: ScheduleCheck | null, checkedAt: string,
  previous?: { rows: CosEvent[]; status: EventSourceStatus },
) {
  const backup = previous?.rows ?? EXTENDED_OFFICIAL_EVENTS.filter(event => event.officialUrl === source.url);
  const pending = check?.pending ?? [];
  const cancelled = check?.cancelled ?? [];
  const valid = !!check && !!(check.rows.length || check.empty || cancelled.length);
  const rejected = new Set([...cancelled, ...pending]);
  const live = (check?.rows ?? []).filter(event => !rejected.has(event.id));
  const fallback = !valid || (cancelled.length && !live.length && !check?.empty);
  const rows: CosEvent[] = fallback
    ? backup.filter(event => !rejected.has(event.id)).map(event => ({ ...event, fromSnapshot: true }))
    : live.map(event => ({ ...event, fromSnapshot: false, verifiedAt: checkedAt }));
  const changed = live.filter(event => backup.some(old => old.id === event.id &&
    (old.startDate !== event.startDate || old.endDate !== event.endDate || old.venue !== event.venue)))
    .map(event => event.id);
  const status: EventSourceStatus = {
    ...source,
    ok: valid && !pending.length,
    state: !check ? "unreachable" : pending.length ? "review" : cancelled.length ? "cancelled"
      : !valid ? "unrecognized" : live.length ? "updated" : "empty",
    detectedDates: live.length, checkedAt,
    lastSuccessAt: valid ? checkedAt : previous?.status.lastSuccessAt ?? backup[0]?.verifiedAt ?? null,
    snapshotCount: rows.filter(event => event.fromSnapshot).length,
    changed, pending, cancelled: valid ? cancelled : previous?.status.cancelled ?? [],
  };
  return { rows, status };
}

export function scheduleForDay(results: ReturnType<typeof resolveScheduleSource>[], today: string) {
  const events = results.flatMap(result => result.rows).filter(event => event.endDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const sources = results.map(({ status, rows }) => ({
    ...status,
    state: status.state === "updated" && rows.every(event => event.endDate < today) ? "empty" as const : status.state,
    snapshotCount: rows.filter(event => event.fromSnapshot && event.endDate >= today).length,
  }));
  return {
    events, sources,
    includesSnapshot: events.some(event => event.fromSnapshot),
    syncedAt: sources.filter(s => s.ok).map(s => s.checkedAt).sort().at(-1) ?? null,
  };
}
