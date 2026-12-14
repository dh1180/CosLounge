import test from "node:test";
import assert from "node:assert/strict";
import { eventListings } from "../src/lib/event-listings.ts";

const team = { authorHandle: "a", eventId: "cw", slots: [{ status: "open" }, { status: "open" }] };
const teams = [team, { ...team, authorHandle: "blocked" }, { ...team, eventId: "other" },
  { ...team, visibility: "members_only" }, { ...team, slots: [{ status: "pending" }] }];
const pro = { userHandle: "b", availableEventIds: ["cw"], category: "photo" };
const pros = [{ ...pro, userHandle: "blocked" }, { ...pro, userHandle: "c", visibility: "members_only" },
  pro, { ...pro, userHandle: "B", category: "wig" }];
const blocked = handle => handle === "blocked";

test("public event counts exclude private, blocked and closed listings, counting people once", () => {
  assert.deepEqual(eventListings("cw", teams, pros, false, blocked), {
    teamCount: 1, openTeamSlots: 2, proCount: 1, category: "photo",
  });
});

test("members can see private listings, while blocked accounts stay hidden", () => {
  assert.deepEqual(eventListings("cw", teams, pros, true, blocked), {
    teamCount: 2, openTeamSlots: 4, proCount: 2, category: "photo",
  });
});
