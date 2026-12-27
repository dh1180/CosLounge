import test from "node:test";
import assert from "node:assert/strict";
import {
  communityDisplay, communityDraft, communityPreview, parseCommunityText, trendingCommunityTags,
} from "../src/lib/community-tags.ts";

const display = (text) => communityDisplay(communityDraft(text));

test("the loading preview does not repeat an auto-title or its hashtags", () => {
  const post = communityPreview(communityDraft("일산 #서코\n같이 가요 #서코"), "자유");
  assert.equal(post.heading, "일산");
  assert.equal(post.body, "같이 가요");
  assert.deepEqual(post.tags, ["서코"]);
  const tagsOnly = communityPreview(communityDraft("#서코"), "자유");
  assert.equal(tagsOnly.heading, "자유");
  assert.equal(tagsOnly.body, "");
});

test("mixed-script tags stay whole, and emoji at the title boundary remain valid", () => {
  const text = "a".repeat(59) + "🩵!";
  assert.equal(communityDraft(text).title, text.slice(0, -1));
  assert.deepEqual(parseCommunityText("참가 #初音ミク, #cos写真 #서코2027"), {
    body: "참가", tags: ["初音ミク", "cos写真", "서코2027"],
  });
});

test("tags appear below the body once, with the original draft preserved", () => {
  const text = "일산 #서코 같이 가요 @coser\n\n#서코, #GSTAR2026 #팀코_모집";
  const post = display(text);
  assert.equal(post.body, "일산 같이 가요 @coser");
  assert.equal(post.heading, "");
  assert.equal(post.editText, text);
  assert.deepEqual(post.tags, ["서코", "GSTAR2026", "팀코_모집"]);
  assert.deepEqual(communityDraft(text).tags, post.tags);
});

test("a hashtag-only post does not repeat its first line as a heading", () => {
  const post = display("#원신#푸리나 #원신");
  assert.equal(post.body, "");
  assert.equal(post.heading, "");
  assert.deepEqual(post.tags, ["원신", "푸리나"]);
});

test("counts use one vote per post even for old records and mixed case", () => {
  const old = communityDisplay({
    content: "사진 #Cosplay #cosplay #Cosplay", title: "사진 #Cosplay #cosplay #Cosplay",
    tags: ["Cosplay", "cosplay", "Cosplay"],
  });
  assert.deepEqual(old.tags, ["Cosplay"]);
  assert.deepEqual(trendingCommunityTags([old, display("#COSPLAY #서코")]), [
    { tag: "Cosplay", count: 2 }, { tag: "서코", count: 1 },
  ]);
});

test("removing the last tag clears it, including old stale tags and defaults", () => {
  const edit = communityDraft("수정한 글");
  assert.deepEqual(edit.tags, []);
  assert.deepEqual(communityDisplay({ ...edit, tags: ["이전태그"] }).tags, []);
  assert.deepEqual(display("태그 없는 새 글").tags, []);
  assert.deepEqual(communityDisplay({ ...communityDraft(""), tags: ["코스라운지"] }).tags, []);
});

test("separately tagged legacy posts remain filterable and editable", () => {
  const post = communityDisplay({ title: "후기", content: "잘 다녀왔어요", tags: ["일페", "일페"] });
  assert.equal(post.heading, "후기");
  assert.deepEqual(post.tags, ["일페"]);
  assert.equal(post.editText, "잘 다녀왔어요\n#일페");
});

test("keeps links, paragraphs and literal hashes; long tags are never split", () => {
  const body = "https://coslounge.com/events#ev-cw-341\n\n@user C#";
  const tag = "abcdefghijklmnopqrstuvwxyz_2026";
  assert.deepEqual(parseCommunityText(body + "\n#" + tag), { body, tags: [tag] });
});
