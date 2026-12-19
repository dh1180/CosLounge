import type { ProProfile, TeamPost } from "./types";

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
    proCount: new Set(pros.map(pro => pro.userHandle.toLowerCase())).size,
    proHref: eventWorkerHref(id),
  };
}
