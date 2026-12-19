import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { createClient } from "@supabase/supabase-js";

const source = readFileSync(new URL("../src/lib/supabase/repository.ts", import.meta.url), "utf8")
  .replace('"@/lib/security"', JSON.stringify(new URL("../src/lib/security.ts", import.meta.url).href));
const { fetchProductionSnapshot, fetchThreadPage, sectionsFor } = await import(
  "data:text/javascript;base64," + Buffer.from(stripTypeScriptTypes(source)).toString("base64")
);

function fixture(responses = {}) {
  const queries = {};
  const client = createClient("https://example.invalid", "local-test", {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: async (url) => {
      const { pathname, searchParams } = new URL(url);
      const name = pathname.split("/").at(-1);
      queries[name] = Object.fromEntries(searchParams);
      const response = responses[name] ?? [];
      return Response.json(response, { status: Array.isArray(response) ? 200 : 403 });
    } },
  });
  return { client, queries };
}

const people = [
  { id: "a", handle: "owner", onboarding_completed: true },
  { id: "b", handle: "guest", onboarding_completed: false },
];

test("home avoids portfolio, post and request joins and only loads room metadata", async () => {
  const { client, queries } = fixture({ users: people, chat_rooms: [{ id:"room", participant_a:"b", participant_b:"a" }] });
  const view = await fetchProductionSnapshot(client, "b", "/");
  assert.deepEqual(view.users.map(u => u.handle), ["owner", "guest"]);
  assert.equal(view.chatRooms[0].partnerHandle, "owner");
  assert.equal(queries.chat_rooms.select, "*");
  assert.doesNotMatch(queries.users.select, /portfolio/);
  assert.equal(queries.community_posts, undefined);
  assert.equal(queries.client_requests, undefined);
  assert.equal(queries.community_comments, undefined);
});

test("anonymous viewers never receive a pending account in the profile list", async () => {
  const { client, queries } = fixture({ users: people });
  const view = await fetchProductionSnapshot(client, null, "/promo");
  assert.deepEqual(view.users.map(u => u.handle), ["owner"]);
  assert.match(queries.users.select, /user_portfolio_photos/);
  assert.equal(queries.chat_rooms, undefined);
  assert.equal(sectionsFor("/%40owner").rooms, true);
  assert.equal(sectionsFor("/events/ev-cw-345").teams, true);
});

test("failed reads remain distinct from empty results and do not hide posts", async () => {
  const { client, queries } = fixture({
    users: people, community_posts: [{ id: "post", author_id: "a", comment_count: 55 }],
    community_likes: { message: "unavailable" }, saved_items: { message: "unavailable" },
  });
  const view = await fetchProductionSnapshot(client, "a", "/community");
  assert.deepEqual(view.failed, ["likes", "saved"]);
  assert.equal(view.saved, null);
  assert.equal(view.communityPosts[0].hasMoreComments, true);
  assert.deepEqual(view.communityPosts[0].comments, []);
  assert.equal(queries.community_posts.select, "*");
  assert.equal(queries.team_posts, undefined);
});

test("chat preview fetches only the newest message for each room", async () => {
  const { client, queries } = fixture();
  await fetchProductionSnapshot(client, "a", "/chat");
  assert.equal(queries.chat_rooms["chat_messages.limit"], "1");
  assert.match(queries.chat_rooms["chat_messages.order"], /created_at.desc,id.desc/);
  assert.match(queries.chat_rooms.order, /^last_message_at.desc/);
});

test("thread cursors retain microseconds and tie-break by id in each direction", async () => {
  const cursor = { id: "ff00ff00-aaaa-bbbb-cccc-001122334455", sentAt: "2026-12-19T13:02:01.123456+00:00" };
  const rows = Array.from({ length: 51 }, (_, i) => ({ id: String(i), created_at: cursor.sentAt, body: "hello" }));
  const { client, queries } = fixture({ chat_messages: rows, community_comments: rows });
  const chat = await fetchThreadPage(client, "messages", "room", [], cursor);
  assert.equal(chat.messages.length, 50);
  assert.equal(chat.more, true);
  assert.equal(chat.messages[0].id, "49");
  assert.ok(queries.chat_messages.or.includes("created_at.lt." + cursor.sentAt));
  assert.ok(queries.chat_messages.or.includes("id.lt." + cursor.id));
  const post = await fetchThreadPage(client, "comments", "post", [], cursor);
  assert.equal(post.comments[0].id, "0");
  assert.equal(post.comments.length, 50);
  assert.ok(queries.community_comments.or.includes("id.gt." + cursor.id));
});
