import type { CosEvent, TeamPost } from "./types";

type TeamLink = {
  eventId: string;
  date?: string;
  title: string;
  role: string;
  note: string;
  handle: string;
  statusId: string;
};

type TeamEvent = Pick<CosEvent, "id" | "shortName" | "title" | "region" | "venue" | "startDate" | "endDate" | "dateLabel">;

// External team filters only. These events aren't in the booking calendar.
const extraEvents: readonly TeamEvent[] = [
  {
    id: "ev-cocofe-97", shortName: "12월 코코페", title: "제97회 코스앤코믹 페스티벌 (12코페)",
    venue: "서울랜드", region: "경기 과천", startDate: "2026-12-26", endDate: "2026-12-27",
    dateLabel: "12.26(토) ~ 12.27(일)",
  },
  {
    id: "ev-cocofe-98", shortName: "1월 코코페", title: "제98회 코스앤코믹 페스티벌 (1코페)",
    venue: "서울랜드", region: "경기 과천", startDate: "2027-01-30", endDate: "2027-01-31",
    dateLabel: "01.30(토) ~ 01.31(일)",
  },
];

export function teamEvents(events: TeamEvent[], today: string) {
  const extra = extraEvents.filter(item =>
    today <= item.endDate && !events.some(event => event.id === item.id)
  );
  if (!extra.length) return events;
  return [...events, ...extra].sort((a, b) => a.startDate.localeCompare(b.startDate));
}

// External announcements are not confirmed vacancies or member profiles.
export const xTeams: readonly TeamLink[] = [
  {
    eventId: "ev-cocofe-97", date: "2026-12-26", title: "보컬로이드", role: "루카 대타",
    note: "토요일 팀코예요. 참여 조건은 원글에서 확인해 주세요.",
    handle: "ggergii_", statusId: "2119761339988242858",
  },
  {
    eventId: "ev-cocofe-97", date: "2026-12-27", title: "괴담출근", role: "대팀코 팀원 모집",
    note: "일요일에 함께할 배역은 작성자에게 확인해 주세요.",
    handle: "ggergii_", statusId: "2108805145773707332",
  },
  {
    eventId: "ev-cw-341", date: "2027-01-09", title: "에브호스", role: "팀원 모집",
    note: "오코노미 타로는 이미 배정됐어요.",
    handle: "myowon_15", statusId: "2136027592771944893",
  },
  {
    eventId: "ev-cw-341", date: "2027-01-09", title: "도원암귀", role: "라세츠 학원 팀코",
    note: "호마레는 이미 배정됐어요.",
    handle: "lunpa_", statusId: "2119953340931182925",
  },
  {
    eventId: "ev-cw-341", date: "2027-01-10", title: "블루 아카이브", role: "아즈사",
    note: "보충수업부 팀코예요. 하나코·코하루·히후미는 이미 배정됐어요.",
    handle: "ggergii_", statusId: "2119336514144604203",
  },
  {
    eventId: "ev-cw-341", date: "2027-01-10", title: "은혼", role: "사카타 긴토키 대타",
    note: "DM 또는 멘션으로 문의해 주세요.",
    handle: "seno_cos", statusId: "2132471359439864168",
  },
  {
    eventId: "ev-cw-341", date: "2027-01-10", title: "장송의 프리렌", role: "슈타르크",
    note: "기존 멤버와 친분이 없어도 참여 문의가 가능해요.",
    handle: "Mealbori", statusId: "2132025929769922824",
  },
  {
    eventId: "ev-cw-341", date: "2027-01-10", title: "림버스 컴퍼니", role: "팀원 모집",
    note: "참여를 원하면 원글에 멘션을 남겨 주세요.",
    handle: "mimitocos", statusId: "2116897310320062721",
  },
  {
    eventId: "ev-cocofe-98", date: "2027-01-30", title: "가비지타임", role: "대팀코 팀원 모집",
    note: "토요일 팀코예요. 남은 배역은 작성자에게 확인해 주세요.",
    handle: "ypz0tp", statusId: "2136081517617320011",
  },
  {
    eventId: "ev-cocofe-98", title: "마도조사", role: "운몽강씨 팀원 모집",
    note: "참여 요일과 공석은 원글에서 확인해 주세요.",
    handle: "26gam_1ai", statusId: "2124082554911555727",
  },
  {
    eventId: "ev-illustar-15", date: "2027-02-13", title: "도원암귀", role: "쿠치모리 시온 대타",
    note: "어른조의 학생 버전이에요. DM 또는 멘션으로 문의해 주세요.",
    handle: "lunpa_", statusId: "2132323402618658974",
  },
  {
    eventId: "ev-illustar-15", date: "2027-02-14", title: "리제로", role: "페리스",
    note: "왕선 후보 팀코예요. 배역 조정은 원글에서 확인해 주세요.",
    handle: "l0velyM0DY", statusId: "2134930866690494632",
  },
  {
    eventId: "ev-cw-343", title: "단다단", role: "지지·할머니·터보룽·오카룽",
    note: "참여 요일은 작성자에게 확인해 주세요.",
    handle: "qnxoekw", statusId: "2133812820093661649",
  },
  {
    eventId: "ev-cw-344", title: "트위스테 래빗패스", role: "에펠·듀스·플로이드·오르토",
    note: "코코페로 변경될 수 있어요. 참여 전 행사와 요일을 확인해 주세요.",
    handle: "TOZANG55", statusId: "2131012854723879394",
  },
  {
    eventId: "ev-cw-344", date: "2027-03-21", title: "도쿄 리벤저스", role: "도만 대팀코",
    note: "이미 배정된 배역은 원글의 답글에서 확인해 주세요.",
    handle: "jusiopsoseo", statusId: "2106945269938168253",
  },
  {
    eventId: "ev-cw-344", date: "2027-03-21", title: "보컬로이드", role: "팀원 모집",
    note: "린은 이미 배정됐어요.",
    handle: "luv_teto_", statusId: "2132835732045873604",
  },
  {
    eventId: "ev-cw-344", date: "2027-03-21", title: "보컬로이드", role: "메이코",
    note: "일요일 팀코예요. 현재 공석은 작성자에게 확인해 주세요.",
    handle: "ohtakuu_", statusId: "2132871652224749935",
  },
  {
    eventId: "ev-cw-344", title: "데이트 어 라이브", role: "토카·야마이 카구야·야마이 유즈루·니아·무쿠로·미오",
    // 공석 안내 https://x.com/cosplaytan/status/2136098380149592178
    note: "12월 24일 공석 안내 기준이에요. 참여 요일과 남은 배역은 원글에서 확인해 주세요.",
    handle: "cosplaytan", statusId: "2087503203575517496",
  },
];

