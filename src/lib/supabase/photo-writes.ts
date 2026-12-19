import type { SupabaseClient } from "@supabase/supabase-js";

type Details = { title: string; genre: string; caption: string };
type Change =
  | { type: "add"; details: Details; url: string }
  | { type: "edit"; details: Details }
  | { type: "remove" }
  | { type: "pin" };

export async function persistProfileImage(
  client: SupabaseClient, uid: string, field: "avatar_url" | "cover_url", url: string | null
) {
  const { error, data } = await client.from("users").update({ [field]: url })
    .eq("id", uid).select("id").single();
  if (error || data?.id !== uid) throw error ?? new Error("Profile image not saved");
}

export async function persistPortfolio(
  client: SupabaseClient, uid: string, id: string, change: Change
) {
  const photos = () => client.from("user_portfolio_photos");
  // Only the chosen row changes. A failed pin cannot reorder half the portfolio.
  let order = 0;
  if (change.type === "add" || change.type === "pin") {
    const { data, error } = await photos().select("sort_order").eq("user_id", uid)
      .order("sort_order", { ascending: true }).limit(1).maybeSingle();
    if (error) throw error;
    order = (data?.sort_order ?? 1) - 1;
  }
  const query = change.type === "add"
    ? photos().upsert({ id, user_id: uid, ...change.details, image_url: change.url, sort_order: order }, { onConflict: "id" })
    : (change.type === "remove" ? photos().delete()
      : photos().update(change.type === "pin" ? { sort_order: order } : change.details))
      .eq("id", id).eq("user_id", uid);
  const { error, data } = await query.select("id").single();
  if (error || data?.id !== id) throw error ?? new Error("Portfolio change not saved");
}
