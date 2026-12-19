import { test } from "node:test";
import assert from "node:assert/strict";
import { S3Client } from "@aws-sdk/client-s3";
import { deleteAccountAndMedia, r2MediaStore, supabaseMediaStore } from "../src/lib/account-media.ts";

function fixture(count) {
  const root = "uploads/self/";
  const files = new Set(Array.from({ length: count }, (_, i) => root + "community/" + i + ".jpg"));
  const bucket = {
    async list(prefix, options) {
      assert.equal(options.offset, 0);
      assert.equal(options.limit, 200);
      const entries = new Map();
      for (const file of files) {
        if (!file.startsWith(prefix + "/")) continue;
        const [name, nested] = file.slice(prefix.length + 1).split("/");
        entries.set(name, { name, id: nested ? null : file });
      }
      return { data: [...entries.values()].slice(0, options.limit), error: null };
    },
    async remove(paths) {
      assert.ok(paths.length <= 200);
      paths.forEach(path => files.delete(path));
      return { error: null };
    },
  };
  const client = { storage: { from: () => bucket } };
  return { files, bucket, store: supabaseMediaStore(client, "self") };
}

for (const count of [0, 1, 200, 201, 602]) {
  test(`실제 삭제 요청 전 업로드 ${count}개의 삭제 결과를 확인한다`, async () => {
    const { files, store } = fixture(count);
    files.add("uploads/other/community/test.jpg");
    let deleted = false;
    await deleteAccountAndMedia([store], async () => {
      assert.deepEqual([...files], ["uploads/other/community/test.jpg"]);
      deleted = true;
    });
    assert.equal(deleted, true);
  });
}

test("하위 폴더와 일부만 삭제된 페이지도 다시 확인하고 재시도한다", async () => {
  const { files, bucket, store } = fixture(201);
  files.add("uploads/self/covers/subfolder/a.jpg");
  let calls = 0;
  const remove = bucket.remove;
  bucket.remove = async (paths) => {
    calls++;
    if (calls === 1) return remove(paths.slice(0, 1));
    if (calls === 2) return { error: new Error("offline") };
    return remove(paths);
  };
  await deleteAccountAndMedia([store], async () => assert.equal(files.size, 0));
  assert.ok(calls >= 4);
});

for (const failure of ["list", "remove", "noop"]) {
  test(`실패(${failure})가 반복되면 탈퇴를 막고 다음 요청에서 재처리한다`, async () => {
    const { files, bucket, store } = fixture(1);
    const originals = { ...bucket };
    if (failure === "list") bucket.list = async () => ({ data: null, error: new Error("offline") });
    if (failure === "remove") bucket.remove = async () => ({ error: new Error("offline") });
    if (failure === "noop") bucket.remove = async () => ({ error: null });
    let deletions = 0;
    const run = () => deleteAccountAndMedia([store], async () => { deletions++; });
    await assert.rejects(run);
    assert.equal(deletions, 0);
    assert.equal(files.size, 1);
    Object.assign(bucket, originals);
    await run();
    assert.equal(deletions, 1);
    assert.equal(files.size, 0);
  });
}

test("두 번째 저장소 처리 중 새 파일이 생기면 계정 삭제를 보류한다", async () => {
  const a = fixture(1);
  const b = fixture(1);
  const remove = b.bucket.remove;
  b.bucket.remove = async paths => {
    a.files.add("uploads/self/avatars/new.jpg");
    return remove(paths);
  };
  let deleted = false;
  await assert.rejects(deleteAccountAndMedia([a.store, b.store], async () => { deleted = true; }));
  assert.equal(deleted, false);
  await deleteAccountAndMedia([a.store, b.store], async () => { deleted = true; });
  assert.equal(deleted, true);
});

test("계정 삭제 실패를 무시하지 않고 파일 0개에서 재시도할 수 있다", async () => {
  const { files, store } = fixture(2);
  await assert.rejects(deleteAccountAndMedia([store], async () => { throw new Error("auth"); }));
  assert.equal(files.size, 0);
  await deleteAccountAndMedia([store], async () => {});
});

test("R2에서 201개 파일과 개별 삭제 오류를 재확인하고 내 경로만 처리한다", async (t) => {
  const root = "uploads/self/";
  const objects = new Set(Array.from({ length: 201 }, (_, i) => root + "community/" + i));
  let first = true;
  t.mock.method(S3Client.prototype, "send", async (command) => {
    const { Prefix, MaxKeys, Delete } = command.input;
    if (!Delete) {
      assert.equal(Prefix, root);
      const Contents = [...objects].slice(0, MaxKeys).map(Key => ({ Key }));
      return { Contents, KeyCount: Contents.length, IsTruncated: objects.size > MaxKeys };
    }
    const keys = Delete.Objects.map(({ Key }) => Key);
    if (first) {
      first = false;
      keys.slice(1).forEach(key => objects.delete(key));
      return { Errors: [{ Key: keys[0] }] };
    }
    keys.forEach(key => objects.delete(key));
    return {};
  });
  const env = [ "R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET_NAME" ];
  for (const key of env) {
    const before = process.env[key];
    process.env[key] = "test";
    t.after(() => {
      if (before === undefined) delete process.env[key];
      else process.env[key] = before;
    });
  }
  await deleteAccountAndMedia([r2MediaStore("self")], async () => assert.equal(objects.size, 0));
});
