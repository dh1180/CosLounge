import test from "node:test";
import assert from "node:assert/strict";
import { ROLE_LABEL_MAP, ROLE_OPTIONS, toggleActivityRole } from "../src/lib/types.ts";
import { parsePromoTweetText } from "../src/lib/x-parser.ts";

test("구경러는 단독 선택되고 다른 활동 역할은 복수 선택된다", () => {
  assert.equal(ROLE_LABEL_MAP.spectator, "구경러");
  assert.ok(ROLE_OPTIONS.includes("spectator"));
  assert.deepEqual(toggleActivityRole(["cosplayer", "photo"], "spectator"), ["spectator"]);
  assert.deepEqual(toggleActivityRole(["spectator"], "spectator"), ["spectator"]);
  assert.deepEqual(toggleActivityRole(["spectator"], "photo"), ["photo"]);
  assert.deepEqual(toggleActivityRole(["photo"], "cosplayer"), ["photo", "cosplayer"]);
  assert.deepEqual(toggleActivityRole(["photo", "cosplayer"], "cosplayer"), ["photo"]);
  assert.deepEqual(toggleActivityRole(["photo"], "photo"), ["photo"]);
});

test("코스친소 가져오기에서 구경러를 코스어로 분류하지 않는다", () => {
  assert.deepEqual(parsePromoTweetText("#코스친소 구경러입니다").roles, ["spectator"]);
  assert.deepEqual(parsePromoTweetText("사진사입니다. 구경러도 환영해요").roles, ["photo"]);
});
