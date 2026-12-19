-- Run with psql against a disposable LOCAL database initialized from schema.sql
-- and the audit migrations. No actual email, password, message or object is sent.
\set ON_ERROR_STOP on
begin;
set local plpgsql.check_asserts = on;
insert into auth.users(id) values
 ('11111111-1111-4111-9111-111111111111'),
 ('22222222-2222-4222-9222-222222222222'),
 ('33333333-3333-4333-9333-333333333333');
update public.users set onboarding_completed = true, visibility = 'public', handle = 'owner_test'
  where id = '11111111-1111-4111-9111-111111111111';
update public.users set onboarding_completed = true, age_group = 'minor', handle = 'guest_test'
  where id = '22222222-2222-4222-9222-222222222222';
set local role anon;
do $$begin
  assert (select count(*) from public.users where handle in ('owner_test','guest_test')) = 1;
  assert not exists(select 1 from public.users where id='33333333-3333-4333-9333-333333333333');
  insert into public.reports(id,target_type,target_label,reason) values(gen_random_uuid(),'other','test','other');
end$$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '33333333-3333-4333-9333-333333333333';
do $$begin
  assert (select visibility from public.users where id=auth.uid()) = 'members_only';
  update public.users set nickname='check' where id=auth.uid();
  assert found;
end$$;
set local request.jwt.claim.sub = '11111111-1111-4111-9111-111111111111';
do $$
declare
  actor uuid := auth.uid();
  team_id uuid := 'aaaaaaaa-aaaa-4aaa-9aaa-aaaaaaaaaaaa';
  team_data jsonb := jsonb_build_object('author_id',actor,'title','First','genre','game','region','city','purpose','event',
    'target_date',current_date+1,'age_limit','adult_only','description','test','visibility','public','banner_gradient','test','source_x_id','12345');
  slots jsonb := '[
    {"id":"aaaaaaaa-aaaa-4aaa-9aaa-aaaaaaaaaaa1","character_name":"A","status":"filled","role_type":"cosplayer","matched_handle":"guest_test","note":""},
    {"id":"aaaaaaaa-aaaa-4aaa-9aaa-aaaaaaaaaaa2","character_name":"B","status":"open","role_type":"cosplayer","matched_handle":null,"note":""}
  ]'::jsonb;
  bad jsonb;
  prof jsonb := jsonb_build_object('id',actor,'nickname','Updated','roles',array['cosplayer'],'main_genres',array['game']);
  intro jsonb := '{"play_style":"즐코 위주","social_tags":["photo"],"avoid_notes":"","headline":"hello"}';
begin
  assert not exists (select 1 from public.users where id='33333333-3333-4333-9333-333333333333');
  perform public.save_profile(prof,intro);
  assert (select nickname from public.users where id=actor) = 'Updated';
  assert (select visibility from public.users where id=actor) = 'public';
  begin
    perform public.save_profile(prof || '{"nickname":"Invalid"}',intro || '{"play_style":"invalid"}');
    raise exception 'bad tendency accepted';
  exception when check_violation then null;
  end;
  assert (select nickname from public.users where id=actor) = 'Updated';
  perform public.save_team_post(team_id,true,team_data,slots,'[]');
  perform public.save_team_post(team_id,false,team_data || '{"title":"Second"}',slots,slots);
  assert (select count(*) from public.team_slots where team_post_id=team_id) = 2;
  assert (select matched_user_id from public.team_slots where team_post_id=team_id and status='filled') = '22222222-2222-4222-9222-222222222222';
  bad := jsonb_set(jsonb_set(slots,'{0,character_name}','"Changed"'),'{1,status}','"invalid"');
  begin
    perform public.save_team_post(team_id,false,team_data,bad,slots);
    raise exception 'invalid slot accepted';
  exception when check_violation then null;
  end;
  assert (select title from public.team_posts where id=team_id) = 'Second';
  assert (select character_name from public.team_slots where team_post_id=team_id and status='filled') = 'A';
  assert (select count(*) from public.team_slots where team_post_id=team_id) = 2;
  perform public.register_pro_profile('bbbbbbbb-bbbb-4bbb-9bbb-bbbbbbbbbbbb',
    jsonb_build_object('user_id',actor,'shop_name','My shop','title','title','category','makeup','region','city','summary','summary',
      'price_items','[]'::jsonb,'portfolio_samples','[]'::jsonb,'style_tags',array['test'],'available_event_slugs',array['test'],
      'available_dates_label','test','lead_time','one day','base_price_label','test','visibility','public'),null,null);
  update public.pro_profiles set paused=true where user_id=actor;
  assert (select shop_name from public.pro_profiles where user_id=actor)='My shop';
end$$;
set local request.jwt.claim.sub = '22222222-2222-4222-9222-222222222222';
do $$
declare
  owner_id uuid := '11111111-1111-4111-9111-111111111111';
  team_url text := '/team/aaaaaaaa-aaaa-4aaa-9aaa-aaaaaaaaaaaa';
  call_id uuid := gen_random_uuid();
  room uuid := gen_random_uuid();
  receipt jsonb;
  declined boolean := false;
begin
  assert not exists (select 1 from public.pro_profiles where user_id=owner_id);
  begin
    perform public.send_application(room,call_id,owner_id,'team','test',team_url,null,'hello');
  exception when raise_exception then declined := true;
  end;
  assert declined;
  assert not exists (select 1 from public.chat_rooms where id=room);
  update public.users set age_group='adult' where id=auth.uid();
  declined := false;
  begin
    perform public.send_application(room,call_id,owner_id,'pro','test','/pro/makeup#bbbbbbbb-bbbb-4bbb-9bbb-bbbbbbbbbbbb',null,'hello');
  exception when raise_exception then declined := true;
  end;
  assert declined;
  assert not exists (select 1 from public.chat_rooms where id=room);
  begin
    perform public.send_application(room,call_id,owner_id,'team','test',team_url,null,repeat('x',2001));
    raise exception 'oversize message accepted';
  exception when check_violation then null;
  end;
  assert not exists (select 1 from public.chat_rooms where id=room);
  receipt := public.send_application(room,call_id,owner_id,'team','test',team_url,null,'hello');
  assert receipt->>'room_id'=room::text;
  assert public.send_application(room,call_id,owner_id,'team','test',team_url,null,'hello')=receipt;
  assert (select count(*) from public.chat_messages where room_id=room) = 1;
  assert (select last_message_at from public.chat_rooms where id=room) is not null;
end$$;
set local request.jwt.claim.sub = '11111111-1111-4111-9111-111111111111';
do $$begin
  assert exists (select 1 from public.chat_messages where sender_id='22222222-2222-4222-9222-222222222222' and body='hello');
end$$;
rollback;
select 'profile, privacy, reports, roles, rollback, eligibility, paused provider and chat retry checks passed' as result;