function normalize(text: string) {
  return text.normalize("NFKC").toLowerCase().replace(/\s/g, "");
}

export function matchesTeamSearch(post: TeamPost, search: string, isLoggedIn: boolean) {
  const query = normalize(search);
  if (!query || normalize(post.genre).includes(query)) return true;
  if (!isLoggedIn && post.visibility === "members_only") return false;
  return [post.title, post.region, "@" + post.authorHandle, ...post.slots.map(slot => slot.characterName)]
    .some(field => normalize(field).includes(query));
}

export function newTeamEventId(events: Pick<CosEvent, "id">[], filter: string) {
  if (filter === "all") return events[0]?.id ?? "none";
  return events.find(event => event.id === filter)?.id ?? "none";
}

type ImportedPost = Pick<TeamPost, "description" | "sourceXId">;

export function importedStatusIds(post: ImportedPost | string) {
  if (typeof post !== "string" && post.sourceXId) return [post.sourceXId];
  const description = typeof post === "string" ? post : post.description;
  return Array.from(description.matchAll(/(?:^|[^\w.])(?:(?:www|mobile)\.)?(?:x\.com|twitter\.com)\/(?:\w{1,15}|i\/web)\/status(?:es)?\/(\d{1,20})(?!\w)/gi), match => match[1]);
}

export function findTeamLinks(
  events: TeamEvent[],
  filter: { eventFilter: string; purposeFilter: string; searchQuery: string; onlyOpenSlots: boolean },
  today: string,
  localPosts: (ImportedPost | string)[] = []
) {
  if (filter.onlyOpenSlots || !["event", "all"].includes(filter.purposeFilter)) return [];
  const query = normalize(filter.searchQuery);
  const imported = new Set(localPosts.flatMap(importedStatusIds));
  return xTeams.flatMap((link) => {
    if (filter.eventFilter !== "all" && link.eventId !== filter.eventFilter) return [];
    const event = events.find((item) => item.id === link.eventId);
    if (!event || imported.has(link.statusId)) return [];
    if (link.date && (link.date < event.startDate || link.date > event.endDate)) return [];
    if ((link.date ?? event.endDate) < today) return [];
    const when = link.date
      ? link.date.slice(5).replace("-", ".") + " (" + "일월화수목금토"[new Date(link.date).getUTCDay()] + ")"
      : "요일 확인 필요";
    if (![link.title, link.role, event.shortName, event.title, event.region, event.venue, "@" + link.handle, when]
      .some((field) => normalize(field).includes(query))) return [];
    return [{ ...link, event: event.shortName, when, url: `https://x.com/${link.handle}/status/${link.statusId}` }];
  });
}
