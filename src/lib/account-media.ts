import type { SupabaseClient } from "@supabase/supabase-js";
import { DeleteObjectsCommand, ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";

const BATCH = 200;
const MAX_ATTEMPTS = 3;

export interface MediaStore {
  firstPage: () => Promise<string[]>;
  remove: (paths: string[]) => Promise<void>;
}

// Always read from offset zero. Deletes move later objects into the first page.
// Re-listing also catches partial successes and providers returning a silent no-op.
async function emptyStore(store: MediaStore) {
  let previous: string[] = [];
  let failures = 0;
  let unchanged = 0;
  while (true) {
    try {
      const page = await store.firstPage();
      if (!page.length) return;
      if (previous.length && previous.every((path) => page.includes(path))) {
        if (++unchanged >= MAX_ATTEMPTS) throw new Error("Media still present");
      } else {
        unchanged = 0;
      }
      previous = page;
      await store.remove(page);
      failures = 0;
    } catch (error) {
      if (++failures >= MAX_ATTEMPTS || unchanged >= MAX_ATTEMPTS) throw error;
      // A failed or timed-out delete may already have removed some objects.
      // Only retry files the provider still reports.
      await new Promise(resolve => setTimeout(resolve, 80 * failures));
    }
  }
}

export async function deleteAccountAndMedia(
  stores: MediaStore[],
  deleteAccount: () => Promise<void>
) {
  for (const store of stores) await emptyStore(store);
  for (const store of stores) {
    if ((await store.firstPage()).length > 0) throw new Error("New media during removal");
  }
  await deleteAccount();
}

export function supabaseMediaStore(admin: SupabaseClient, userId: string): MediaStore {
  const bucket = admin.storage.from("coslounge-media");
  const root = `uploads/${userId}`;
  async function list(prefix: string): Promise<string[]> {
    const { data, error } = await bucket.list(prefix, {
      limit: BATCH, offset: 0, sortBy: { column: "name", order: "asc" },
    });
    if (error || !Array.isArray(data)) throw error ?? new Error("Storage list failed");
    const paths: string[] = [];
    const folders: string[] = [];
    for (const item of data) {
      if (!item.name || item.name === "." || item.name === ".." || /[\\/]/.test(item.name)) {
        throw new Error("Unexpected storage path");
      }
      const path = `${prefix}/${item.name}`;
      (item.id === null ? folders : paths).push(path);
    }
    if (paths.length) return paths;
    for (const folder of folders) {
      const nested = await list(folder);
      if (nested.length) return nested;
    }
    return [];
  }
  return {
    firstPage: () => list(root),
    async remove(paths) {
      const { error } = await bucket.remove(paths);
      if (error) throw error;
    },
  };
}

export function r2MediaStore(userId: string): MediaStore | undefined {
  const account = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const Bucket = process.env.R2_BUCKET_NAME?.trim();
  if (!account && !accessKeyId && !secretAccessKey && !Bucket && !process.env.R2_PUBLIC_URL?.trim()) {
    return undefined;
  }
  if (!account || !accessKeyId || !secretAccessKey || !Bucket) {
    throw new Error("R2 media settings incomplete");
  }
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${account}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
  const Prefix = `uploads/${userId}/`;
  return {
    async firstPage() {
      const page = await client.send(new ListObjectsV2Command({ Bucket, Prefix, MaxKeys: BATCH }));
      if (!page.Contents?.length && (page.IsTruncated || page.KeyCount)) {
        throw new Error("Incomplete R2 list");
      }
      return (page.Contents ?? []).map(({ Key }) => {
        if (!Key?.startsWith(Prefix)) throw new Error("Unexpected R2 path");
        return Key;
      });
    },
    async remove(paths) {
      const result = await client.send(new DeleteObjectsCommand({
        Bucket, Delete: { Objects: paths.map(Key => ({ Key })) },
      }));
      if (result.Errors?.length) throw new Error("R2 removal incomplete");
    },
  };
}
