import test from "node:test";
import assert from "node:assert/strict";
import { findTeamLinks, matchesTeamSearch, teamEvents, xTeams } from "../src/lib/x-teams.ts";
import { EXTENDED_OFFICIAL_EVENTS as events } from "../src/lib/events-data.ts";

const filter = { eventFilter: "all", purposeFilter: "all", searchQuery: "", onlyOpenSlots: false };
const search = (changes = {}, today = "2026-12-19", descriptions = []) =>
  findTeamLinks(teamEvents(events, today), { ...filter, ...changes }, today, descriptions);

test("member search normalizes spacing and never probes locked details", () => {
  const post = { genre: "장송의 프리렌", title: "테스트", region: "일산 킨텍스", authorHandle: "tester",
    slots: [{ characterName: "슈타르크" }] };
  for (const query of ["일산킨텍스", " @TESTER ", "슈 타르크", "테스트"]) {
    assert.ok(matchesTeamSearch(post, query, false));
    assert.equal(matchesTeamSearch({ ...post, visibility: "members_only" }, query, false), false);
    assert.ok(matchesTeamSearch({ ...post, visibility: "members_only" }, query, true));
  }
});

test("each external announcement links to a distinct X post in a known event", () => {
  const links = search();
  assert.equal(links.length, xTeams.length);
  assert.equal(new Set(links.map(link => link.statusId)).size, links.length);
  for (const link of links) assert.match(link.url, /^https:\/\/x\.com\/\w{1,15}\/status\/\d+$/);
  assert.deepEqual(findTeamLinks([], filter, "2026-12-19"), []);
});

test("only confirmed local openings can appear under open slots and external links are event-only", () => {
  assert.deepEqual(search({ onlyOpenSlots: true }), []);
  for (const purposeFilter of ["studio", "outdoor"]) assert.deepEqual(search({ purposeFilter }), []);
  assert.deepEqual(search({ purposeFilter: "event" }), search());
});

test("search by character, work and handle respects event IDs, even on shared dates", () => {
  assert.equal(search({ searchQuery: "슈 타르크" })[0].title, "장송의 프리렌");
  assert.equal(search({ searchQuery: "은혼" })[0].when, "01.10 (일)");
  assert.equal(search({ searchQuery: "@mealBORI" })[0].role, "슈타르크");
  assert.equal(search({ eventFilter: "ev-illustar-15", searchQuery: "쿠치모리" }).length, 1);
  assert.deepEqual(search({ eventFilter: "ev-cw-342", searchQuery: "쿠치모리" }), []);
});

test("retain a post through its day or through the event for undated posts", () => {
  const first = { searchQuery: "라세츠" };
  assert.equal(search(first, "2027-01-09").length, 1);
  assert.equal(search(first, "2027-01-10").length, 0);
  assert.equal(search({ searchQuery: "단다단" }, "2027-02-28")[0].when, "요일 확인 필요");
  assert.deepEqual(search({ searchQuery: "단다단" }, "2027-03-01"), []);
});

test("member descriptions suppress identical X and Twitter links, including tracking parameters", () => {
  const links = search();
  const remaining = search({}, "2026-12-19", [
    links[0].url + "?s=20 " + links[1].url.replace("x.com", "twitter.com"),
  ]);
  assert.deepEqual(remaining, links.slice(2));
});

test("team-only events and venue search expire independently by day", () => {
  const day = "2026-12-26";
  const dates = teamEvents(events, day);
  const december = "ev-cocofe-97";
  assert.equal(dates.some(event => event.id === december), true);
  assert.equal(new Set(dates.map(event => event.id)).size, dates.length);
  assert.deepEqual(teamEvents(dates, day), dates);
  assert.deepEqual(teamEvents(events, "2026-12-28"), dates.filter(event => event.endDate >= "2026-12-28"));
  const venue = { searchQuery: "서울랜드", eventFilter: december };
  const links = search(venue, day);
  assert.ok(links.some(link => link.date === day));
  assert.ok(links.some(link => link.date === "2026-12-27"));
  assert.deepEqual(search(venue, "2026-12-27"), links.filter(link => link.date !== day));
  assert.deepEqual(search(venue, "2026-12-28"), []);
  assert.equal(search({searchQuery: "일산", eventFilter: "ev-cw-341"}).some(t => t.role === "아즈사"), true);
});
