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
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;

  const rawHandle =
    (typeof data.user_name === "string" && data.user_name) ||
    (typeof data.preferred_username === "string" && data.preferred_username) ||
    (typeof meta.user_name === "string" && meta.user_name) ||
    (typeof meta.preferred_username === "string" && meta.preferred_username) ||
    "";

  const xHandle = normalizeSocialHandle(rawHandle, "x");
  const rawAvatar =
    (typeof data.avatar_url === "string" && data.avatar_url) ||
    (typeof data.picture === "string" && data.picture) ||
    undefined;
  const hiResAvatar = upgradeAvatarUrl(rawAvatar);

  const { data: existing } = await supabase
    .from("users")
    .select("avatar_url, x_handle, x_verified")
    .eq("id", user.id)
    .maybeSingle();

  const patch: Record<string, unknown> = {
    x_verified: true,
  };
  if (xHandle) {
    patch.x_handle = xHandle;
  }
  if (hiResAvatar && !existing?.avatar_url) {
    patch.avatar_url = hiResAvatar;
  }

  await supabase.from("users").update(patch).eq("id", user.id);

  return {
    verified: true,
    xHandle: xHandle ?? existing?.x_handle ?? undefined,
  };
}
