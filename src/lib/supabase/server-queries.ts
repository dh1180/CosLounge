import { cache } from "react";
import { koreaDate } from "@/lib/events-data";
import { upgradeAvatarUrl } from "@/lib/security";
import { createAdminSupabaseClient, createPublicSupabaseClient } from "@/lib/supabase/server";
import {
  publicCommunityList,
  publicCommunityPost,
  publicProfile,
  publicPromoList,
  publicSitemap,
  publicTeam,
} from "@/lib/supabase/public-content";
import type { CosUser, ActivityRole, TeamPost, VisibilityMode } from "@/lib/types";

export const getPublicTeamPostForSeo = cache(async (
  id: string
): Promise<TeamPost | null> => {
  const supabase = createPublicSupabaseClient();
  if (supabase) {
    const data = await publicTeam(supabase, id, koreaDate());

    if (!data) return null;

    return {
      id: data.id,
      authorHandle: "",
      eventId: data.event_slug ?? undefined,
      title: data.title,
      genre: data.genre,
      purpose: data.purpose,
      targetDate: data.target_date,
      region: data.region,
      ageLimit: data.age_limit,
      description: data.description,
      coverImage: data.cover_image ?? undefined,
      visibility: data.visibility as VisibilityMode,
      bannerGradient: data.banner_gradient || "",
      createdAt: data.updated_at || data.created_at,
      slots: (data.team_slots ?? []).map(
        (s: {
          id: string;
          character_name: string;
          role_type: "cosplayer" | "photographer" | "supporter";
          status: "open" | "pending" | "filled";
        }) => ({
          id: s.id,
          characterName: s.character_name,
          roleType: s.role_type,
          status: s.status,
        })
      ),
    };
  }

  return null;
});

export const getPublicUserForSeo = cache(async (
  rawHandle: string
): Promise<CosUser | null> => {
  const cleanHandle = rawHandle.replace(/^@/, "");
  const supabase = createPublicSupabaseClient();

  if (supabase) {
    const data = await publicProfile(supabase, cleanHandle);

    if (!data) return null;

    return {
      id: data.id,
      handle: data.handle,
      nickname: data.nickname,
      avatarUrl: upgradeAvatarUrl(data.avatar_url),
      coverUrl: data.cover_url ?? undefined,
      avatarGradient: data.avatar_gradient || "",
      avatarEmoji: data.avatar_emoji || "✨",
      bio: data.bio || "",
      roles: (data.roles as ActivityRole[]) || ["cosplayer"],
      mainGenres: data.main_genres || [],
      region: data.region || "서울/수도권",
      ageGroup: data.age_group || "adult",
      xHandle: data.x_handle ?? undefined,
      xVerified: Boolean(data.x_verified),
      instaHandle: data.insta_handle ?? undefined,
      mannerTemp: Number(data.manner_temp ?? 36.5),
      mannerBadges: [],
      visibility: data.visibility as VisibilityMode,
      bumpedAt: data.updated_at || data.bumped_at,
      tendency: {
        playStyle: "즐코·퀄코 밸런스",
        socialTags: [],
        avoidNotes: "",
        headline: data.bio || "",
      },
      showcasePhotos: [],
    };
  }

  return null;
});

export const getPublicCommunityPostForSeo = cache(async (id: string) => {
  const supabase = createPublicSupabaseClient();
  return supabase ? publicCommunityPost(supabase, id) : null;
});

export async function listPublicSitemapEntries() {
  const supabase = createPublicSupabaseClient();
  return supabase ? publicSitemap(supabase, koreaDate()) : { teams: [], profiles: [], community: [] };
}

export async function listPublicPromoForSeo(limit = 12) {
  const supabase = createPublicSupabaseClient();
  return supabase ? publicPromoList(supabase, limit) : [];
}

export async function listPublicCommunityForSeo(limit = 12) {
  const supabase = createPublicSupabaseClient();
  return supabase ? publicCommunityList(supabase, limit) : [];
}

const UUID_RE = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;
const HANDLE_RE = /^[a-zA-Z0-9_]{3,20}$/;

/**
 * Returns false only when we can confirm the handle does not exist at all
 * (so genuinely missing URLs return true HTTP 404 while members_only profiles still render their lock screen).
 */
export const checkProfileExistsForNotFound = cache(async (rawHandle: string): Promise<boolean> => {
  const cleanHandle = rawHandle.replace(/^@/, "");
  if (!HANDLE_RE.test(cleanHandle)) return false;

  const publicClient = createPublicSupabaseClient();
  if (!publicClient) return true; // demo mode

  const adminClient = createAdminSupabaseClient();
  if (!adminClient) return true; // fail-open when secret key is unavailable

  const { data, error } = await adminClient
    .from("users")
    .select("id")
    .eq("onboarding_completed", true)
    .ilike("handle", cleanHandle.replace(/_/g, "\\_"))
    .maybeSingle();

  if (error) return true;
  return Boolean(data);
});

/**
 * Returns false only when we can confirm the team post ID does not exist at all.
 */
export const checkTeamPostExistsForNotFound = cache(async (id: string): Promise<boolean> => {
  const publicClient = createPublicSupabaseClient();
  if (!publicClient) return true; // demo mode
  if (!UUID_RE.test(id)) return false;

  const adminClient = createAdminSupabaseClient();
  if (!adminClient) return true; // fail-open when secret key is unavailable

  const { data, error } = await adminClient
    .from("team_posts")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  if (error) return true;
  return Boolean(data);
});
