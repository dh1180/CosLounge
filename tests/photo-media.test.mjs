import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { imageFileError, MAX_UPLOAD_BYTES, readCropFile } from "../src/lib/media-limits.ts";
import { persistPortfolio, persistProfileImage } from "../src/lib/supabase/photo-writes.ts";

// Resolve the app's extensionless TS import in Node's native test runner.
const hooks = registerHooks({
  resolve(specifier, context, resolve) {
    return resolve(specifier === "./media-limits" ? "./media-limits.ts" : specifier, context);
  },
});
const { uploadMediaImage } = await import("../src/lib/media-upload.ts");
hooks.deregister();

const file = (size, type = "image/png") => new File([new Uint8Array(size)], "photo.png", { type });
const sample = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB";
const savedUrl = "https://cdn.example.test/images/1.png";

test("an empty, unsupported or oversized image can be reselected without reading it", () => {
  assert.equal(MAX_UPLOAD_BYTES, 5 * 1024 * 1024);
  assert.equal(imageFileError(file(MAX_UPLOAD_BYTES)), null);
  for (const bad of [file(0), file(MAX_UPLOAD_BYTES + 1), file(32, "image/svg+xml")]) {
    const input = { files: [bad], value: "photo.png" };
    const errors = [];
    readCropFile(input, assert.fail, message => errors.push(message));
    assert.equal(input.value, "");
    assert.equal(errors.length, 1);
    assert.ok(errors[0]);
  }
});

test("upload accepts 5 MiB and only returns a valid HTTP image URL", async t => {
  const localFetch = globalThis.fetch;
  let count = 0;
  t.mock.method(globalThis, "fetch", async (path, init) => {
    if (path === sample) return localFetch(path);
    assert.equal(path, "/api/upload");
    assert.equal(init.body.get("folder"), "community");
    if (!count++) assert.equal(init.body.get("file").size, MAX_UPLOAD_BYTES);
    return Response.json({ url: savedUrl });
  });
  assert.equal(await uploadMediaImage(file(MAX_UPLOAD_BYTES), "community"), savedUrl);
  assert.equal(await uploadMediaImage(sample, "community"), savedUrl);
  assert.equal(await uploadMediaImage(savedUrl, "community"), savedUrl);
  assert.equal(await uploadMediaImage("/images/default.webp", "covers"), "/images/default.webp");
  await assert.rejects(uploadMediaImage(file(MAX_UPLOAD_BYTES + 1), "community"), /5MB/);
  await assert.rejects(uploadMediaImage("data:text/plain;base64,aGk=", "community"));
  assert.equal(count, 2);
});

test("413, 502, malformed successes, local fallback and network failures never return inline data", async t => {
  const localFetch = globalThis.fetch;
  let reply;
  t.mock.method(globalThis, "fetch", async path => {
    if (path === sample) return localFetch(path);
    assert.equal(path, "/api/upload");
    if (!reply) throw new Error("offline");
    return reply;
  });
  for (reply of [
    new Response(null, { status: 413 }), new Response(null, { status: 502 }),
    new Response("oops"), Response.json({ mode: "local", fallback: true }),
    Response.json({ url: sample }), Response.json({ url: "http-bad" }), null,
  ]) {
    await assert.rejects(uploadMediaImage(sample, "portfolio"));
  }
});

function photoStore(receipt, first = -4) {
  const calls = [];
  const client = {
    calls,
    from(table) { calls.push(["from", table]); return client; },
    async maybeSingle() { return { data: { sort_order: first }, error: null }; },
    async single() { return receipt; },
  };
  for (const method of ["select", "eq", "order", "limit", "update", "upsert", "delete"]) {
    client[method] = (...args) => { calls.push([method, ...args]); return client; };
  }
  return client;
}

test("a portfolio retry reuses its id and pinning changes just the chosen row", async () => {
  const store = photoStore({ data: { id: "p" }, error: null });
  const change = { type: "add", url: savedUrl, details: { title: "테스트", genre: "작품", caption: "" } };
  await persistPortfolio(store, "me", "p", change);
  await persistPortfolio(store, "me", "p", change);
  const inserts = store.calls.filter(([kind]) => kind === "upsert");
  assert.equal(inserts.length, 2);
  assert.deepEqual(inserts[0], inserts[1]);
  assert.deepEqual(inserts[0][1], { id: "p", user_id: "me", ...change.details, image_url: savedUrl, sort_order: -5 });
  await persistPortfolio(store, "me", "p", { type: "pin" });
  assert.deepEqual(store.calls.filter(([kind]) => kind === "update"), [["update", { sort_order: -5 }]]);
  assert.deepEqual(store.calls.slice(-3), [["eq", "id", "p"], ["eq", "user_id", "me"], ["select", "id"]]);
});

test("missing, unrelated or failed write receipts cannot count as a successful photo edit", async () => {
  for (const receipt of [{ data: null }, { data: { id: "other" } }, { error: new Error("write failed") }]) {
    const store = photoStore(receipt);
    await assert.rejects(persistProfileImage(store, "me", "avatar_url", savedUrl));
    await assert.rejects(persistProfileImage(store, "me", "cover_url", savedUrl));
    await assert.rejects(persistPortfolio(store, "me", "p", { type: "edit", details: { title: "변경" } }));
    await assert.rejects(persistPortfolio(store, "me", "p", { type: "remove" }));
  }
});
