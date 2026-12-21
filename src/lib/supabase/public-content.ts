import type { SupabaseClient } from "@supabase/supabase-js";
import type { CommunityBoardType } from "@/lib/types";

// Use the same anonymous access rules for the page, metadata and image.
export async function publicTeam(client: SupabaseClient, id: string, today: string) {
  const { data } = await client.from("team_posts")
    .select("id,event_slug,title,genre,purpose,target_date,region,age_limit,description,cover_image,visibility,banner_gradient,updated_at,created_at,team_slots(id,character_name,role_type,status)")
    .eq("visibility", "public")
    .gte("target_date", today)
    .eq("id", id)
    .maybeSingle();
  return data?.visibility === "public" && data.target_date >= today ? data : null;
}

export async function publicProfile(client: SupabaseClient, handle: string) {
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(handle)) return null;
  const { data } = await client.from("users")
    .select("id,handle,nickname,avatar_url,cover_url,avatar_gradient,avatar_emoji,bio,roles,main_genres,region,age_group,x_handle,x_verified,insta_handle,manner_temp,visibility,onboarding_completed,updated_at,bumped_at")
    .eq("visibility", "public")
    .eq("onboarding_completed", true)
    .ilike("handle", handle.replace(/_/g, "\\_"))
    .maybeSingle();
  return data?.visibility === "public" && data.onboarding_completed === true ? data : null;
}

export async function publicCommunityPost(client: SupabaseClient, id: string) {
  if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id)) return null;
  const { data, error } = await client.from("community_posts")
    .select("id,board,title,content,tags,image_urls,visibility,created_at,updated_at")
    .eq("visibility", "public")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("커뮤니티 게시글을 불러올 수 없습니다.");
  if (data?.visibility !== "public") return null;
  // Never include profiles or comments in an anonymous share.
  return {
    id: data.id as string,
    board: data.board as CommunityBoardType,
    title: data.title as string,
    content: data.content as string,
    tags: (data.tags ?? []) as string[],
    imageUrls: (data.image_urls ?? []) as string[],
    createdAt: data.created_at as string,
    updatedAt: data.updated_at as string,
  };
}

interface SitemapRow {
  id: string;
  handle?: string;
  updated_at?: string;
  created_at?: string;
  bumped_at?: string;
}

export interface SitemapDynamicEntry {
  id: string;
  lastModified?: Date;
}

async function readPages(
  read: (after: string | undefined, limit: number) =>
    PromiseLike<{ data: SitemapRow[] | null; error: unknown }>
) {
  const entries = new Map<string, SitemapDynamicEntry>();
  let after: string | undefined;
  const limit = 500;
  for (;;) {
    const { data, error } = await read(after, limit);
    // Returning a partial sitemap can make entire groups of URLs disappear.
    if (error || !data) throw new Error("사이트맵을 불러올 수 없습니다.");
    // PostgREST can enforce a smaller per-request cap than our requested limit.
    if (!data.length) return [...entries.values()];
    for (const row of data) {
      const id = row.handle ?? row.id;
      const date = row.updated_at || row.created_at || row.bumped_at;
      const lastModified = date && Number.isFinite(Date.parse(date)) ? new Date(date) : undefined;
      entries.set(id, { id, lastModified });
    }
    const next = data[data.length - 1].id;
    if (!next || (after && next <= after)) throw new Error("사이트맵 페이지 순서를 확인하세요.");
    after = next;
  }
}

export async function publicSitemap(client: SupabaseClient, today: string) {
  // Stable UUID cursors avoid skipping/repeating entries when updated_at changes.
  const [teams, profiles, community] = await Promise.all([
    readPages((after, limit) => {
      const query = client.from("team_posts").select("id,updated_at,created_at")
        .eq("visibility", "public").gte("target_date", today).order("id").limit(limit);
      return after ? query.gt("id", after) : query;
    }),
    readPages((after, limit) => {
      const query = client.from("users").select("id,handle,updated_at,bumped_at")
        .eq("visibility", "public").eq("onboarding_completed", true).order("id").limit(limit);
      return after ? query.gt("id", after) : query;
    }),
    readPages((after, limit) => {
      const query = client.from("community_posts").select("id,updated_at,created_at")
        .eq("visibility", "public").order("id").limit(limit);
      return after ? query.gt("id", after) : query;
    }),
  ]);
  return { teams, profiles, community };
}

export interface PublicPromoSummary {
  id: string;
  handle: string;
  nickname: string;
  bio: string;
  roles: string[];
  mainGenres: string[];
  region: string;
}

export async function publicPromoList(client: SupabaseClient, limit = 12): Promise<PublicPromoSummary[]> {
  const { data, error } = await client
    .from("users")
    .select("id,handle,nickname,bio,roles,main_genres,region,visibility,onboarding_completed,bumped_at")
    .eq("visibility", "public")
    .eq("onboarding_completed", true)
    .order("bumped_at", { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  return data
    .filter((row) => row.visibility === "public" && row.onboarding_completed === true)
    .map((row) => ({
      id: row.id as string,
      handle: row.handle as string,
      nickname: row.nickname as string,
      bio: (row.bio as string) || "",
      roles: (row.roles as string[]) || [],
      mainGenres: (row.main_genres as string[]) || [],
      region: (row.region as string) || "서울/수도권",
    }));
}

export interface PublicCommunitySummary {
  id: string;
  board: CommunityBoardType;
  title: string;
  content: string;
  tags: string[];
  createdAt: string;
}

export async function publicCommunityList(client: SupabaseClient, limit = 12): Promise<PublicCommunitySummary[]> {
  const { data, error } = await client
    .from("community_posts")
    .select("id,board,title,content,tags,visibility,created_at")
    .eq("visibility", "public")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  // Never include author profiles or comments in anonymous public listings.
  return data
    .filter((row) => row.visibility === "public")
    .map((row) => ({
      id: row.id as string,
      board: row.board as CommunityBoardType,
      title: row.title as string,
      content: row.content as string,
      tags: (row.tags ?? []) as string[],
      createdAt: row.created_at as string,
    }));
}
