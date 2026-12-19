import type { CosEvent, TeamPost } from "./types";

export const comicUrl = "https://comicw.net/booth";
export const illustarUrl = "https://illustar.net/notice/Wb5O42ne";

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

type Listing = Pick<CosEvent, "id" | "title" | "venue" | "organizer" | "officialUrl" | "startDate" | "endDate">;

export function eventFrom(row: Listing, alias: string): CosEvent | null {
  const { startDate, endDate, venue } = row;
  if (!validDate(startDate) || !validDate(endDate) || endDate < startDate) return null;
  const year = endDate.slice(0, 4) === startDate.slice(0, 4) ? "" : endDate.slice(0, 4) + ".";
  return {
    ...row,
    dateLabel: label(startDate) + (endDate === startDate ? "" : " ~ " + year + label(endDate)),
    region: /부산|벡스코/.test(venue) ? "부산/경남" : /대전/.test(venue) ? "충청/대전" : "서울/수도권",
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

export function parseComicWorld(html: string): CosEvent[] {
  const events = new Map<string, CosEvent>();
  // Each booth listing contains an edition, city, venue and two dates together.
  const listing = /(?:^|\D)(\d{2,4})\s*회\s*코믹월드\s*(일산|수원|부산)\s*(\([^()]{1,32}\))?\s*(일산 킨텍스|수원메쎄(?: 전관)?|부산 벡스코)\s*(20\d\d)\s*\.\s*(\d{1,2})\s*\.\s*(\d{1,2})\s*~\s*(?:(20\d\d)\s*\.\s*)?(\d{1,2})\s*\.\s*(\d{1,2})(?!\d)/g;
  for (const m of visibleText(html).matchAll(listing)) {
    const [, edition, city, theme, venue, y, mo, d, ey, em, ed] = m;
    if (!venue.startsWith(city)) continue;
    const date = (year: string, month: string, day: string) =>
      [year, month.padStart(2, "0"), day.padStart(2, "0")].join("-");
    const event = eventFrom({
      id: "ev-cw-" + edition,
      title: "제" + edition + "회 코믹월드 " + city + (theme ? " " + theme : ""),
      startDate: date(y, mo, d), endDate: date(ey || y, em, ed),
      venue, organizer: "코믹월드", officialUrl: comicUrl,
    }, city === "일산" ? "서코" : city === "부산" ? "부코" : "수원코믹");
    if (event) events.set(event.id, event);
  }
  return [...events.values()];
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
    342회 코믹월드 수원 수원메쎄 전관 2027.02.13 ~ 02.14
    343회 코믹월드 부산 부산 벡스코 2027.02.27 ~ 02.28
    344회 코믹월드 일산 (밀리터리테마전) 일산 킨텍스 2027.03.20 ~ 03.21
  `),
  ...parseIllustar("2027년 2월 13, 14일(토, 일) 개최되는 일러스타 페스 15"),
].sort((a, b) => a.startDate.localeCompare(b.startDate));

export function upcoming(rows: CosEvent[] = [], today = koreaDate()) {
  const byId = new Map(EXTENDED_OFFICIAL_EVENTS.map(event => [event.id, event]));
  for (const event of rows) byId.set(event.id, event);
  return [...byId.values()].filter(event => event.endDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
}
