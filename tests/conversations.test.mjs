import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";
import {
  addMessage, changedReaction, chatMessage, COMMENT_LIMIT, communityHref, mergeRooms,
  mentionParts, MESSAGE_LIMIT, reactionQueue, remaining, selectedRoom, threadView,
} from "../src/lib/conversations.ts";
import { insertOnce, persistReaction, sendApplication } from "../src/lib/supabase/conversation-writes.ts";

test("mentions preserve text and skip email, URLs, and incomplete or overlong handles", () => {
  const text = "@Coser_01님, (@alice) mail@example.com https://example.org/@test @ab @123456789012345678901 @@bob";
  const parts = mentionParts(text);
  assert.equal(parts.map(part => part.text).join(""), text);
  assert.deepEqual(parts.flatMap(part => part.handle ?? []), ["Coser_01", "alice"]);
});

test("an inaccessible chat link cannot silently send to the first available room", () => {
  const rooms = [{ id: "new" }, { id: "draft" }];
  assert.equal(selectedRoom(rooms, "blocked", "draft"), undefined);
  assert.equal(selectedRoom(rooms, "", null), undefined);
  assert.equal(selectedRoom(rooms, "new", "draft"), rooms[0]);
  assert.equal(selectedRoom(rooms, null, "draft"), rooms[1]);
  assert.equal(selectedRoom(rooms, null, null), rooms[0]);
});

function database(...responses) {
  const calls = [];
  const client = createClient("https://example.invalid", "test", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (url, init) => {
        calls.push({ url: new URL(url), method: init.method, body: init.body && JSON.parse(init.body) });
        const [status, data] = responses.shift();
        return new Response(JSON.stringify(data), { status });
      },
    },
  });
  return { calls, client };
}

test("comments and messages match Postgres character limits including emoji and line breaks", () => {
  for (const limit of [COMMENT_LIMIT, MESSAGE_LIMIT]) {
    const text = "한".repeat(limit - 2) + "\n🩵";
    assert.equal(remaining(text, limit), 0);
    assert.equal(remaining("  " + text + "!", limit), -1);
  }
});

test("photo attachments do not change any of the four chosen boards", async () => {
  for (const board of ["free", "review", "tips", "gallery"]) {
    for (const image_urls of [[], ["https://images.invalid/a.webp"]]) {
      const { client, calls } = database([201, { id: "post", image_urls }]);
      const result = await insertOnce(client, "community_posts", { id: "post", author_id: "me", board, image_urls });
      assert.equal(calls[0].body.board, board);
      assert.deepEqual(result.image_urls, image_urls);
    }
  }
});

test("a rejected insert never resolves as a saved draft or chat message", async () => {
  for (const table of ["community_posts", "community_comments", "chat_messages"]) {
    const { client } = database([403, { message: "rejected" }]);
    await assert.rejects(insertOnce(client, table, { id: "same-id", author_id: "me", sender_id: "me" }),
      { message: "rejected" });
  }
});

test("a lost receipt can be recovered only by id and current author", async () => {
  const { client, calls } = database([409, { code: "23505", message: "duplicate" }], [200, { id: "original" }]);
  const receipt = await insertOnce(client, "community_posts", { id: "original", author_id: "me" });
  assert.equal(receipt.id, "original");
  assert.deepEqual(calls.map(c => c.method), ["POST", "GET"]);
  assert.equal(calls[1].url.searchParams.get("author_id"), "eq.me");
  assert.equal(calls[1].url.searchParams.get("id"), "eq.original");
});

test("an application is one atomic RPC for both new and existing rooms, with a stable retry id", async () => {
  const { client, calls } = database(
    [403, { message: "room rejected" }], [403, { message: "message rejected" }],
    [200, { room_id: "room", created_at: "2026-12-19T00:00:00Z" }]
  );
  const send = () => sendApplication(client, "message", "partner", "hello", {
    contextType: "team", contextTitle: "group", contextLink: "/team/123",
  });
  await assert.rejects(send(), { message: "room rejected" });
  await assert.rejects(send(), { message: "message rejected" });
  assert.equal((await send()).roomId, "room");
  assert.equal(calls.length, 3);
  for (const call of calls) {
    assert.equal(call.url.pathname, "/rest/v1/rpc/send_application");
    assert.equal(call.body.p_message_id, "message");
    assert.equal(call.body.p_partner_id, "partner");
  }
});

test("first message, own receipt echo and stale reconnect preserve one ordered thread", () => {
  const older = "2026-12-19T01:00:00Z";
  const newer = "2026-12-19T02:00:00Z";
  const latest = "2026-12-19T03:00:00Z";
  const msg1 = chatMessage("1", "alice", "a", older);
  const msg2 = chatMessage("2", "me", "b", latest);
  const roomA = { id: "a", lastMessageAt: older, messages: [msg1], reviewedByMe: true };
  const roomB = { id: "b", lastMessageAt: newer, messages: [] };
  let rooms = mergeRooms([roomB], [roomA]);
  assert.deepEqual(rooms.map(r => r.id), ["b", "a"]);
  rooms = addMessage(addMessage(rooms, "a", msg2), "a", msg2);
  rooms = mergeRooms(rooms, [{ ...roomA, reviewedByMe: false }]);
  assert.deepEqual(rooms.map(r => r.id), ["a", "b"]);
  assert.deepEqual(rooms[0].messages.map(m => m.id), ["1", "2"]);
  assert.equal(rooms[0].reviewedByMe, true);
  assert.equal(rooms[0].lastMessageAt, latest);
});

test("rapid clicks serialize the last intent without relying on React updater timing", async () => {
  const queue = reactionQueue();
  const deferredUpdates = [];
  const { client, calls } = database([201, {}], [200, {}]);
  const toggle = () => queue("post:like", false,
    desired => deferredUpdates.push(post => changedReaction(post, "like", desired)),
    desired => persistReaction(client, "me", "post", "like", desired));
  await Promise.all([toggle(), toggle()]);
  assert.deepEqual(calls.map(c => c.method), ["POST", "DELETE"]);
  assert.deepEqual(deferredUpdates.reduce((post, apply) => apply(post), { likeCount: 2 }),
    { likeCount: 2, likedByMe: false });
});

test("a failed repost restores the last confirmed state", async () => {
  const queue = reactionQueue();
  let post = { repostedByMe: false, repostCount: 2 };
  const { client } = database([403, { message: "rejected" }]);
  await assert.rejects(queue("post:repost", false,
    desired => { post = changedReaction(post, "repost", desired); },
    desired => persistReaction(client, "me", "post", "repost", desired)));
  assert.deepEqual(post, { repostedByMe: false, repostCount: 2 });
});

test("feed and saved list count the same visible comments, and only public posts get a detail URL", () => {
  const post = { id: "abc", visibility: "public", comments: [{ authorHandle: "hidden" }, { authorHandle: "visible" }] };
  const thread = threadView(post, (handle) => handle === "hidden");
  assert.equal(thread.count, 1);
  assert.deepEqual(thread.comments, [{ authorHandle: "visible" }]);
  assert.equal(communityHref(post), "/community/post/abc");
  assert.equal(communityHref({ ...post, visibility: "members_only" }), "/community#abc");
});
