import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";
import { communityDisplay } from "../src/lib/community-tags.ts";
import {
  publicCommunityList,
  publicCommunityPost,
  publicProfile,
  publicPromoList,
  publicSitemap,
  publicTeam,
} from "../src/lib/supabase/public-content.ts";
import { communityPage, publicPageMetadata, shareImageCacheControl } from "../src/lib/share-metadata.ts";

const today = "2026-12-19";
const id = (n) => "10000000-0000-4000-8000-" + String(n).padStart(12, "0");

// Exercise the real query builder, backed only by in-memory fixtures.
function fixture(rows, { cap = 500, failAfterPage = false } = {}) {
  return createClient("https://example.invalid", "mock-publishable", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (url) => {
        const { searchParams: query } = new URL(url);
        let items = rows;
        for (const key of ["visibility", "onboarding_completed", "target_date", "id", "handle"]) {
          const filter = query.get(key);
          if (!filter) continue;
          const [operator, value] = filter.split(".");
          if (operator === "gt" && failAfterPage) return Response.json({}, { status: 400 });
          items = items.filter(row => {
            if (operator === "eq") return String(row[key]) === value;
            if (operator === "gt") return row[key] > value;
            if (operator === "gte") return row[key] >= value;
            if (operator === "ilike") return row[key].toLowerCase() === value.replaceAll("\\_", "_").toLowerCase();
            return false;
          });
        }
        if (query.get("order") === "id.asc") items = items.toSorted((a, b) => a.id.localeCompare(b.id));
        const columns = query.get("select").split(",");
        const selected = items.slice(0, Math.min(cap, Number(query.get("limit")) || cap))
          .map(row => Object.fromEntries(columns.map(column => [column, row[column]])));
        return Response.json(selected);
      },
    },
  });
}

test("sitemap includes 501 unique public IDs per table and filters by date/completion", async () => {
  const rows = Array.from({ length: 502 }, (_, n) => ({
    id: id(n), handle: "name_" + n, visibility: "public", target_date: today,
    updated_at: today, onboarding_completed: true,
  })).reverse();
  rows[0].visibility = "members_only";
  rows.unshift({ ...rows[1], id: id(502), handle: "incomplete", onboarding_completed: false, target_date: "2026-12-18" });
  for (const cap of [500, 125]) {
    const result = await publicSitemap(fixture(rows, { cap }), today);
    assert.deepEqual(result.teams.map(t => t.id), Array.from({ length: 501 }, (_, n) => id(n)));
    assert.deepEqual(result.profiles.map(p => p.id), Array.from({ length: 501 }, (_, n) => "name_" + n));
    assert.equal(result.community.length, 502);
    assert.ok(!result.community.some(c => c.id === id(501)));
    assert.deepEqual(result.community[0].lastModified, new Date(today));
  }
  await assert.rejects(publicSitemap(fixture(rows, { failAfterPage: true }), today), /사이트맵/);
});

test("public shares recheck the same identifier after a visibility change", async () => {
  const row = { id: id(1), handle: "abc_1", title: "공개 제목", visibility: "public",
    onboarding_completed: true, target_date: today, created_at: today, updated_at: today };
  const client = fixture([row]);
  const read = () => Promise.all([
    publicTeam(client, row.id, today), publicProfile(client, "ABC_1"), publicCommunityPost(client, row.id),
  ]);
  assert.deepEqual((await read()).map(item => item?.id), [row.id, row.id, row.id]);
  row.visibility = "members_only";
  assert.deepEqual(await read(), [null, null, null]);
  row.visibility = "public";
  row.onboarding_completed = false;
  row.target_date = "2026-12-18";
  assert.equal(await publicTeam(client, row.id, today), null);
  assert.equal(await publicProfile(client, row.handle), null);
  assert.equal(await publicCommunityPost(client, "bad-id"), null);
  for (const params of ["type=team&id=1", "type=profile&handle=abc_1", "type=community&id=1"]) {
    assert.equal(shareImageCacheControl(new URLSearchParams(params)), "private, no-store");
  }
  assert.match(shareImageCacheControl(new URLSearchParams("type=team")), /^public/);
});

test("public posts have their own canonical share titles without duplicate first lines or user media", () => {
  const pages = ["행사 후기", "가발 세팅"].map((title, i) => {
    const post = { id: id(i), title, content: title + "\n두 번째 줄 #서코", tags: [],
      createdAt: today, updatedAt: today, imageUrls: ["https://example.invalid/private.jpg"] };
    const page = communityPage(post, communityDisplay(post), "자유");
    assert.equal(page.heading, title);
    assert.equal(page.body, "두 번째 줄");
    assert.equal(page.metadata.openGraph.url, "/community/post/" + post.id);
    assert.equal(page.metadata.openGraph.title, title);
    assert.equal(page.metadata.twitter.title, title);
    assert.doesNotMatch(JSON.stringify(page.metadata), /private\.jpg/);
    return page.metadata.alternates.canonical;
  });
  assert.notEqual(pages[0], pages[1]);
});

test("informational pages set their own Open Graph URLs, titles and Twitter cards", () => {
  for (const path of ["/mascots", "/guidelines", "/privacy", "/terms"]) {
    const meta = publicPageMetadata({ path, title: path.slice(1), description: "안내" });
    assert.equal(meta.openGraph.url, meta.alternates.canonical);
    assert.equal(meta.openGraph.url, path);
    assert.equal(meta.openGraph.title, meta.title);
    assert.equal(meta.twitter.title, meta.title);
  }
});

test("publicPromoList and publicCommunityList exclude members_only and incomplete entries", async () => {
  const rows = [
    {
      id: id(1), handle: "pub_user", nickname: "공개유저", bio: "소개", roles: ["cosplayer"],
      main_genres: ["원신"], region: "서울/수도권", visibility: "public", onboarding_completed: true,
      bumped_at: today, board: "review", title: "공개 후기", content: "행사 후기 #서코", tags: ["서코"], created_at: today,
    },
    {
      id: id(2), handle: "priv_user", nickname: "비공개유저", bio: "비밀", roles: ["cosplayer"],
      main_genres: ["블아"], region: "부산/경남", visibility: "members_only", onboarding_completed: true,
      bumped_at: today, board: "free", title: "회원 전용 글", content: "회원 전용", tags: [], created_at: today,
    },
    {
      id: id(3), handle: "pending_user", nickname: "미완료", bio: "", roles: ["cosplayer"],
      main_genres: [], region: "서울/수도권", visibility: "public", onboarding_completed: false,
      bumped_at: today, board: "free", title: "공개 글2", content: "내용2", tags: [], created_at: today,
    },
  ];
  const client = fixture(rows);
  const promos = await publicPromoList(client, 10);
  const posts = await publicCommunityList(client, 10);
  assert.deepEqual(promos.map((p) => p.handle), ["pub_user"]);
  assert.deepEqual(posts.map((p) => p.id), [id(1), id(3)]);
});
