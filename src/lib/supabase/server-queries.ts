import { INITIAL_TEAM_POSTS, INITIAL_USERS } from "@/lib/mock-data";
import { createPublicSupabaseClient } from "@/lib/supabase/server";
import type { CosUser, ProCategory, TeamPost, VisibilityMode } from "@/lib/types";

export async function getPublicTeamPostForSeo(
  id: string
): Promise<TeamPost | null> {
  const supabase = createPublicSupabaseClient();
  if (supabase) {
    const { data } = await supabase
      .from("team_posts")
      .select("*, team_slots(*)")
      .eq("id", id)
      .maybeSingle();

    if (data) {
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
        createdAt: data.created_at,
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
  }

  return INITIAL_TEAM_POSTS.find((item) => item.id === id) ?? null;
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

    if (data) {
      return {
        id: data.id,
        handle: data.handle,
        nickname: data.nickname,
        avatarUrl: data.avatar_url ?? undefined,
        avatarGradient: data.avatar_gradient || "",
        avatarEmoji: data.avatar_emoji || "✨",
        bio: data.bio || "",
        roles: (data.roles as ("cosplayer" | ProCategory)[]) || ["cosplayer"],
        mainGenres: data.main_genres || [],
        region: data.region || "서울/수도권",
        ageGroup: data.age_group || "adult",
        xHandle: data.x_handle ?? undefined,
        xVerified: Boolean(data.x_verified),
        instaHandle: data.insta_handle ?? undefined,
        mannerTemp: Number(data.manner_temp ?? 36.5),
        mannerBadges: [],
        visibility: data.visibility as VisibilityMode,
        bumpedAt: data.bumped_at,
        tendency: {
          playStyle: "즐코·퀄코 밸런스",
          socialTags: [],
          avoidNotes: "",
          headline: data.bio || "",
        },
        showcasePhotos: [],
      };
    }
  }

  return (
    INITIAL_USERS.find(
      (item) => item.handle.toLowerCase() === cleanHandle.toLowerCase()
    ) ?? null
  );
}

export async function listPublicSitemapEntries(): Promise<{
  teamIds: string[];
  handles: string[];
}> {
  const supabase = createPublicSupabaseClient();
  if (supabase) {
    const [teamsRes, usersRes] = await Promise.all([
      supabase
        .from("team_posts")
        .select("id")
        .eq("visibility", "public")
        .order("created_at", { ascending: false })
        .limit(500),
      supabase
        .from("users")
        .select("handle")
        .eq("visibility", "public")
        .order("bumped_at", { ascending: false })
        .limit(500),
    ]);

    if (!teamsRes.error && !usersRes.error) {
      return {
        teamIds: (teamsRes.data ?? []).map((item) => item.id),
        handles: (usersRes.data ?? []).map((item) => item.handle),
      };
    }
  }

  return {
    teamIds: INITIAL_TEAM_POSTS.filter((p) => p.visibility === "public").map(
      (p) => p.id
    ),
    handles: INITIAL_USERS.filter((u) => u.visibility === "public").map(
      (u) => u.handle
    ),
  };
}
