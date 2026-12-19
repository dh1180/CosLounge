import type { CosEvent } from "./types";

type TeamLink = {
  eventId: string;
  date?: string;
  title: string;
  role: string;
  note: string;
  handle: string;
  statusId: string;
};

// External announcements are not confirmed vacancies or member profiles.
export const xTeams: readonly TeamLink[] = [
  {
    eventId: "ev-cw-341", date: "2027-01-09", title: "도원암귀", role: "라세츠 학원 팀코",
    note: "호마레는 이미 배정됐어요.",
    handle: "lunpa_", statusId: "2119953340931182925",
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
    eventId: "ev-illustar-15", date: "2027-02-13", title: "도원암귀", role: "쿠치모리 시온 대타",
    note: "어른조의 학생 버전이에요. DM 또는 멘션으로 문의해 주세요.",
    handle: "lunpa_", statusId: "2132323402618658974",
  },
  {
    eventId: "ev-cw-343", title: "단다단", role: "지지·할머니·터보룽·오카룽",
    note: "참여 요일은 작성자에게 확인해 주세요.",
    handle: "qnxoekw", statusId: "2133812820093661649",
  },
  {
    eventId: "ev-cw-344", date: "2027-03-21", title: "보컬로이드", role: "팀원 모집",
    note: "린은 이미 배정됐어요.",
    handle: "luv_teto_", statusId: "2132835732045873604",
  },
];

function normalize(text: string) {
  return text.normalize("NFKC").toLowerCase().replace(/\s/g, "");
}

export function findTeamLinks(
  events: Pick<CosEvent, "id" | "shortName" | "startDate" | "endDate">[],
  filter: { eventFilter: string; purposeFilter: string; searchQuery: string; onlyOpenSlots: boolean },
  today: string,
  localDescriptions: string[] = []
) {
  if (filter.onlyOpenSlots || !["event", "all"].includes(filter.purposeFilter)) return [];
  const query = normalize(filter.searchQuery);
  const imported = new Set(localDescriptions.flatMap((text) =>
    Array.from(text.matchAll(/(?:x\.com|twitter\.com)\/[\w/]+\/status(?:es)?\/(\d+)/gi), (match) => match[1])
  ));
  return xTeams.flatMap((link) => {
    if (filter.eventFilter !== "all" && link.eventId !== filter.eventFilter) return [];
    const event = events.find((item) => item.id === link.eventId);
    if (!event || imported.has(link.statusId)) return [];
    if (link.date && (link.date < event.startDate || link.date > event.endDate)) return [];
    if ((link.date ?? event.endDate) < today) return [];
    const when = link.date
      ? link.date.slice(5).replace("-", ".") + " (" + "일월화수목금토"[new Date(link.date).getUTCDay()] + ")"
      : "요일 확인 필요";
    if (![link.title, link.role, event.shortName, "@" + link.handle, when]
      .some((field) => normalize(field).includes(query))) return [];
    return [{ ...link, event: event.shortName, when, url: `https://x.com/${link.handle}/status/${link.statusId}` }];
  });
}
