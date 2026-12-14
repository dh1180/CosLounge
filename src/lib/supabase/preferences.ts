import type { SupabaseClient } from "@supabase/supabase-js";

export async function persistSavedItem(
  client: SupabaseClient,
  userId: string,
  key: string,
  removing: boolean
) {
  const items = client.from("saved_items");
  const { error } = removing
    ? await items.delete().eq("user_id", userId).eq("item_key", key)
    : await items.upsert(
        { user_id: userId, item_key: key },
        { onConflict: "user_id,item_key", ignoreDuplicates: true }
      );
  if (error) throw error;
}

export async function persistBlock(
  client: SupabaseClient,
  userId: string,
  targetId: string,
  blocked: boolean
) {
  const blocks = client.from("user_blocks");
  const { error } = blocked
    ? await blocks.upsert(
        { blocker_id: userId, blocked_id: targetId },
        { onConflict: "blocker_id,blocked_id", ignoreDuplicates: true }
      )
    : await blocks.delete().eq("blocker_id", userId).eq("blocked_id", targetId);
  if (error) throw error;
}
