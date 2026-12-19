import { INITIAL_TEAM_POSTS, INITIAL_USERS } from "@/lib/mock-data";
import { koreaDate } from "@/lib/events-data";
import { upgradeAvatarUrl } from "@/lib/security";
import { createPublicSupabaseClient } from "@/lib/supabase/server";
import type { CosUser, ActivityRole, TeamPost, VisibilityMode } from "@/lib/types";

export async function getPublicTeamPostForSeo(
  id: string
): Promise<TeamPost | null> {
  const supabase = createPublicSupabaseClient();
  if (supabase) {
    const { data } = await supabase
      .from("team_posts")
      .select("*, team_slots(*)")
      .gte("target_date", koreaDate())
      .eq("id", id)
      .maybeSingle();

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

  return INITIAL_TEAM_POSTS.find((item) => item.id === id && item.targetDate >= koreaDate()) ?? null;
}

export async function getPublicUserForSeo(
  rawHandle: string
): Promise<CosUser | null> {
  const cleanHandle = decodeURIComponent(rawHandle).replace(/^@/, "");
  const supabase = createPublicSupabaseClient();

  if (supabase) {
    const { data } = await supabase
      .from("users")
      .select("*")
      .ilike("handle", cleanHandle)
      .maybeSingle();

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

  return (
    INITIAL_USERS.find(
      (item) => item.handle.toLowerCase() === cleanHandle.toLowerCase()
    ) ?? null
  );
}

export interface SitemapDynamicEntry {
  id: string;
  lastModified: Date;
}

export async function listPublicSitemapEntries(): Promise<{
  teams: SitemapDynamicEntry[];
  profiles: SitemapDynamicEntry[];
}> {
  const supabase = createPublicSupabaseClient();
  if (supabase) {
    const [teamsRes, usersRes] = await Promise.all([
      supabase
        .from("team_posts")
        .select("id, updated_at, created_at")
        .gte("target_date", koreaDate())
        .eq("visibility", "public")
        .order("updated_at", { ascending: false })
        .limit(500),
      supabase
        .from("users")
        .select("handle, updated_at, bumped_at")
        .eq("visibility", "public")
        .eq("onboarding_completed", true)
        .order("bumped_at", { ascending: false })
        .limit(500),
    ]);

    if (!teamsRes.error && !usersRes.error) {
      return {
        teams: (teamsRes.data ?? []).map((item) => ({
          id: item.id,
          lastModified: new Date(item.updated_at || item.created_at),
        })),
        profiles: (usersRes.data ?? []).map((item) => ({
          id: item.handle,
          lastModified: new Date(item.updated_at || item.bumped_at),
        })),
      };
    }

    return { teams: [], profiles: [] };
  }

  const now = new Date();
  return {
    teams: INITIAL_TEAM_POSTS.filter((p) => p.visibility === "public" && p.targetDate >= koreaDate(now)).map(
      (p) => ({ id: p.id, lastModified: now })
    ),
    profiles: INITIAL_USERS.filter((u) => u.visibility === "public").map(
      (u) => ({ id: u.handle, lastModified: now })
    ),
  };
}
