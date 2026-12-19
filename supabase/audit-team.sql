-- Apply after schema.sql. Both save functions run with the caller's existing RLS.
alter table public.team_posts add column if not exists source_x_id text;
alter table public.pro_profiles add column if not exists shop_name text;
alter table public.pro_profiles add column if not exists paused boolean not null default false;

-- Preserve other SELECT policies and make a paused listing private even to members.
drop policy if exists "Resting profiles are owner-only" on public.pro_profiles;
create policy "Resting profiles are owner-only" on public.pro_profiles
  as restrictive for select to anon, authenticated
  using (not paused or user_id = (select auth.uid()));

-- p_previous_slots is the snapshot that the editor opened. Refuse a stale edit
-- instead of overwriting another tab's newer vacancy or confirmed assignment.
create or replace function public.save_team_post(
  p_id uuid, p_create boolean, p_post jsonb, p_slots jsonb, p_previous_slots jsonb
) returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  details public.team_posts;
  item public.team_slots;
  current_slots jsonb;
  kept uuid[] := '{}';
  member_id uuid;
begin
  if actor is null or p_id is null or p_create is null
     or jsonb_typeof(p_slots) is distinct from 'array' or jsonb_array_length(p_slots) = 0 then
    raise exception 'Invalid team or missing slots';
  end if;
  details := jsonb_populate_record(null::public.team_posts, p_post);
  if details.author_id is distinct from actor then raise exception 'Owner changed'; end if;
  if p_create then
    if details.source_x_id is not null and details.source_x_id !~ '^[0-9]{1,20}$' then
      raise exception 'Invalid source id';
    end if;
    insert into public.team_posts (
      id, author_id, event_slug, title, genre, purpose, target_date, region, age_limit,
      description, cover_image, open_chat_url, visibility, banner_gradient, source_x_id
    ) values (
      p_id, actor, details.event_slug, details.title, details.genre, details.purpose,
      details.target_date, details.region, details.age_limit, details.description,
      details.cover_image, details.open_chat_url, details.visibility, details.banner_gradient,
      details.source_x_id
    );
  else
    update public.team_posts set
      event_slug = details.event_slug, title = details.title, genre = details.genre,
      purpose = details.purpose, target_date = details.target_date, region = details.region,
      age_limit = details.age_limit, description = details.description,
      cover_image = details.cover_image, open_chat_url = details.open_chat_url,
      visibility = details.visibility
    where id = p_id and author_id = actor;
    if not found then raise exception 'Team is missing or not owned'; end if;
    perform 1 from public.team_slots where team_post_id = p_id for update;
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', s.id, 'character_name', s.character_name, 'role_type', s.role_type,
      'status', s.status, 'matched_handle', s.matched_handle, 'note', s.note
    ) order by s.sort_order, s.id), '[]'::jsonb) into current_slots
    from public.team_slots s where s.team_post_id = p_id;
    if current_slots is distinct from p_previous_slots then
      raise exception 'Team slots changed' using errcode = '40001';
    end if;
    if current_slots = p_slots then return p_id; end if;
  end if;

  for item in select * from jsonb_populate_recordset(null::public.team_slots, p_slots)
  loop
    if item.id is null or item.id = any(kept) or nullif(trim(item.character_name), '') is null then
      raise exception 'Invalid or duplicate slot';
    end if;
    item.matched_handle := case when item.status = 'filled' then nullif(trim(item.matched_handle), '') end;
    select id into member_id from public.users where handle = item.matched_handle;
    update public.team_slots s set
      character_name = item.character_name, role_type = item.role_type,
      status = item.status, matched_handle = item.matched_handle,
      matched_user_id = case
        when item.status <> 'filled' then null
        when s.status = 'filled' and s.matched_handle is not distinct from item.matched_handle
          then coalesce(s.matched_user_id, member_id)
        else member_id end,
      note = coalesce(item.note, ''), sort_order = cardinality(kept)
    where s.id = item.id and s.team_post_id = p_id;
    if not found then
      -- A conflicting ID from another post must abort the entire write.
      insert into public.team_slots (
        id, team_post_id, character_name, role_type, status, matched_handle,
        matched_user_id, note, sort_order
      ) values (
        item.id, p_id, item.character_name, item.role_type, item.status, item.matched_handle,
        member_id, coalesce(item.note, ''), cardinality(kept)
      );
    end if;
    kept := array_append(kept, item.id);
  end loop;
  delete from public.team_slots where team_post_id = p_id and not (id = any(kept));
  return p_id;
end;
$$;
revoke all on function public.save_team_post(uuid, boolean, jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.save_team_post(uuid, boolean, jsonb, jsonb, jsonb) to authenticated;

-- The role, optional contact details and new listing must commit together.
create or replace function public.register_pro_profile(
  p_id uuid, p_profile jsonb, p_open_chat_url text, p_x_handle text
) returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  details public.pro_profiles;
begin
  details := jsonb_populate_record(null::public.pro_profiles, p_profile);
  if actor is null or details.user_id is distinct from actor or nullif(trim(details.shop_name), '') is null then
    raise exception 'Missing owner or shop name';
  end if;
  update public.users set
    roles = array_append(array_remove(array_remove(roles, 'spectator'), details.category), details.category),
    open_chat_url = coalesce(nullif(p_open_chat_url, ''), open_chat_url),
    x_handle = case when x_verified then x_handle else coalesce(nullif(p_x_handle, ''), x_handle) end
  where id = actor;
  if not found then raise exception 'Missing owner'; end if;
  insert into public.pro_profiles (
    id, user_id, category, shop_name, title, summary, region, lead_time,
    base_price_label, cover_image, price_items, portfolio_samples, style_tags,
    available_event_slugs, available_dates_label, visibility, paused
  ) values (
    p_id, actor, details.category, trim(details.shop_name), details.title, details.summary,
    details.region, details.lead_time, details.base_price_label, details.cover_image,
    details.price_items, details.portfolio_samples, details.style_tags,
    details.available_event_slugs, details.available_dates_label, details.visibility, false
  );
  return p_id;
end;
$$;
revoke all on function public.register_pro_profile(uuid, jsonb, text, text) from public, anon;
grant execute on function public.register_pro_profile(uuid, jsonb, text, text) to authenticated;
