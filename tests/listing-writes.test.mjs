import assert from "node:assert/strict";
import test from "node:test";
import { persistClientRequest, persistProProfile, persistTeamPost } from "../src/lib/supabase/listings.ts";

const team = {
  id: "t", title: "original", sourceXId: "2119953340931182925",
  slots: [
    { id: "s1", characterName: "A", roleType: "cosplayer", status: "filled", matchedHandle: "alice" },
    { id: "s2", characterName: "B", roleType: "photographer", status: "open" },
  ],
};

test("title edits and slots use one write with original slot IDs and matching", async () => {
  const calls = [];
  const client = { rpc: async (name, payload) => {
    calls.push({name, payload});
    return {data: "t"};
  }};
  await persistTeamPost(client, "owner", { ...team, title: "edited" }, team);
  assert.equal(calls.length, 1);
  const { name, payload } = calls[0];
  assert.equal(name, "save_team_post");
  assert.equal(payload.p_post.author_id, "owner");
  assert.equal(payload.p_post.title, "edited");
  assert.equal(payload.p_create, false);
  assert.deepEqual(payload.p_slots, payload.p_previous_slots);
  assert.deepEqual(payload.p_slots.map(s => [s.id, s.status, s.matched_handle]),
    [["s1", "filled", "alice"], ["s2", "open", null]]);
  await persistTeamPost(client, "owner", team);
  assert.equal(calls[1].payload.p_post.source_x_id, team.sourceXId);
  assert.equal(calls[1].payload.p_create, true);
  assert.equal(calls[1].payload.p_previous_slots, null);
});

test("listings require confirmed IDs, propagating rejected writes and stale edits", async () => {
  for (const result of [{ error: { code: "40001" } }, { data: null }, { data: "unrelated" }]) {
    const client = { rpc: async () => result };
    await assert.rejects(persistTeamPost(client, "owner", team, team));
    await assert.rejects(persistTeamPost(client, "owner", team));
    await assert.rejects(persistProProfile(client, "owner", {id:"pro"}, {}));
  }
});

test("worker registration keeps nickname separate and requires one confirmed write", async () => {
  const calls = [];
  const client = { rpc: async (name, payload) => {
    calls.push({ name, payload });
    return {data: "pro"};
  }};
  const profile = {id:"pro", shopName:"별빛", category:"photo"};
  await persistProProfile(client, "owner", profile, {});
  assert.equal(calls.length, 1);
  assert.equal(calls[0].name, "register_pro_profile");
  assert.equal(calls[0].payload.p_profile.shop_name, "별빛");
  assert.equal(calls[0].payload.p_profile.user_id, "owner");
  assert.equal(calls[0].payload.p_profile.nickname, undefined);
});

test("worker pause is independent of visibility and accepts no missing row", async () => {
  const query = {
    from() { return this; }, update(fields) { this.fields = fields; return this; },
    eq() { return this; }, select() { return this; }, single() { return {data: this.row}; },
  };
  const profile = {id: "pro", shopName: "별빛", visibility: "members_only", paused: true};
  await assert.rejects(persistProProfile(query, "owner", profile));
  query.row = {id: "pro"};
  await persistProProfile(query, "owner", profile);
  assert.equal(query.fields.paused, true);
  assert.equal(query.fields.shop_name, "별빛");
  assert.equal(query.fields.visibility, "members_only");
});

test("client requests confirm owner-scoped writes and distinguish event removal from status-only changes", async () => {
  const query = {
    from(table) { assert.equal(table, "client_requests"); this.filters = {}; return this; },
    insert(value) { this.value = value; return this; },
    update(value) { this.value = value; return this; },
    delete() { return this; },
    eq(key, value) { this.filters[key] = value; return this; },
    select() { return this; },
    single() { return this.response; },
  };
  const request = { id: "r1", category: "photo", title: "test", eventId: "cw", status: "open" };
  const write = change => persistClientRequest(query, "owner", change);
  const create = {action: "create", request};
  const close = {action: "edit", id: "r1", patch: { status: "closed" }};
  const remove = {action: "delete", id: "r1"};
  for (const change of [create, close, remove]) {
    query.response = { error: new Error("offline") };
    await assert.rejects(write(change), /offline/);
    query.response = { data: null };
    await assert.rejects(write(change), /Missing client request/);
  }
  query.response = {data: { id: "r1" }};
  await write(create);
  assert.equal(query.value.author_id, "owner");
  assert.equal(query.value.event_slug, "cw");
  await write(close);
  assert.deepEqual(query.value, {status: "closed"});
  assert.deepEqual(query.filters, {id: "r1", author_id: "owner"});
  await write({action: "edit", id: "r1", patch: {eventId: undefined}});
  assert.deepEqual(query.value, {event_slug: null});
  await write(remove);
  assert.deepEqual(query.filters, {id: "r1", author_id: "owner"});
});
