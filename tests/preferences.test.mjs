import test from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { persistSavedItem, persistBlock } from "../src/lib/supabase/preferences.ts";

function mockDb(status = 201) {
  const requests = [];
  const client = createClient("https://example.invalid", "test", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (url, init) => {
        requests.push({ url: new URL(url), ...init });
        return new Response(status === 201 ? "" : '{"message":"rejected"}', { status });
      },
    },
  });
  return { requests, client };
}

test("saving and removing an event sends both requests under the current account", async () => {
  const { requests, client } = mockDb();
  await persistSavedItem(client, "me", "event:cw", false);
  await persistSavedItem(client, "me", "event:cw", true);
  assert.deepEqual(requests.map(req => req.method), ["POST", "DELETE"]);
  const [save, remove] = requests;
  assert.equal(save.url.pathname, "/rest/v1/saved_items");
  assert.deepEqual(JSON.parse(save.body), { user_id: "me", item_key: "event:cw" });
  assert.match(new Headers(save.headers).get("prefer"), /resolution=ignore-duplicates/);
  assert.equal(remove.url.searchParams.get("user_id"), "eq.me");
  assert.equal(remove.url.searchParams.get("item_key"), "eq.event:cw");
});

test("block and unblock target only this pair of accounts", async () => {
  const { requests, client } = mockDb();
  await persistBlock(client, "me", "them", true);
  await persistBlock(client, "me", "them", false);
  assert.deepEqual(requests.map(req => req.method), ["POST", "DELETE"]);
  const [block, unblock] = requests;
  assert.equal(block.url.pathname, "/rest/v1/user_blocks");
  assert.deepEqual(JSON.parse(block.body), { blocker_id: "me", blocked_id: "them" });
  assert.equal(unblock.url.searchParams.get("blocker_id"), "eq.me");
  assert.equal(unblock.url.searchParams.get("blocked_id"), "eq.them");
});

test("a database rejection never resolves as a successful save or block", async () => {
  const { client } = mockDb(403);
  await assert.rejects(persistSavedItem(client, "me", "post:abc", false), { message: "rejected" });
  await assert.rejects(persistBlock(client, "me", "them", true), { message: "rejected" });
});
