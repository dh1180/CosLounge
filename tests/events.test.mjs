import assert from "node:assert/strict";
import test from "node:test";
import { koreaDate, upcoming, parseComicWorld, parseIllustar } from "../src/lib/events-data.ts";
import { parseTeamTweetText } from "../src/lib/x-parser.ts";

const schedule = upcoming([], "2026-12-14");

test("preserves same month, same day and different venues", () => {
  assert.deepEqual(schedule.map(e => e.id), ["ev-cw-341", "ev-cw-342", "ev-illustar-15", "ev-cw-343", "ev-cw-344"]);
  assert.equal(schedule[0].dateLabel, "01.09(토) ~ 01.10(일)");
  assert.equal(schedule[3].venue, "부산 벡스코");
});

test("ignore deadlines, impossible dates, unrelated scripts and duplicates", () => {
  const row = "<b>341회</b> 코믹월드 일산 (회지테마전) 일산 킨텍스 2027.01.16&nbsp;~ 01.17 신청하기";
  const rows = parseComicWorld("접수 2027.01.05 ~ 01.06" + row + row);
  assert.equal(rows.length, 1);
  assert.equal(upcoming(rows, "2027-01-11")[0].endDate, "2027-01-17");
  assert.deepEqual(parseComicWorld("<script>" + row + "</script>" + row.replace("01.16", "02.30")), []);
  assert.deepEqual(parseComicWorld(row.replace("01.17", "01.15")), []);
  assert.deepEqual(parseIllustar("일러스타 페스 15 서클 모집 2027년 2월 13, 14일"), []);
});

test("last day remains visible through midnight in Seoul", () => {
  const date = time => koreaDate(new Date("2027-01-10T" + time + "Z"));
  assert.equal(upcoming([], date("14:59:59")).length, 5);
  assert.equal(upcoming([], date("15:00:00")).length, 4);
  assert.deepEqual(upcoming([], "2027-03-22"), []);
});

test("recruitment import resolves the right edition and day", () => {
  const parse = text => parseTeamTweetText(text, schedule);
  assert.equal(parse("3월 서코 일요일").targetDate, "2027-03-21");
  assert.equal(parse("2월 일페 2/14").eventId, "ev-illustar-15");
  assert.equal(parse("12월 서코").eventId, "none");
  assert.equal(parse("스튜디오").targetDate, "");
});
