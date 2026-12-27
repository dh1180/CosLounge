import test from "node:test";
import assert from "node:assert/strict";
import { matchesPromo } from "../src/lib/promo.ts";

const user = {
  handle: "my_name", nickname: "라운지", xHandle: "external",
  mainGenres: ["체인소 맨"], tendency: { headline: "가발 세팅" },
  bio: "의상 제작", visibility: "public", onboardingCompleted: true,
};

test("promo accepts copied profile links, @handles, names, genres and introductions", () => {
  for (const q of ["", "   ", " @MY_NAME ", "＠my_", "@external", " 라운지 ", "체인소", "세팅", "의상",
    "https://coslounge.com/@my_name?ref=share", "/%40my_name", "/u/my_name/"]) {
    assert.equal(matchesPromo(user, q, false), true, q);
  }
  for (const q of ["@","@라운지", "/@my", "https://other.invalid/@my_name", "missing"]) {
    assert.equal(matchesPromo(user, q, false), false, q);
  }
});

test("promo never reveals restricted profiles through a search or the default list", () => {
  for (const q of ["", "@my_name", "라운지", "/@my_name"]) {
    const restricted = { ...user, visibility: "members_only" };
    assert.equal(matchesPromo(restricted, q, false), false);
    assert.equal(matchesPromo(restricted, q, true), true);
    assert.equal(matchesPromo({ ...user, onboardingCompleted: false }, q, true), false);
  }
});
