import test from "node:test";
import assert from "node:assert/strict";
import { EXTENDED_OFFICIAL_EVENTS, upcoming } from "../src/lib/events-data.ts";
import { eventPage, eventLocation } from "../src/lib/event-page.ts";

test("event pages identify each edition independently even on shared dates", () => {
  const site = "https://coslounge.com";
  const paths = new Set();
  const titles = new Set();
  for (const event of EXTENDED_OFFICIAL_EVENTS) {
    const page = eventPage(event, site);
    assert.equal(page.schema.url, site + page.path);
    assert.equal(page.path, "/events/" + event.id);
    assert.equal(page.schema.startDate, event.startDate);
    assert.equal(page.schema.endDate, event.endDate);
    assert.equal(page.schema.location.name, event.venue);
    assert.ok(page.description.includes(event.venue));
    assert.ok(page.title.includes(event.shortName));
    assert.ok(page.address.includes(page.schema.location.address.addressLocality));
    paths.add(page.path);
    titles.add(page.title);
  }
  assert.equal(paths.size, EXTENDED_OFFICIAL_EVENTS.length);
  assert.equal(titles.size, paths.size);
  assert.deepEqual(eventLocation("장소 미정"), {});
});

test("a reschedule updates the event details and drops expired entries", () => {
  const row = { ...EXTENDED_OFFICIAL_EVENTS[0], endDate: "2027-01-11" };
  assert.ok(upcoming([row], "2027-01-11").some(ev => ev.id === row.id));
  assert.ok(!upcoming([row], "2027-01-12").some(ev => ev.id === row.id));
});
