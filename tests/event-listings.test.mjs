import test from "node:test";
import assert from "node:assert/strict";
import { eventListings, eventRecruitment } from "../src/lib/event-listings.ts";
import { findTeamLinks, teamEvents } from "../src/lib/x-teams.ts";
import { EXTENDED_OFFICIAL_EVENTS as events } from "../src/lib/events-data.ts";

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

test("event links include X posts without claiming extra vacancies or private openings", () => {
  const members = eventListings("cw", teams, pros, false, blocked);
  assert.deepEqual(eventRecruitment("cw", members, [{ eventId: "cw" }, { eventId: "other" }]), {
    total: 2, breakdown: "회원 1팀 공석 2자리 · X 1건", href: "/team?event=cw",
  });
  assert.equal(eventRecruitment("cw", members, []).href, "/team?event=cw&open=1");
});

test("event cards follow team board dates, event IDs and public imports", () => {
  const filter = { eventFilter: "all", purposeFilter: "all", searchQuery: "", onlyOpenSlots: false };
  const empty = eventListings("none", [], [], false, blocked);
  for (const today of ["2026-12-19", "2027-01-10", "2027-01-11", "2027-02-13"]) {
    const dates = teamEvents(events, today);
    const imported = ["https://x.com/lunpa_/status/2119953340931182925"];
    const links = findTeamLinks(dates, filter, today, imported);
    for (const { id } of dates) {
      const card = eventRecruitment(id, empty, links);
      const params = new URL(card.href, "https://coslounge.com").searchParams;
      const results = findTeamLinks(dates, { ...filter, eventFilter: params.get("event"),
        onlyOpenSlots: params.get("open") === "1" }, today, imported);
      assert.equal(card.total, results.length);
      assert.equal(card.total, links.filter(link => link.eventId === id).length);
      assert.equal(card.breakdown, card.total ? `X ${card.total}건` : "");
    }
  }
});
