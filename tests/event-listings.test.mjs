import test from "node:test";
import assert from "node:assert/strict";
import {
  availabilityLabel, countWorkers, eventListings, eventRecruitment, eventWorkers,
  proBoardHref, profilePrices, requestVisible,
} from "../src/lib/event-listings.ts";
import { findTeamLinks, teamEvents } from "../src/lib/x-teams.ts";
import { EXTENDED_OFFICIAL_EVENTS as events, isListingDate } from "../src/lib/events-data.ts";

const team = { authorHandle: "a", eventId: "cw", slots: [{ status: "open" }, { status: "open" }] };
const teams = [team, { ...team, authorHandle: "blocked" }, { ...team, eventId: "other" },
  { ...team, visibility: "members_only" }, { ...team, slots: [{ status: "pending" }] }];
const pro = { userHandle: "b", availableEventIds: ["cw"], category: "photo" };
const pros = [{ ...pro, userHandle: "blocked" }, { ...pro, userHandle: "c", visibility: "members_only" },
  pro, { ...pro, userHandle: "B", category: "wig" }];
const blocked = handle => handle === "blocked";

test("missing handles count each worker once without merging unrelated listings", () => {
  const anon = { ...pro, userHandle: "", id: "one", ownerId: "owner" };
  assert.equal(countWorkers([anon, { ...anon, id: "two" }, { ...anon, ownerId: "other" },
    { ...anon, ownerId: undefined, id: "three" }, { ...anon, ownerId: undefined, id: "four" }]), 4);
});

test("team and job dates must fall within the event and on or after the current Korean day", () => {
  const event = { startDate: "2027-01-09", endDate: "2027-01-10" };
  const today = event.endDate;
  assert.equal(isListingDate("2027-01-08", event, "2027-01-01"), false);
  assert.equal(isListingDate(event.startDate, event, today), false);
  assert.equal(isListingDate(event.endDate, event, today), true);
  assert.equal(isListingDate("2027-01-11", event, today), false);
  assert.equal(isListingDate("2027-01-11", undefined, today), true);
  assert.equal(isListingDate("2027-02-29", undefined, today), false);
  assert.equal(isListingDate("", undefined, today), false);
});

test("past jobs remain editable only for their owner", () => {
  const job = { targetDate: "2027-01-09", authorHandle: "a" };
  assert.ok(requestVisible(job, job.targetDate));
  assert.ok(requestVisible(job, "2027-01-10", "a"));
  assert.equal(requestVisible(job, "2027-01-10", "b"), false);
  assert.equal(requestVisible({ ...job, authorHandle: "" }, "2027-01-10"), false);
});

test("request links preserve the selected tab across event and category changes", () => {
  assert.equal(proBoardHref("makeup", "all", false), "/pro/makeup");
  assert.equal(proBoardHref("photo", "all", true), "/pro/photo?tab=requests");
  assert.equal(proBoardHref("wig", "id&a", true), "/pro/wig?event=id%26a&tab=requests");
});

test("booking labels follow selected events and incomplete options cannot be silently discarded", () => {
  const dates = [{ id: "first", shortName: "A" }, { id: "second", shortName: "B" }];
  assert.equal(availabilityLabel(dates, []), "상시 예약 문의 가능");
  assert.equal(availabilityLabel(dates, ["second"]), "B 예약 슬롯 접수 중");
  assert.equal(availabilityLabel(dates, ["second", "first"]), "A · B 예약 슬롯 접수 중");
  const item = { name: " 기본 ", price: " 10,000원 " };
  assert.deepEqual(profilePrices([item]), [{ name: "기본", price: "10,000원", detail: "" }]);
  assert.equal(profilePrices([item, { name: "추가", price: " " }]), null);
  assert.equal(profilePrices([]), null);
});

test("public event counts exclude private, blocked and closed listings, counting people once", () => {
  assert.deepEqual(eventListings("cw", teams, pros, false, blocked), {
    teamCount: 1, openTeamSlots: 2, proCount: 1, proHref: "/pro/makeup?event=cw&all=1",
  });
});

test("members can see private listings, while blocked accounts stay hidden", () => {
  assert.deepEqual(eventListings("cw", teams, pros, true, blocked), {
    teamCount: 2, openTeamSlots: 4, proCount: 2, proHref: "/pro/makeup?event=cw&all=1",
  });
});

test("event worker links show all fields and exclude paused profiles even for members", () => {
  const profiles = [pro, { ...pro, userHandle: "artist", category: "makeup" },
    { ...pro, userHandle: "away", paused: true }];
  for (const signedIn of [false, true]) {
    const card = eventListings("cw", [], profiles, signedIn, blocked);
    const params = new URL(card.proHref, "https://coslounge.com").searchParams;
    assert.equal(params.get("all"), "1");
    assert.equal(card.proCount, 2);
    assert.deepEqual(eventWorkers(params.get("event"), profiles, signedIn, blocked).map(p => p.category),
      ["photo", "makeup"]);
  }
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
