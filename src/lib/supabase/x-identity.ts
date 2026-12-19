import type { SupabaseClient, User } from "@supabase/supabase-js";
import { normalizeSocialHandle, upgradeAvatarUrl } from "@/lib/security";

export interface SyncedXIdentity {
  verified: boolean;
  xHandle?: string;
}

/**
 * Inspects Supabase Auth's verified identities for the given user.
 * When an X/Twitter OAuth identity is linked, syncs `x_verified = true` and `x_handle`
 * into `public.users` so accounts created via Kakao/Google/Email earn the real X badge.
 */
export async function syncVerifiedXIdentity(
  supabase: SupabaseClient,
  user: User
): Promise<SyncedXIdentity> {
  const identities = user.identities ?? [];
  const xIdentity = identities.find(
    (item) => item.provider === "x" || item.provider === "twitter"
  );

  if (!xIdentity) {
    return { verified: false };
  }

  const data = (xIdentity.identity_data ?? {}) as Record<string, unknown>;

  const rawHandle =
    (typeof data.user_name === "string" && data.user_name) ||
    (typeof data.preferred_username === "string" && data.preferred_username) ||
    (typeof data.screen_name === "string" && data.screen_name) ||
    "";

  const xHandle = normalizeSocialHandle(rawHandle, "x");
  if (!xHandle) return { verified: false };
  const rawAvatar =
    (typeof data.avatar_url === "string" && data.avatar_url) ||
    (typeof data.picture === "string" && data.picture) ||
    undefined;
  const hiResAvatar = upgradeAvatarUrl(rawAvatar);

  const { data: existing, error: readError } = await supabase
    .from("users")
    .select("avatar_url, x_handle, x_verified")
    .eq("id", user.id)
    .maybeSingle();

  if (readError || !existing) return { verified: false };
  if (existing.x_verified === true && existing.x_handle === xHandle &&
      (existing.avatar_url || !hiResAvatar)) {
    return { verified: true, xHandle };
  }

  const patch: Record<string, unknown> = {
    x_verified: true,
    x_handle: xHandle,
  };
  if (hiResAvatar && !existing?.avatar_url) {
    patch.avatar_url = hiResAvatar;
  }

  const { data: saved, error } = await supabase.from("users")
    .update(patch).eq("id", user.id).select("id, x_verified, x_handle").single();
  if (error || saved?.id !== user.id || saved.x_verified !== true || saved.x_handle !== xHandle) {
    return { verified: false };
  }
  return { verified: true, xHandle };
}
