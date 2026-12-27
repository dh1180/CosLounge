import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  ChatMessage,
  ChatRoom,
  ClientRequest,
  CommunityBoardType,
  CommunityPost,
  CosUser,
  MannerBadgeCount,
  ActivityRole,
  ProProfile,
  SlotRoleType,
  SlotStatus,
  TeamPost,
  TeamSlot,
  VisibilityMode,
} from "@/lib/types";
import { sanitizeExternalUrl, upgradeAvatarUrl } from "@/lib/security";

export interface ProductionSnapshot {
  failed: string[];
  users: CosUser[];
  teamPosts: TeamPost[];
  proProfiles: ProProfile[];
  clientRequests: ClientRequest[];
  communityPosts: CommunityPost[];
  chatRooms: ChatRoom[];
  saved: string[] | null;
  blockedHandles: string[] | null;
}

function formatShortTime(iso?: string | null): string {
  if (!iso) return "방금 전";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "방금 전";
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (diffMin < 1) return "방금 전";
  if (diffMin < 60) return `${diffMin}분 전`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}시간 전`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay}일 전`;
  return date.toLocaleDateString("ko-KR", { month: "short", day: "numeric" });
}

function formatClock(iso?: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

interface DbUserRow {
  onboarding_completed: boolean;
  id: string;
  handle: string;
  nickname: string;
  avatar_url: string | null;
  cover_url: string | null;
  avatar_gradient: string;
  avatar_emoji: string;
  bio: string;
  roles: string[];
  main_genres: string[];
  region: string;
  age_group: "adult" | "minor";
  x_handle: string | null;
  x_verified: boolean;
  insta_handle: string | null;
  open_chat_url: string | null;
  manner_temp: number;
  visibility: VisibilityMode;
  bumped_at: string;
  user_tendencies:
    | {
        play_style: "즐코 위주" | "퀄코·싱크 중심" | "즐코·퀄코 밸런스";
        social_tags: string[];
        avoid_notes: string;
        headline: string;
      }
    | {
        play_style: "즐코 위주" | "퀄코·싱크 중심" | "즐코·퀄코 밸런스";
        social_tags: string[];
        avoid_notes: string;
        headline: string;
      }[]
    | null;
  user_portfolio_photos:
    | {
        id: string;
        title: string;
        genre: string;
        caption: string;
        image_url: string;
        gradient: string;
        sort_order: number;
        created_at: string;
      }[]
    | null;
}

export function needsChat(pathname: string) {
  return /^\/(?:chat|team|pro|promo|u)(?:\/|$)|^\/(?:@|%40)/i.test(pathname);
}

export function sectionsFor(pathname: string) {
  const home = pathname === "/";
  const profile = /^\/(?:@|u\/|%40)/i.test(pathname);
  const saved = pathname === "/saved";
  const events = pathname.startsWith("/events");
  const pro = pathname.startsWith("/pro/");
  const community = pathname === "/community";
  const teams = pathname === "/team" || pathname.startsWith("/team/");
  return {
    people: home || profile || saved || teams || events || pro || community || pathname === "/promo" || pathname === "/chat",
    reviews: home || profile || teams || pro || pathname === "/promo" || pathname === "/chat",
    teams: home || teams || profile || saved || events,
    pros: home || pro || profile || saved || events || pathname === "/partner",
    requests: pro,
    community: community || saved,
    reactions: community,
    rooms: needsChat(pathname),
  };
}

function roomQuery(client: SupabaseClient, uid: string, preview: boolean) {
  const query = client.from("chat_rooms")
    .select(preview ? "*,chat_messages(*)" : "*")
    .or(`participant_a.eq.${uid},participant_b.eq.${uid}`)
    .order("last_message_at", { ascending: false, nullsFirst: false })
    .order("id", { ascending: false });
  return preview ? query
    .order("created_at", { referencedTable: "chat_messages", ascending: false })
    .order("id", { referencedTable: "chat_messages", ascending: false })
    .limit(1, { referencedTable: "chat_messages" }) : query;
}

type MessageRow = {
  id: string;
  sender_id: string;
  body: string;
  image_url: string | null;
  is_application_form: boolean;
  created_at: string;
};

type RoomRow = {
  id: string;
  context_type: ChatRoom["contextType"];
  context_title: string;
  context_link: string;
  open_chat_url: string | null;
  participant_a: string;
  participant_b: string;
  match_confirmed: boolean;
  last_message_at: string | null;
  chat_messages?: MessageRow[];
};

function messageFrom(row: MessageRow, handles: Map<string, string>): ChatMessage {
  return {
    id: row.id, senderHandle: handles.get(row.sender_id) ?? "",
    body: row.body, imageUrl: row.image_url ?? undefined,
    isApplicationForm: row.is_application_form,
    sentAt: row.created_at, createdAt: formatClock(row.created_at),
  };
}

function roomFrom(row: RoomRow, uid: string | null, handles: Map<string, string>, reviewed: Set<string>): ChatRoom {
  const partner = row.participant_a === uid ? row.participant_b : row.participant_a;
  return {
    id: row.id, contextType: row.context_type, contextTitle: row.context_title,
    contextLink: row.context_link || "/", partnerHandle: handles.get(partner) ?? "",
    openChatUrl: sanitizeExternalUrl(row.open_chat_url),
    matchConfirmed: Boolean(row.match_confirmed),
    reviewedByMe: reviewed.has(row.id),
    lastMessageAt: row.last_message_at ?? undefined,
    hasEarlier: true,
    messages: (row.chat_messages ?? []).map(m => messageFrom(m, handles)),
  };
}

export async function fetchChatRooms(client: SupabaseClient, uid: string, users: CosUser[]) {
  const { data, error } = await roomQuery(client, uid, true);
  if (error) throw error;
  const handles = new Map(users.map(u => [u.id, u.handle]));
  const rows = (data ?? []) as unknown as RoomRow[];
  const missing = [...new Set(rows.flatMap(r => [r.participant_a, r.participant_b]).filter(id => !handles.has(id)))];
  if (missing.length) {
    const { data } = await client.from("users").select("id,handle").in("id", missing);
    for (const u of data ?? []) handles.set(u.id, u.handle);
  }
  return rows.map(r => roomFrom(r, uid, handles, new Set()));
}

const PAGE_SIZE = 50;

export async function fetchThreadPage(
  client: SupabaseClient, kind: "comments" | "messages", id: string,
  users: CosUser[], cursor?: { id: string; sentAt?: string },
) {
  const comments = kind === "comments";
  const query = client.from(comments ? "community_comments" : "chat_messages")
    .select("*")
    .eq(comments ? "post_id" : "room_id", id)
    .order("created_at", { ascending: comments }).order("id", { ascending: comments })
    .limit(PAGE_SIZE + 1);
  // Keep microsecond precision from Postgres. The id breaks ties between simultaneous inserts.
  if (cursor?.sentAt && /^[\dTZ:+. -]+$/.test(cursor.sentAt) && /^[a-f\d-]{36}$/i.test(cursor.id)) {
    const op = comments ? "gt" : "lt";
    query.or(`created_at.${op}.${cursor.sentAt},and(created_at.eq.${cursor.sentAt},id.${op}.${cursor.id})`);
  }
  const { data, error } = await query;
  if (error) throw error;
  const handles = new Map(users.map(u => [u.id, u.handle]));
  const rows = (data ?? []).slice(0, PAGE_SIZE);
  return {
    more: (data?.length ?? 0) > PAGE_SIZE,
    comments: comments ? rows.map(c => ({
      id: String(c.id), authorHandle: handles.get(c.author_id) ?? "",
      body: String(c.body), createdAt: formatShortTime(c.created_at), sentAt: String(c.created_at),
    })) : [],
    messages: comments ? [] : rows.map(m => messageFrom(m as MessageRow, handles)).reverse(),
  };
}

const PROFILE_FIELDS = "id,handle,nickname,onboarding_completed,avatar_url,cover_url,avatar_gradient,avatar_emoji,bio,roles,main_genres,region,age_group,x_handle,x_verified,insta_handle,open_chat_url,manner_temp,visibility,bumped_at";
const TENDENCY = "user_tendencies(play_style,social_tags,avoid_notes,headline)";
const PORTFOLIO = "user_portfolio_photos(id,title,genre,caption,gradient,image_url,sort_order,created_at)";

async function readProfiles(client: SupabaseClient, uid: string | null, withPhotos: boolean) {
  const read = (fields: string) => {
    const query = client.from("users").select(fields)
      .order("bumped_at", { ascending: false }).order("id");
    return uid ? query : query.eq("visibility", "public").eq("onboarding_completed", true);
  };
  // A broken optional relationship must not take down the directory.
  const joined = await read([PROFILE_FIELDS, TENDENCY, ...(withPhotos ? [PORTFOLIO] : [])].join(","));
  if (!joined.error) return joined;
  const basic = await read(PROFILE_FIELDS);
  return { ...basic, partial: !basic.error };
}

export async function fetchProductionSnapshot(
  supabase: SupabaseClient,
  authUserId: string | null,
  pathname = "/"
): Promise<ProductionSnapshot> {
  const pages = sectionsFor(pathname);
  const empty = { data: [], error: null };
  const withPhotos = pathname === "/promo" || /^\/(?:@|u\/|%40)/i.test(pathname);
  const [usersRes, reviewsRes, teamsRes, prosRes, reqsRes, commRes, likesRes,
    repostsRes, savedRes, roomsRes, blocksRes] = await Promise.all([
    pages.people || authUserId ? readProfiles(supabase, authUserId, withPhotos) : empty,
    pages.reviews ? supabase.from("manner_reviews").select("reviewee_id, keywords, room_id, reviewer_id") : empty,
    pages.teams ? supabase.from("team_posts").select("*, team_slots(*)").order("created_at", { ascending: false }) : empty,
    pages.pros ? supabase.from("pro_profiles").select("*")
      .order("boosted_until", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }) : empty,
    pages.requests ? supabase.from("client_requests").select("*").order("created_at", { ascending: false }) : empty,
    pages.community ? supabase.from("community_posts").select("*").order("created_at", { ascending: false }) : empty,
    authUserId && pages.reactions ? supabase.from("community_likes").select("post_id").eq("user_id", authUserId) : empty,
    authUserId && pages.reactions ? supabase.from("community_reposts").select("post_id").eq("user_id", authUserId) : empty,
    authUserId ? supabase.from("saved_items").select("item_key").eq("user_id", authUserId).order("created_at", { ascending: false }) : empty,
    authUserId ? roomQuery(supabase, authUserId, pages.rooms) : empty,
    authUserId ? supabase.from("user_blocks").select("blocked_id").eq("blocker_id", authUserId) : empty,
  ]);

  const sections = { users: usersRes, reviews: reviewsRes, teams: teamsRes, pros: prosRes, requests: reqsRes,
    community: commRes, likes: likesRes, reposts: repostsRes, saved: savedRes, chat: roomsRes, blocks: blocksRes };
  const failed = Object.entries(sections).filter(([, result]) => result.error).map(([key]) => key);
  if ("partial" in usersRes && usersRes.partial) failed.push("profileExtras");

  // Aggregate manner badges per user
  const badgeMap = new Map<string, Map<string, number>>();
  const reviewedRoomIds = new Set<string>();
  for (const row of reviewsRes.data ?? []) {
    if (authUserId && row.reviewer_id === authUserId) {
      reviewedRoomIds.add(row.room_id);
    }
    const perUser = badgeMap.get(row.reviewee_id) ?? new Map<string, number>();
    for (const kw of (row.keywords as string[]) ?? []) {
      perUser.set(kw, (perUser.get(kw) ?? 0) + 1);
    }
    badgeMap.set(row.reviewee_id, perUser);
  }

  const userIdToHandle = new Map<string, string>();
  const users: CosUser[] = ((usersRes.data as unknown as DbUserRow[]) ?? [])
    .filter(row => authUserId ? row.onboarding_completed || row.id === authUserId
      : row.onboarding_completed && row.visibility === "public")
    .map((row) => {
      userIdToHandle.set(row.id, row.handle);
      const tendencyRaw = Array.isArray(row.user_tendencies)
        ? row.user_tendencies[0]
        : row.user_tendencies;
      const userBadgesMap = badgeMap.get(row.id);
      const mannerBadges: MannerBadgeCount[] = userBadgesMap
        ? Array.from(userBadgesMap.entries())
            .map(([label, count]) => ({ label, count }))
            .sort((a, b) => b.count - a.count)
        : [];

      return {
        id: row.id,
        handle: row.handle,
        nickname: row.nickname,
        onboardingCompleted: row.onboarding_completed,
        avatarUrl: upgradeAvatarUrl(row.avatar_url),
        coverUrl: row.cover_url ?? undefined,
        avatarGradient: row.avatar_gradient || "from-rose-600 to-pink-500",
        avatarEmoji: row.avatar_emoji || "✨",
        bio: row.bio || "",
        roles: (row.roles as ActivityRole[]) || ["cosplayer"],
        mainGenres: row.main_genres || [],
        region: row.region || "서울/수도권",
        ageGroup: row.age_group === "adult" ? "adult" : "minor",
        xHandle: row.x_handle ?? undefined,
        xVerified: Boolean(row.x_verified),
        instaHandle: row.insta_handle ?? undefined,
        openChatUrl: sanitizeExternalUrl(row.open_chat_url),
        mannerTemp: Number(row.manner_temp ?? 36.5),
        mannerBadges,
        visibility: row.visibility || "members_only",
        bumpedAt: formatShortTime(row.bumped_at),
        tendency: {
          playStyle: tendencyRaw?.play_style || "즐코·퀄코 밸런스",
          socialTags: tendencyRaw?.social_tags || [],
          avoidNotes: tendencyRaw?.avoid_notes || "",
          headline: tendencyRaw?.headline || row.bio || "",
        },
        showcasePhotos: [...(row.user_portfolio_photos ?? [])]
          .sort((a, b) => {
            const orderDiff = (a.sort_order ?? 0) - (b.sort_order ?? 0);
            if (orderDiff !== 0) return orderDiff;
            return b.created_at.localeCompare(a.created_at);
          })
          .map((p) => ({
            id: p.id,
            title: p.title,
            genre: p.genre,
            gradient: p.gradient || "from-zinc-800 to-zinc-900",
            imageUrl: p.image_url,
            caption: p.caption,
            createdAt: formatShortTime(p.created_at),
          })),
      };
    });

  const teamPosts: TeamPost[] = (teamsRes.data ?? []).map((tp) => {
    const rawSlots = (tp.team_slots ?? []) as {
      id: string;
      character_name: string;
      role_type: SlotRoleType;
      status: SlotStatus;
      matched_handle: string | null;
      note: string | null;
      sort_order: number;
    }[];

    const slots: TeamSlot[] = [...rawSlots]
      .sort((a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id))
      .map((s) => ({
        id: s.id,
        characterName: s.character_name,
        roleType: s.role_type,
        status: s.status,
        matchedHandle: s.matched_handle ?? undefined,
        note: s.note || undefined,
      }));

    return {
      id: tp.id,
      sourceXId: tp.source_x_id ?? undefined,
      authorHandle: userIdToHandle.get(tp.author_id) ?? "",
      eventId: tp.event_slug ?? undefined,
      title: tp.title,
      genre: tp.genre,
      purpose: tp.purpose,
      targetDate: tp.target_date,
      region: tp.region,
      ageLimit: tp.age_limit,
      description: tp.description,
      coverImage: tp.cover_image ?? undefined,
      openChatUrl: sanitizeExternalUrl(tp.open_chat_url),
      visibility: tp.visibility,
      bannerGradient: tp.banner_gradient || "from-zinc-900 via-zinc-800 to-rose-900",
      createdAt: formatShortTime(tp.created_at),
      slots,
    };
  });

  const proProfiles: ProProfile[] = (prosRes.data ?? []).map((pro) => ({
    id: pro.id,
    shopName: pro.shop_name ?? undefined,
    paused: Boolean(pro.paused),
    ownerId: pro.user_id,
    userHandle: userIdToHandle.get(pro.user_id) ?? "",
    category: pro.category,
    title: pro.title,
    summary: pro.summary,
    region: pro.region,
    leadTime: pro.lead_time || "협의",
    basePriceLabel: pro.base_price_label || "문의",
    coverImage: pro.cover_image ?? undefined,
    priceItems: Array.isArray(pro.price_items) ? pro.price_items : [],
    portfolioSamples: Array.isArray(pro.portfolio_samples)
      ? pro.portfolio_samples
      : [],
    styleTags: pro.style_tags || [],
    availableEventIds: pro.available_event_slugs || [],
    availableDatesLabel: pro.available_dates_label || "일정 협의",
    isBoosted: Boolean(
      pro.boosted_until && new Date(pro.boosted_until).getTime() > Date.now()
    ),
    visibility: pro.visibility,
  }));

  const clientRequests: ClientRequest[] = (reqsRes.data ?? []).map((req) => ({
    id: req.id,
    authorHandle: userIdToHandle.get(req.author_id) ?? "",
    category: req.category,
    eventId: req.event_slug ?? undefined,
    title: req.title,
    genreCharacter: req.genre_character,
    targetDate: req.target_date,
    region: req.region,
    budgetText: req.budget_text,
    description: req.description,
    status: req.status,
    createdAt: formatShortTime(req.created_at),
  }));

  const likedPostIds = new Set(
    (likesRes.data ?? []).map((item) => item.post_id)
  );
  const repostedPostIds = new Set(
    (repostsRes.data ?? []).map((item) => item.post_id)
  );

  const communityPosts: CommunityPost[] = (commRes.data ?? []).map((post) => {
    return {
      id: post.id,
      board: post.board as CommunityBoardType,
      authorHandle: userIdToHandle.get(post.author_id) ?? "",
      title: post.title,
      content: post.content,
      tags: post.tags || [],
      imageUrls: post.image_urls || [],
      likeCount: Number(post.like_count ?? 0),
      likedByMe: likedPostIds.has(post.id),
      repostCount: Number(post.repost_count ?? 0),
      repostedByMe: repostedPostIds.has(post.id),
      bookmarkedByMe: false,
      visibility: post.visibility,
      createdAt: formatShortTime(post.created_at),
      commentCount: Number(post.comment_count ?? 0),
      hasMoreComments: Number(post.comment_count ?? 0) > 0,
      comments: [],
    };
  });

  const chatRooms = ((roomsRes.data ?? []) as unknown as RoomRow[])
    .map(room => roomFrom(room, authUserId, userIdToHandle, reviewedRoomIds));

  const saved = savedRes.error ? null : (savedRes.data ?? []).map((s) => s.item_key);
  const blockedHandles = blocksRes.error || usersRes.error ? null : (blocksRes.data ?? [])
    .map((b) => userIdToHandle.get(b.blocked_id)?.toLowerCase())
    .filter((h): h is string => Boolean(h));

  return {
    failed,
    users,
    teamPosts,
    proProfiles,
    clientRequests,
    communityPosts,
    chatRooms,
    saved,
    blockedHandles,
  };
}
