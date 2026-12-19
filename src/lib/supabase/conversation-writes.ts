import type { SupabaseClient } from "@supabase/supabase-js";

type Channel = "community_posts" | "community_comments" | "chat_messages";
type Receipt = { id: string; image_urls?: string[]; image_url?: string; created_at?: string };

// A network error may hide a committed insert. Only treat a duplicate as success
// when we can read our own original row, with its original media URLs/timestamp.
export async function insertOnce(
  client: SupabaseClient, table: Channel, row: { id: string } & Record<string, unknown>
) {
  const fields: string = table === "community_posts" ? "id,image_urls" :
    table === "chat_messages" ? "id,image_url,created_at" : "id";
  const owner = table === "chat_messages" ? "sender_id" : "author_id";
  let result = await client.from(table).insert(row).select(fields).single<Receipt>();
  if (result.error?.code === "23505") {
    result = await client.from(table).select(fields).eq("id", row.id).eq(owner, row[owner]).single<Receipt>();
  }
  if (result.error || result.data?.id !== row.id) throw result.error ?? new Error("Missing receipt");
  return result.data;
}

export async function sendApplication(
  client: SupabaseClient, messageId: string, partnerId: string, body: string,
  target: { contextType: string; contextTitle: string; contextLink: string; openChatUrl?: string }
) {
  const { data, error } = await client.rpc("send_application", {
    p_room_id: crypto.randomUUID(), p_message_id: messageId,
    p_partner_id: partnerId, p_body: body, p_context_type: target.contextType,
    p_context_title: target.contextTitle, p_context_link: target.contextLink,
    p_open_chat_url: target.openChatUrl ?? null,
  });
  if (error || !data?.room_id || !data.created_at) throw error ?? new Error("Missing receipt");
  return { roomId: data.room_id as string, sentAt: data.created_at as string };
}

export async function persistReaction(
  client: SupabaseClient, uid: string, postId: string, kind: "like" | "repost", desired: boolean
) {
  const table = client.from(kind === "like" ? "community_likes" : "community_reposts");
  const { error } = desired
    ? await table.upsert({ post_id: postId, user_id: uid }, { ignoreDuplicates: true, onConflict: "post_id,user_id" })
    : await table.delete().eq("post_id", postId).eq("user_id", uid);
  if (error) throw error;
}
