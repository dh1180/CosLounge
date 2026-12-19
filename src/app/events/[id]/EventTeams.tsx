"use client";

import { XTeamLinks } from "@/components/XTeamLinks";
import { useCosMeet } from "@/context/CosMeetContext";
import { koreaDate } from "@/lib/events-data";
import { findTeamLinks } from "@/lib/x-teams";
import type { CosEvent } from "@/lib/types";

export function EventTeams({ event }: { event: CosEvent }) {
  const { teamPosts, events, isBlocked, isLoggedIn } = useCosMeet();
  const current = events.find(item => item.id === event.id) ?? event;
  const links = findTeamLinks([current], {
    eventFilter: event.id, purposeFilter: "event", searchQuery: "", onlyOpenSlots: false,
  }, koreaDate(), teamPosts.filter(post => (isLoggedIn || post.visibility === "public") && !isBlocked(post.authorHandle)));
  return <XTeamLinks external={links} list={false} />;
}
