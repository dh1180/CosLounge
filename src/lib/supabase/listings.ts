import type { SupabaseClient } from "@supabase/supabase-js";
import type { ClientRequest, ProProfile, TeamPost, TeamSlot } from "../types";

function slotRecord(slot: TeamSlot) {
  return {
    id: slot.id,
    character_name: slot.characterName,
    role_type: slot.roleType,
    status: slot.status,
    matched_handle: slot.matchedHandle ?? null,
    note: slot.note ?? "",
  };
}

export async function persistTeamPost(
  client: SupabaseClient,
  userId: string,
  post: TeamPost,
  previous?: TeamPost
) {
  const { data, error } = await client.rpc("save_team_post", {
    p_id: post.id,
    p_create: !previous,
    p_post: {
      author_id: userId,
      event_slug: post.eventId ?? null,
      title: post.title,
      genre: post.genre,
      purpose: post.purpose,
      target_date: post.targetDate,
      region: post.region,
      age_limit: post.ageLimit,
      description: post.description,
      cover_image: post.coverImage ?? null,
      open_chat_url: post.openChatUrl ?? null,
      visibility: post.visibility,
      banner_gradient: post.bannerGradient,
      source_x_id: post.sourceXId ?? null,
    },
    p_slots: post.slots.map(slotRecord),
    p_previous_slots: previous?.slots.map(slotRecord) ?? null,
  });
  if (error) throw error;
  if (data !== post.id) throw new Error("Missing saved team");
}

export async function persistProProfile(
  client: SupabaseClient,
  userId: string,
  profile: ProProfile,
  registration?: { openChatUrl?: string; xHandle?: string }
) {
  const fields = {
    shop_name: profile.shopName,
    title: profile.title,
    summary: profile.summary,
    region: profile.region,
    lead_time: profile.leadTime,
    base_price_label: profile.basePriceLabel,
    cover_image: profile.coverImage ?? null,
    price_items: profile.priceItems,
    style_tags: profile.styleTags,
    available_event_slugs: profile.availableEventIds,
    available_dates_label: profile.availableDatesLabel,
    visibility: profile.visibility,
    paused: profile.paused ?? false,
  };
  if (registration) {
    const { data, error } = await client.rpc("register_pro_profile", {
      p_id: profile.id,
      p_profile: {
        ...fields,
        user_id: userId,
        category: profile.category,
        portfolio_samples: profile.portfolioSamples,
      },
      p_open_chat_url: registration.openChatUrl ?? null,
      p_x_handle: registration.xHandle ?? null,
    });
    if (error) throw error;
    if (data !== profile.id) throw new Error("Missing registered profile");
    return;
  }
  const { data, error } = await client.from("pro_profiles").update(fields)
    .eq("id", profile.id).eq("user_id", userId).select("id").single();
  if (error) throw error;
  if (data?.id !== profile.id) throw new Error("Missing saved profile");
}

type RequestWrite =
  | { action: "create"; request: ClientRequest }
  | { action: "edit"; id: string; patch: Partial<ClientRequest> }
  | { action: "delete"; id: string };

export async function persistClientRequest(
  client: SupabaseClient, userId: string, change: RequestWrite
) {
  const table = client.from("client_requests");
  const id = change.action === "create" ? change.request.id : change.id;
  const values: Partial<ClientRequest> = change.action === "delete" ? {}
    : change.action === "create" ? change.request : change.patch;
  const fields = {
    ...("eventId" in values ? { event_slug: values.eventId || null } : {}),
    ...(values.title !== undefined && { title: values.title }),
    ...(values.genreCharacter !== undefined && { genre_character: values.genreCharacter }),
    ...(values.targetDate !== undefined && { target_date: values.targetDate }),
    ...(values.region !== undefined && { region: values.region }),
    ...(values.budgetText !== undefined && { budget_text: values.budgetText }),
    ...(values.description !== undefined && { description: values.description }),
    ...(values.status !== undefined && { status: values.status }),
  };
  const query = change.action === "create"
    ? table.insert({ ...fields, id, author_id: userId, category: change.request.category })
    : (change.action === "edit" ? table.update(fields) : table.delete())
        .eq("id", id).eq("author_id", userId);
  const { data, error } = await query.select("id").single();
  if (error) throw error;
  if (data?.id !== id) throw new Error("Missing client request");
}
