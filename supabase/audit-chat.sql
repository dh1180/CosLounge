-- Apply before the client that calls send_application and orders by last_message_at.
alter table public.chat_rooms add column if not exists last_message_at timestamptz;

update public.chat_rooms r
set last_message_at = coalesce((
  select max(m.created_at) from public.chat_messages m where m.room_id = r.id
), r.created_at)
where r.last_message_at is null;

create index if not exists chat_participant_a_recent on public.chat_rooms (participant_a, last_message_at desc);
create index if not exists chat_participant_b_recent on public.chat_rooms (participant_b, last_message_at desc);

create or replace function public.touch_chat_room_after_message()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  update public.chat_rooms
  set last_message_at = greatest(last_message_at, new.created_at)
  where id = new.room_id;
  return new;
end;
$$;
drop trigger if exists chat_room_after_message on public.chat_messages;
create trigger chat_room_after_message after insert on public.chat_messages
for each row execute function public.touch_chat_room_after_message();

-- One transaction for both records. A retry with the same message id returns the
-- original receipt, even if the first response was lost or the team later closed.
create or replace function public.send_application(
  p_room_id uuid, p_message_id uuid, p_partner_id uuid,
  p_context_type text, p_context_title text, p_context_link text,
  p_open_chat_url text, p_body text
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  sender uuid := auth.uid();
  chosen_room uuid;
  sent timestamptz;
begin
  if sender is null or p_partner_id is null or sender = p_partner_id
  then raise exception 'Invalid sender or recipient'; end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    least(sender, p_partner_id)::text || greatest(sender, p_partner_id)::text ||
    p_context_type || p_context_link, 0
  ));

  select m.room_id, m.created_at into chosen_room, sent
  from public.chat_messages m join public.chat_rooms r on r.id = m.room_id
  where m.id = p_message_id and m.sender_id = sender and m.is_application_form
    and m.body = p_body and r.context_type = p_context_type and r.context_link = p_context_link
    and p_partner_id in (r.participant_a, r.participant_b);
  if found then
    return jsonb_build_object('room_id', chosen_room, 'created_at', sent);
  end if;

  if p_context_type = 'team' and not exists (
    select 1 from public.team_posts t join public.users u on u.id = sender
    where '/team/' || t.id::text = p_context_link and t.author_id = p_partner_id
      and t.target_date >= (now() at time zone 'Asia/Seoul')::date
      and u.onboarding_completed and (t.age_limit = 'all' or u.age_group = 'adult')
  ) then raise exception 'Team unavailable'; end if;

  select id into chosen_room from public.chat_rooms
  where sender in (participant_a, participant_b) and p_partner_id in (participant_a, participant_b)
    and context_type = p_context_type and context_link = p_context_link and context_title = p_context_title
  order by last_message_at desc nulls last, id limit 1;
  if not found then
    insert into public.chat_rooms (
      id, context_type, context_title, context_link, open_chat_url, participant_a, participant_b
    ) values (
      p_room_id, p_context_type, p_context_title, p_context_link, p_open_chat_url, sender, p_partner_id
    ) returning id into chosen_room;
  end if;

  insert into public.chat_messages (id, room_id, sender_id, body, is_application_form)
  values (p_message_id, chosen_room, sender, p_body, true)
  returning created_at into sent;
  return jsonb_build_object('room_id', chosen_room, 'created_at', sent);
end;
$$;
revoke all on function public.send_application(uuid, uuid, uuid, text, text, text, text, text) from public, anon;
grant execute on function public.send_application(uuid, uuid, uuid, text, text, text, text, text) to authenticated;
