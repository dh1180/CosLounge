import type { SupabaseClient } from "@supabase/supabase-js";
import type { CosUser } from "@/lib/types";

export type ProfileChange = "edit" | "import" | "onboarding";

export async function persistProfile(
  client: SupabaseClient,
  current: CosUser,
  next: CosUser,
  change: ProfileChange
) {
  const profile = {
    nickname: next.nickname,
    bio: next.bio,
    region: next.region,
    roles: next.roles,
    main_genres: next.mainGenres,
  };
  const settings = {
    handle: next.handle,
    age_group: next.ageGroup,
    // An unrelated edit must not publish a profile made private in another tab.
    ...(change === "onboarding" || next.visibility !== current.visibility
      ? { visibility: next.visibility } : {}),
  };

  if (change === "onboarding") {
    // Finish only a pending account. Do not rewrite social identities or preferences.
    const { data, error } = await client.from("users").update({
      ...profile,
      ...settings,
      onboarding_completed: true,
      agreed_terms_at: new Date().toISOString(),
    }).eq("id", current.id).eq("onboarding_completed", false).select("id").single();
    if (error) throw error;
    if (data?.id !== current.id) throw new Error("Profile not updated");
    return;
  }

  // Profile details and tendencies must commit together. Imports never write
  // account settings, even if the other tab changed them after the form opened.
  const { data, error } = await client.rpc("save_profile", {
    p_profile: {
      id: current.id,
      ...profile,
      ...(!current.xVerified ? { x_handle: next.xHandle ?? null } : {}),
      ...(change === "import"
        ? { bumped_at: new Date().toISOString() }
        : {
            ...settings,
            insta_handle: next.instaHandle ?? null,
            open_chat_url: next.openChatUrl ?? null,
          }),
    },
    p_tendency: {
      play_style: next.tendency.playStyle,
      social_tags: next.tendency.socialTags,
      avoid_notes: next.tendency.avoidNotes,
      headline: next.tendency.headline,
    },
  });
  if (error) throw error;
  if (data !== current.id) throw new Error("Profile not updated");
}
