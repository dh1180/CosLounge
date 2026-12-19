-- Applied after audit-team.sql and audit-chat.sql. Existing profile choices stay intact.
alter table public.users alter column visibility set default 'members_only';

drop policy if exists "Incomplete profiles are owner-only" on public.users;
create policy "Incomplete profiles are owner-only" on public.users
  as restrictive for select to authenticated, anon
  using (onboarding_completed or id = (select auth.uid()));

-- Bootstrapping runs inside the managed auth signup transaction. Leave verification
-- to the OAuth callback, which checks the linked provider identity and saved row.
create or replace function private.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  raw_name text := coalesce(
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'preferred_username'), ''),
    nullif(trim(new.raw_user_meta_data->>'user_name'), ''), '코스어'
  );
  avatar text := coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture');
begin
  if avatar is not null and position('pbs.twimg.com' in avatar) > 0 then
    avatar := regexp_replace(avatar, '_normal(\.[a-zA-Z0-9]+)$', '_400x400\1');
  end if;
  insert into public.users(id, handle, nickname, avatar_url, visibility, x_verified, onboarding_completed)
    values(new.id, 'cos_' || substr(replace(new.id::text, '-', ''), 1, 10), left(raw_name, 30),
           avatar, 'members_only', false, false)
    on conflict (id) do nothing;
  insert into public.user_tendencies(user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;
revoke execute on function private.handle_new_auth_user() from public, anon, authenticated;

-- Either the profile and introduction both save, or neither does.
create or replace function public.save_profile(p_profile jsonb, p_tendency jsonb)
returns uuid language plpgsql security invoker set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  original public.users;
  changes public.users;
  tendency public.user_tendencies;
begin
  if actor is null or p_profile->>'id' is distinct from actor::text
     or jsonb_typeof(p_tendency) is distinct from 'object' then
    raise exception 'Invalid profile';
  end if;
  select * into strict original from public.users where id = actor and onboarding_completed for update;
  changes := jsonb_populate_record(original, p_profile);
  update public.users set
    handle = changes.handle, nickname = changes.nickname, bio = changes.bio, region = changes.region,
    roles = changes.roles, main_genres = changes.main_genres, visibility = changes.visibility,
    age_group = changes.age_group, insta_handle = changes.insta_handle,
    x_handle = case when original.x_verified then original.x_handle else changes.x_handle end,
    open_chat_url = changes.open_chat_url,
    bumped_at = case when p_profile ? 'bumped_at' then now() else original.bumped_at end
    where id = actor;
  if not found then raise exception 'Profile update failed'; end if;
  select * into tendency from public.user_tendencies where user_id = actor for update;
  tendency := jsonb_populate_record(tendency, p_tendency);
  insert into public.user_tendencies (user_id, play_style, social_tags, avoid_notes, headline)
    values(actor, tendency.play_style, tendency.social_tags, tendency.avoid_notes, tendency.headline)
    on conflict (user_id) do update set play_style = excluded.play_style, social_tags = excluded.social_tags,
       avoid_notes = excluded.avoid_notes, headline = excluded.headline;
  if not found then raise exception 'Introduction update failed'; end if;
  return actor;
end;
$$;
revoke execute on function public.save_profile(jsonb,jsonb) from public, anon;
grant execute on function public.save_profile(jsonb,jsonb) to authenticated;

-- Apply the same checks to new and existing conversation forms, never to ordinary replies.
create or replace function private.check_application_target()
returns trigger language plpgsql security invoker set search_path = ''
as $$
declare
  room public.chat_rooms;
  recipient uuid;
begin
  select * into strict room from public.chat_rooms where id = new.room_id;
  recipient := case when room.participant_a = new.sender_id then room.participant_b else room.participant_a end;
  if room.context_type = 'team' then
    if not exists (
      select 1 from public.team_posts t join public.users u on u.id = new.sender_id
      where '/team/' || t.id::text = room.context_link and t.author_id = recipient
        and u.onboarding_completed and t.target_date >= (now() at time zone 'Asia/Seoul')::date
        and (t.age_limit = 'all' or u.age_group = 'adult')
    ) then raise exception 'Team is no longer available to this applicant'; end if;
  elsif room.context_type = 'pro' then
    if not exists (
      select 1 from public.pro_profiles p where p.user_id = recipient and not p.paused
        and '/pro/' || p.category || '#' || p.id::text = room.context_link
    ) then raise exception 'Provider is not accepting inquiries'; end if;
  end if;
  return new;
end;
$$;
revoke execute on function private.check_application_target() from public, anon, authenticated;
drop trigger if exists check_application_target on public.chat_messages;
create trigger check_application_target before insert on public.chat_messages
  for each row when (new.is_application_form) execute function private.check_application_target();

create index if not exists idx_chat_messages_thread_page on public.chat_messages(room_id, created_at desc, id desc);
create index if not exists idx_community_comments_thread_page on public.community_comments(post_id, created_at, id);
