import type { ProProfile, TeamPost } from "./types";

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
  const pros = profiles.filter(pro =>
    pro.availableEventIds.includes(id) && !isBlocked(pro.userHandle) &&
    (isLoggedIn || pro.visibility !== "members_only")
  );
  return {
    teamCount, openTeamSlots,
    proCount: new Set(pros.map(pro => pro.userHandle.toLowerCase())).size,
    category: pros[0]?.category ?? "makeup",
  };
}
