import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  ChatMessage,
  ChatRoom,
  ClientRequest,
  CommunityBoardType,
  CommunityPost,
  CosUser,
  MannerBadgeCount,
  ProCategory,
  ProProfile,
  SlotRoleType,
  SlotStatus,
  TeamPost,
  TeamSlot,
  VisibilityMode,
} from "@/lib/types";
import { sanitizeExternalUrl, upgradeAvatarUrl } from "@/lib/security";

export interface ProductionSnapshot {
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

export async function fetchProductionSnapshot(
  supabase: SupabaseClient,
  authUserId: string | null
): Promise<ProductionSnapshot | null> {
  const [
    usersRes,
    reviewsRes,
    teamsRes,
    prosRes,
    reqsRes,
    commRes,
    likesRes,
    repostsRes,
    savedRes,
    roomsRes,
    blocksRes,
  ] = await Promise.all([
    supabase
      .from("users")
      .select("*, user_tendencies(*), user_portfolio_photos(*)")
      .order("bumped_at", { ascending: false }),
    supabase.from("manner_reviews").select("reviewee_id, keywords, room_id, reviewer_id"),
    supabase
      .from("team_posts")
      .select("*, team_slots(*)")
      .order("created_at", { ascending: false }),
    supabase
      .from("pro_profiles")
      .select("*")
      .order("boosted_until", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("client_requests")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("community_posts")
      .select("*, community_comments(*)")
      .order("created_at", { ascending: false }),
    authUserId
      ? supabase.from("community_likes").select("post_id").eq("user_id", authUserId)
      : Promise.resolve({ data: [] as { post_id: string }[], error: null }),
    authUserId
      ? supabase.from("community_reposts").select("post_id").eq("user_id", authUserId)
      : Promise.resolve({ data: [] as { post_id: string }[], error: null }),
    authUserId
      ? supabase
          .from("saved_items")
          .select("item_key")
          .eq("user_id", authUserId)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as { item_key: string }[], error: null }),
    authUserId
      ? supabase
          .from("chat_rooms")
          .select("*, chat_messages(*)")
          .or(`participant_a.eq.${authUserId},participant_b.eq.${authUserId}`)
          .order("updated_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    authUserId
      ? supabase
          .from("user_blocks")
          .select("blocked_id")
          .eq("blocker_id", authUserId)
      : Promise.resolve({ data: [] as { blocked_id: string }[], error: null }),
  ]);

  if (usersRes.error || teamsRes.error) {
    return null;
  }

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
  const users: CosUser[] = ((usersRes.data as DbUserRow[]) ?? []).map((row) => {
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
      avatarUrl: upgradeAvatarUrl(row.avatar_url),
      coverUrl: row.cover_url ?? undefined,
      avatarGradient: row.avatar_gradient || "from-rose-600 to-pink-500",
      avatarEmoji: row.avatar_emoji || "✨",
      bio: row.bio || "",
      roles: (row.roles as ("cosplayer" | ProCategory)[]) || ["cosplayer"],
      mainGenres: row.main_genres || [],
      region: row.region || "서울/수도권",
      ageGroup: row.age_group || "adult",
      xHandle: row.x_handle ?? undefined,
      xVerified: Boolean(row.x_verified),
      instaHandle: row.insta_handle ?? undefined,
      openChatUrl: sanitizeExternalUrl(row.open_chat_url),
      mannerTemp: Number(row.manner_temp ?? 36.5),
      mannerBadges,
      visibility: row.visibility || "public",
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
      .sort((a, b) => a.sort_order - b.sort_order)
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
      authorHandle: userIdToHandle.get(tp.author_id) ?? "unknown",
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
    userHandle: userIdToHandle.get(pro.user_id) ?? "unknown",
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
    authorHandle: userIdToHandle.get(req.author_id) ?? "unknown",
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
    const rawComments = (post.community_comments ?? []) as {
      id: string;
      author_id: string;
      body: string;
      created_at: string;
    }[];

    return {
      id: post.id,
      board: post.board as CommunityBoardType,
      authorHandle: userIdToHandle.get(post.author_id) ?? "unknown",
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
      comments: [...rawComments]
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .map((c) => ({
          id: c.id,
          authorHandle: userIdToHandle.get(c.author_id) ?? "unknown",
          body: c.body,
          createdAt: formatShortTime(c.created_at),
        })),
    };
  });

  const chatRooms: ChatRoom[] = (roomsRes.data ?? []).map((room) => {
    const partnerId =
      room.participant_a === authUserId ? room.participant_b : room.participant_a;
    const rawMsgs = (room.chat_messages ?? []) as {
      id: string;
      sender_id: string;
      body: string;
      image_url: string | null;
      is_application_form: boolean;
      created_at: string;
    }[];

    const messages: ChatMessage[] = [...rawMsgs]
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((m) => ({
        id: m.id,
        senderHandle: userIdToHandle.get(m.sender_id) ?? "unknown",
        body: m.body,
        imageUrl: m.image_url ?? undefined,
        isApplicationForm: Boolean(m.is_application_form),
        createdAt: formatClock(m.created_at),
      }));

    return {
      id: room.id,
      contextType: room.context_type,
      contextTitle: room.context_title,
      contextLink: room.context_link || "/",
      partnerHandle: userIdToHandle.get(partnerId) ?? "unknown",
      openChatUrl: sanitizeExternalUrl(room.open_chat_url),
      matchConfirmed: Boolean(room.match_confirmed),
      reviewedByMe: reviewedRoomIds.has(room.id),
      messages,
    };
  });

  const saved = savedRes.error ? null : (savedRes.data ?? []).map((s) => s.item_key);
  const blockedHandles = blocksRes.error ? null : (blocksRes.data ?? [])
    .map((b) => userIdToHandle.get(b.blocked_id)?.toLowerCase())
    .filter((h): h is string => Boolean(h));

  return {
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
