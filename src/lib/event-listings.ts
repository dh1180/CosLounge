import type { ClientRequest, CosEvent, PriceItem, ProProfile, TeamPost } from "./types";

export function proBoardHref(category: ProProfile["category"], event: string, requests: boolean) {
  const query = new URLSearchParams();
  if (event !== "all") query.set("event", event);
  if (requests) query.set("tab", "requests");
  return "/pro/" + category + (query.size ? "?" + query.toString() : "");
}

export function requestVisible(request: ClientRequest, today: string, viewer?: string) {
  return request.targetDate >= today || (!!viewer && request.authorHandle === viewer);
}

export function countWorkers(profiles: ProProfile[]) {
  return new Set(profiles.map(pro => pro.userHandle
    ? "handle:" + pro.userHandle.toLowerCase()
    : pro.ownerId ? "owner:" + pro.ownerId : "listing:" + pro.id)).size;
}

export function availabilityLabel(events: Pick<CosEvent, "id" | "shortName">[], ids: string[]) {
  const names = events.filter(ev => ids.includes(ev.id)).map(ev => ev.shortName).join(" · ");
  return names ? `${names} 예약 슬롯 접수 중` : "상시 예약 문의 가능";
}

export function profilePrices(items: PriceItem[]) {
  const prices = items.map(item => ({
    name: item.name.trim(), price: item.price.trim(), detail: item.detail?.trim() ?? "",
  }));
  return prices.length && prices.every(item => item.name && item.price) ? prices : null;
}

// Count announcements separately from confirmed member vacancies.
export function eventRecruitment(id: string, members: ReturnType<typeof eventListings>, links: readonly { eventId: string }[]) {
  const external = links.filter(link => link.eventId === id).length;
  const total = members.teamCount + external;
  const breakdown = [
    members.teamCount && `회원 ${members.teamCount}팀 공석 ${members.openTeamSlots}자리`,
    external && `X ${external}건`,
  ].filter(Boolean).join(" · ");
  return {
    total, breakdown,
    href: `/team?event=${encodeURIComponent(id)}${external ? "" : "&open=1"}`,
  };
}

export function eventWorkers(
  id: string,
  profiles: ProProfile[],
  isLoggedIn: boolean,
  isBlocked: (handle: string) => boolean
) {
  return profiles.filter(pro =>
    !pro.paused && pro.availableEventIds.includes(id) && !isBlocked(pro.userHandle) &&
    (isLoggedIn || pro.visibility !== "members_only")
  );
}

export const eventWorkerHref = (id: string) => `/pro/makeup?event=${encodeURIComponent(id)}&all=1`;

export function eventListings(
  id: string,
  teams: TeamPost[],
  profiles: ProProfile[],
  isLoggedIn: boolean,
  isBlocked: (handle: string) => boolean
) {
  let teamCount = 0;
  let openTeamSlots = 0;
  for (const team of teams) {
    if (team.eventId !== id || isBlocked(team.authorHandle)) continue;
    if (!isLoggedIn && team.visibility === "members_only") continue;
    const openings = team.slots.filter(slot => slot.status === "open").length;
    if (openings) teamCount++;
    openTeamSlots += openings;
  }
  const pros = eventWorkers(id, profiles, isLoggedIn, isBlocked);
  return {
    teamCount, openTeamSlots,
    proCount: countWorkers(pros),
    proHref: eventWorkerHref(id),
  };
}
