import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarFile } from "../src/lib/calendar.ts";

const sample = {
  id: "ev-1",
  title: "서울코믹월드",
  venue: "전시장",
  officialUrl: "https://example.org",
  startDate: "2026-12-30",
  endDate: "2026-12-31",
};

test("종일 일정은 마지막 날 다음 날에 종료된다", () => {
  const result = calendarFile(sample, new Date("2026-11-01T01:02:03Z"));
  assert.match(result, /DTSTAMP:20261101T010203Z/);
  assert.match(result, /DTSTART;VALUE=DATE:20261230/);
  assert.match(result, /DTEND;VALUE=DATE:20270101/);
  assert.ok(result.endsWith("END:VCALENDAR\r\n"));
  const leap = calendarFile({ ...sample, startDate: "2028-02-29", endDate: "2028-02-29" });
  assert.match(leap, /DTEND;VALUE=DATE:20280301/);
});

test("한글 UTF-8 줄 길이와 특수문자, 줄바꿈을 처리한다", () => {
  const title = "서울코믹월드🎉".repeat(16);
  const result = calendarFile({ ...sample, title, venue: "서울, 경기;1\n2" });
  for (const line of result.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75);
  const unfolded = result.replaceAll("\r\n ", "");
  assert.ok(unfolded.includes("SUMMARY:" + title));
  assert.ok(unfolded.includes("LOCATION:서울\\, 경기\\;1\\n2"));
});
