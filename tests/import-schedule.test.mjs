import assert from "node:assert/strict";
import test from "node:test";
import {
  comicUrl, illustarUrl, inspectSchedule, resolveScheduleSource, scheduleForDay, upcoming,
} from "../src/lib/events-data.ts";
import { parsePromoTweetText, parseTeamTweetText, selectDraftEvent } from "../src/lib/x-parser.ts";
import { findTeamLinks, newTeamEventId, teamEvents } from "../src/lib/x-teams.ts";

const today = "2026-12-19";
const events = upcoming([], today);
const parse = text => parseTeamTweetText(text, events);
const cw = { name: "코믹월드", url: comicUrl };
const checked = "2026-12-19T01:12:00Z";
const cheongju = "제345회 코믹월드 청주 청주 오스코 2027.04.24 ~ 04.25";
const inspect = (html, prev) => resolveScheduleSource(cw, html === null ? null : inspectSchedule(html, comicUrl), checked, prev);

test("a new city is flagged for review without publishing an unverified venue", () => {
  const check = inspect(cheongju + " 제346회 코믹월드 광주 광주 행사장 2027.05.01 ~ 05.02 " + cheongju);
  assert.equal(check.status.state, "review");
  assert.deepEqual(check.status.pending, ["ev-cw-346"]);
  assert.equal(check.rows.length, 1);
  const row = check.rows[0];
  assert.equal(row.id, "ev-cw-345");
  assert.equal(row.shortName, "4월 청주코믹");
  assert.equal(row.region, "충청/대전");
  assert.equal(row.startDate, "2027-04-24");
  assert.equal(row.endDate, "2027-04-25");
  assert.equal(row.verifiedAt, checked);
  assert.equal(row.fromSnapshot, false);
  assert.equal(parse("청주코믹 4.25").eventId, row.id);
});

test("successful, empty, malformed and unreachable sources have distinct provenance", () => {
  const success = inspect(cheongju);
  assert.equal(success.status.state, "updated");
  const fail = inspect(null, success);
  assert.equal(fail.status.state, "unreachable");
  assert.equal(fail.status.lastSuccessAt, checked);
  assert.equal(fail.rows.length, 1);
  assert.equal(fail.rows[0].fromSnapshot, true);
  assert.equal(fail.status.snapshotCount, 1);
  const unrecognized = inspect("<div>공지사항</div>");
  assert.equal(unrecognized.status.state, "unrecognized");
  assert.ok(unrecognized.rows.length > 0);
  assert.equal(unrecognized.status.lastSuccessAt, today);
  const empty = inspect("예정된 행사가 없습니다", success);
  assert.equal(empty.status.state, "empty");
  assert.deepEqual(empty.rows, []);
  assert.deepEqual(inspect(null, empty).rows, []);
  assert.equal(scheduleForDay([success], "2027-04-26").sources[0].state, "empty");
});

test("a reschedule or cancellation overrides the backup even when the next check fails", () => {
  const moved = inspect(cheongju.replace("04.24 ~ 04.25", "05.01 ~ 05.02"));
  assert.deepEqual(moved.status.changed, ["ev-cw-345"]);
  assert.equal(inspect(null, moved).rows[0].startDate, "2027-05-01");
  for (const notice of ["[취소] " + cheongju, cheongju + " 행사 취소", "제345회 코믹월드 청주 행사 취소"]) {
    const cancelled = inspect(notice, moved);
    assert.equal(cancelled.status.state, "cancelled");
    assert.deepEqual(cancelled.rows, []);
    assert.deepEqual(inspect(null, cancelled).rows, []);
  }
  assert.deepEqual(inspectSchedule("일러스타 페스 15 개최 취소", illustarUrl).cancelled, ["ev-illustar-15"]);
});

test("personal fields come only from the existing profile or manual choices", () => {
  for (const text of ["#코스친소 성인 코스어 1월 10일 서코 갑니다", "성인 대학생 사진사입니다", "메쿠사 @other"]) {
    const fresh = parsePromoTweetText(text);
    assert.equal(fresh.ageGroup, "");
    assert.equal(fresh.xHandle, "");
    for (const ageGroup of ["minor", "adult"]) {
      const saved = parsePromoTweetText(text, { nickname: "테스트", ageGroup, xHandle: "@me" });
      assert.equal(saved.ageGroup, ageGroup);
      assert.equal(saved.xHandle, "@me");
    }
  }
});

test("closed and unlabelled announcements never invent vacancies", () => {
  for (const text of ["1월 서코 원신 팀코 모집 마감", "3월 서코 원신 사진사 확정",
    "사진사 모집 취소", "사진사 구인 완료", "모집 마감\n공석: 나히다", "팀코 모집합니다"]) {
    assert.equal(parse(text).slots.filter(slot => slot.status === "open").length, 0, text);
  }
  const mixed = parse("3월 서코\n확정: 나히다, 사진사\n공석: 카베, 타이나리(확정), 사이노(공석)");
  assert.deepEqual(mixed.slots.filter(slot => slot.status === "open").map(s => s.characterName), ["카베", "사이노"]);
  assert.equal(parse("사진사님 구함").slots[0].roleType, "photographer");
});

test("numeric dates and weekdays disambiguate editions and preferences don't impose limits", () => {
  const draft = parse("일산 서코 일요일 3.21 팀코 모집");
  assert.equal(draft.eventId, "ev-cw-344");
  assert.equal(draft.targetDate, "2027-03-21");
  assert.equal(parse("서코 일요일").eventId, "none");
  assert.equal(parse("3.21 서코 토요일").targetDate, "");
  assert.equal(parse("1월 서코 1/10 성인 우대").targetDate, "2027-01-10");
  assert.equal(parse("1월 서코 1/10 성인 우대").ageLimit, "all");
  assert.equal(parse("성인만").ageLimit, "adult_only");
  const busan = events.find(event => event.id === "ev-cw-343");
  const changed = selectDraftEvent(draft, busan, "2027-02-28");
  assert.equal(changed.targetDate, "2027-02-28");
  assert.equal(changed.region, "부산 벡스코");
  const reset = selectDraftEvent(changed, undefined, today);
  assert.equal(reset.targetDate, "");
  assert.equal(reset.region, "");
});

test("external-only team dates require an explicit event, unlike official filters", () => {
  assert.ok(teamEvents(events, today).some(event => event.id === "ev-cocofe-97"));
  assert.equal(newTeamEventId(events, "ev-cocofe-97"), "none");
  assert.equal(newTeamEventId(events, "not-an-event"), "none");
  assert.equal(newTeamEventId(events, "ev-cw-341"), "ev-cw-341");
  assert.equal(newTeamEventId(events, "ev-cw-343"), "ev-cw-343");
});

test("a stored status ID removes only its matching external post while the import exists", () => {
  const filter = { eventFilter: "ev-cw-341", purposeFilter: "event", searchQuery: "", onlyOpenSlots: false };
  const original = findTeamLinks(events, filter, today);
  const target = original[0];
  const draft = parse("1월 서코\n" + target.url.replace("x.com", "mobile.twitter.com") + "?s=20");
  assert.equal(draft.sourceXUrl, target.url);
  const post = { description: draft.description, sourceXId: draft.sourceXUrl.split("/").at(-1) };
  assert.deepEqual(findTeamLinks(events, filter, today, [post]), original.slice(1));
  assert.deepEqual(findTeamLinks(events, filter, today, []), original);
});
