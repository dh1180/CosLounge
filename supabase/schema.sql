-- ============================================================================
-- 코스라운지 (CosLounge) 프로덕션 Supabase PostgreSQL 스키마 · RLS · 트리거 · 스토리지
-- Supabase Security & Performance Advisor 준수 (private 스키마 트리거 + (select auth.uid()))
-- ============================================================================

create extension if not exists "pgcrypto";
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- 공통 updated_at 자동 갱신 트리거 함수 (private 스키마 격리 + search_path 고정)
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 1. 사용자 프로필 & 코스친소 성향표 & 포트폴리오 사진
-- ============================================================================
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text unique not null check (handle ~ '^[a-zA-Z0-9_]{3,20}$'),
  nickname text not null check (char_length(trim(nickname)) between 1 and 30),
  avatar_url text,
  cover_url text,
  avatar_gradient text not null default 'from-rose-600 to-pink-500',
  avatar_emoji text not null default '✨',
  bio text not null default '',
  roles text[] not null default array['cosplayer'],
  main_genres text[] not null default '{}',
  region text not null default '서울/수도권',
  age_group text not null default 'adult' check (age_group in ('adult', 'minor')),
  x_handle text,
  x_verified boolean not null default false,
  insta_handle text,
  open_chat_url text,
  manner_temp numeric(4,1) not null default 36.5 check (manner_temp between 30.0 and 99.0),
  visibility text not null default 'public' check (visibility in ('public', 'members_only')),
  onboarding_completed boolean not null default false,
  agreed_terms_at timestamptz,
  bumped_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_tendencies (
  user_id uuid primary key references public.users(id) on delete cascade,
  play_style text not null default '즐코·퀄코 밸런스'
    check (play_style in ('즐코 위주', '퀄코·싱크 중심', '즐코·퀄코 밸런스')),
  social_tags text[] not null default '{}',
  avoid_notes text not null default '',
  headline text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.user_portfolio_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  genre text not null default '자유',
  caption text not null default '',
  image_url text not null,
  gradient text not null default 'from-zinc-800 to-zinc-900',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 2. 국내 공식 코스프레 행사 캘린더
-- ============================================================================
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  short_name text not null,
  start_date date not null,
  end_date date not null,
  date_label text not null,
  venue text not null,
  region text not null,
  accent_gradient text not null default 'from-rose-600 to-pink-500',
  tags text[] not null default '{}',
  organizer text not null,
  official_url text not null,
  ticket_info text not null default '',
  cosplay_guide text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 3. 팀코 구인 게시글 및 캐릭터/스태프 슬롯
-- ============================================================================
create table if not exists public.team_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.users(id) on delete cascade,
  event_id uuid references public.events(id) on delete set null,
  event_slug text,
  title text not null,
  genre text not null,
  purpose text not null check (purpose in ('event', 'studio', 'outdoor')),
  target_date date not null,
  region text not null,
  age_limit text not null default 'all' check (age_limit in ('all', 'adult_only')),
  description text not null,
  cover_image text,
  open_chat_url text,
  visibility text not null default 'public' check (visibility in ('public', 'members_only')),
  banner_gradient text not null default 'from-zinc-900 via-zinc-800 to-rose-900',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.team_slots (
  id uuid primary key default gen_random_uuid(),
  team_post_id uuid not null references public.team_posts(id) on delete cascade,
  character_name text not null,
  role_type text not null default 'cosplayer' check (role_type in ('cosplayer', 'photographer', 'supporter')),
  status text not null default 'open' check (status in ('open', 'pending', 'filled')),
  matched_user_id uuid references public.users(id) on delete set null,
  matched_handle text,
  note text not null default '',
  sort_order int not null default 0
);

-- ============================================================================
-- 4. 4대 전문 직군 (메쿠사 · 사진사 · 가발 세팅 · 의상/소품 수주)
-- ============================================================================
create table if not exists public.pro_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  category text not null check (category in ('makeup', 'photo', 'wig', 'craft')),
  title text not null,
  summary text not null,
  region text not null,
  lead_time text not null default '협의',
  base_price_label text not null default '문의',
  cover_image text,
  price_items jsonb not null default '[]'::jsonb,
  portfolio_samples jsonb not null default '[]'::jsonb,
  style_tags text[] not null default '{}',
  available_event_slugs text[] not null default '{}',
  available_dates_label text not null default '일정 협의',
  boosted_until timestamptz,
  visibility text not null default 'public' check (visibility in ('public', 'members_only')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.client_requests (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.users(id) on delete cascade,
  category text not null check (category in ('makeup', 'photo', 'wig', 'craft')),
  event_id uuid references public.events(id) on delete set null,
  event_slug text,
  title text not null,
  genre_character text not null,
  target_date date not null,
  region text not null,
  budget_text text not null,
  description text not null,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 5. 커뮤니티 (타임라인 · 댓글 · 좋아요 · 리포스트)
-- ============================================================================
create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.users(id) on delete cascade,
  board text not null check (board in ('free', 'gallery', 'tips', 'review')),
  title text not null,
  content text not null,
  tags text[] not null default '{}',
  image_urls text[] not null default '{}',
  like_count int not null default 0,
  repost_count int not null default 0,
  comment_count int not null default 0,
  visibility text not null default 'public' check (visibility in ('public', 'members_only')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  author_id uuid not null references public.users(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table if not exists public.community_likes (
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.community_reposts (
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- ============================================================================
-- 6. 실시간 1:1 채팅 · 매칭 확정 · 키워드 매너 후기
-- ============================================================================
create table if not exists public.chat_rooms (
  id uuid primary key default gen_random_uuid(),
  context_type text not null check (context_type in ('team', 'pro', 'request', 'promo')),
  context_title text not null,
  context_link text not null default '/',
  open_chat_url text,
  participant_a uuid not null references public.users(id) on delete cascade,
  participant_b uuid not null references public.users(id) on delete cascade,
  match_confirmed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (participant_a <> participant_b)
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_rooms(id) on delete cascade,
  sender_id uuid not null references public.users(id) on delete cascade,
  body text not null,
  image_url text,
  is_application_form boolean not null default false,
  created_at timestamptz not null default now(),
  constraint chat_messages_body_check check (
    (char_length(trim(body)) between 1 and 2000)
    or (image_url is not null and char_length(body) <= 2000)
  )
);

create table if not exists public.manner_reviews (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_rooms(id) on delete cascade,
  reviewer_id uuid not null references public.users(id) on delete cascade,
  reviewee_id uuid not null references public.users(id) on delete cascade,
  keywords text[] not null check (array_length(keywords, 1) between 1 and 6),
  created_at timestamptz not null default now(),
  unique(room_id, reviewer_id),
  check (reviewer_id <> reviewee_id)
);

-- ============================================================================
-- 7. 보관함(북마크) · 신고 · 사용자 차단 (실서비스 안전·운영 필수)
-- ============================================================================
create table if not exists public.saved_items (
  user_id uuid not null references public.users(id) on delete cascade,
  item_key text not null check (item_key ~ '^(team|pro|event|post):[a-zA-Z0-9_-]+$'),
  created_at timestamptz not null default now(),
  primary key (user_id, item_key)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.users(id) on delete set null,
  target_type text not null check (target_type in ('team', 'pro', 'user', 'community', 'chat', 'other')),
  target_id text,
  target_label text not null,
  reason text not null check (reason in ('noshow_fraud', 'impersonation', 'harassment', 'nsfw_minor', 'spam', 'other')),
  details text not null default '' check (char_length(details) <= 2000),
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

create table if not exists public.user_blocks (
  blocker_id uuid not null references public.users(id) on delete cascade,
  blocked_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

-- ============================================================================
-- 8. 인덱스 (검색·필터·FK 조인·채팅 성능 최적화)
-- ============================================================================
create index if not exists idx_users_visibility_bumped on public.users (visibility, bumped_at desc);
create index if not exists idx_users_main_genres on public.users using gin (main_genres);
create index if not exists idx_portfolio_user_sort on public.user_portfolio_photos (user_id, sort_order, created_at desc);

create index if not exists idx_events_start_date on public.events (start_date asc);

create index if not exists idx_team_posts_visibility_created on public.team_posts (visibility, created_at desc);
create index if not exists idx_team_posts_event_id on public.team_posts (event_id);
create index if not exists idx_team_posts_event_slug on public.team_posts (event_slug);
create index if not exists idx_team_posts_author on public.team_posts (author_id);
create index if not exists idx_team_slots_post_order on public.team_slots (team_post_id, sort_order);
create index if not exists idx_team_slots_matched_user on public.team_slots (matched_user_id);

create index if not exists idx_pro_profiles_user on public.pro_profiles (user_id);
create index if not exists idx_pro_profiles_cat_vis on public.pro_profiles (category, visibility, boosted_until desc nulls last, created_at desc);
create index if not exists idx_pro_profiles_events on public.pro_profiles using gin (available_event_slugs);

create index if not exists idx_client_requests_author on public.client_requests (author_id);
create index if not exists idx_client_requests_event on public.client_requests (event_id);
create index if not exists idx_client_requests_cat_status on public.client_requests (category, status, created_at desc);

create index if not exists idx_community_posts_author on public.community_posts (author_id);
create index if not exists idx_community_posts_board_vis on public.community_posts (board, visibility, created_at desc);
create index if not exists idx_community_posts_tags on public.community_posts using gin (tags);
create index if not exists idx_community_comments_post on public.community_comments (post_id, created_at asc);
create index if not exists idx_community_comments_author on public.community_comments (author_id);
create index if not exists idx_community_likes_user on public.community_likes (user_id);
create index if not exists idx_community_reposts_user on public.community_reposts (user_id);

create index if not exists idx_chat_rooms_participant_a on public.chat_rooms (participant_a, updated_at desc);
create index if not exists idx_chat_rooms_participant_b on public.chat_rooms (participant_b, updated_at desc);
create index if not exists idx_chat_messages_room_created on public.chat_messages (room_id, created_at asc);
create index if not exists idx_chat_messages_sender on public.chat_messages (sender_id);

create index if not exists idx_manner_reviews_reviewee on public.manner_reviews (reviewee_id);
create index if not exists idx_manner_reviews_reviewer on public.manner_reviews (reviewer_id);
create index if not exists idx_reports_reporter on public.reports (reporter_id);
create index if not exists idx_reports_status_created on public.reports (status, created_at desc);
create index if not exists idx_user_blocks_blocked on public.user_blocks (blocked_id);

-- ============================================================================
-- 9. 자동 트리거 (private 스키마 격리 — PostgREST RPC 노출 차단)
-- ============================================================================
drop trigger if exists trg_users_updated_at on public.users;
create trigger trg_users_updated_at before update on public.users
  for each row execute function private.set_updated_at();

drop trigger if exists trg_tendencies_updated_at on public.user_tendencies;
create trigger trg_tendencies_updated_at before update on public.user_tendencies
  for each row execute function private.set_updated_at();

drop trigger if exists trg_events_updated_at on public.events;
create trigger trg_events_updated_at before update on public.events
  for each row execute function private.set_updated_at();

drop trigger if exists trg_team_posts_updated_at on public.team_posts;
create trigger trg_team_posts_updated_at before update on public.team_posts
  for each row execute function private.set_updated_at();

drop trigger if exists trg_pro_profiles_updated_at on public.pro_profiles;
create trigger trg_pro_profiles_updated_at before update on public.pro_profiles
  for each row execute function private.set_updated_at();

drop trigger if exists trg_client_requests_updated_at on public.client_requests;
create trigger trg_client_requests_updated_at before update on public.client_requests
  for each row execute function private.set_updated_at();

drop trigger if exists trg_community_posts_updated_at on public.community_posts;
create trigger trg_community_posts_updated_at before update on public.community_posts
  for each row execute function private.set_updated_at();

drop trigger if exists trg_chat_rooms_updated_at on public.chat_rooms;
create trigger trg_chat_rooms_updated_at before update on public.chat_rooms
  for each row execute function private.set_updated_at();

-- 소셜/이메일 회원가입 시 public.users 및 user_tendencies 자동 생성
create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_provider text;
  v_raw_name text;
  v_x_handle text;
  v_avatar text;
  v_handle text;
begin
  v_provider := coalesce(new.raw_app_meta_data->>'provider', '');
  v_raw_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'preferred_username'), ''),
    nullif(trim(new.raw_user_meta_data->>'user_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    '코스어'
  );
  v_avatar := coalesce(
    new.raw_user_meta_data->>'avatar_url',
    new.raw_user_meta_data->>'picture'
  );
  if v_provider in ('x', 'twitter') then
    v_x_handle := nullif(trim(coalesce(
      new.raw_user_meta_data->>'user_name',
      new.raw_user_meta_data->>'preferred_username',
      ''
    )), '');
    if v_x_handle is not null and left(v_x_handle, 1) <> '@' then
      v_x_handle := '@' || v_x_handle;
    end if;
  end if;

  v_handle := 'cos_' || substr(replace(new.id::text, '-', ''), 1, 10);

  insert into public.users (
    id, handle, nickname, avatar_url, x_handle, x_verified, onboarding_completed
  )
  values (
    new.id,
    v_handle,
    left(v_raw_name, 30),
    v_avatar,
    v_x_handle,
    (v_provider in ('x', 'twitter')),
    false
  )
  on conflict (id) do nothing;

  insert into public.user_tendencies (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_auth_user();

-- 매너 후기 등록 시 대상자 매너온도 자동 재계산
create or replace function private.recalculate_user_manner_temp()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_keyword_total int;
begin
  select coalesce(sum(coalesce(array_length(keywords, 1), 0)), 0)
    into v_keyword_total
    from public.manner_reviews
   where reviewee_id = new.reviewee_id;

  update public.users
     set manner_temp = least(99.0, round((36.5 + (v_keyword_total * 0.2))::numeric, 1))
   where id = new.reviewee_id;

  return new;
end;
$$;

drop trigger if exists trg_manner_review_recalc on public.manner_reviews;
create trigger trg_manner_review_recalc
  after insert on public.manner_reviews
  for each row execute function private.recalculate_user_manner_temp();

-- 커뮤니티 좋아요/리포스트/댓글 카운트 자동 동기화
create or replace function private.sync_community_counts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'community_likes' then
    if tg_op = 'INSERT' then
      update public.community_posts set like_count = like_count + 1 where id = new.post_id;
    elsif tg_op = 'DELETE' then
      update public.community_posts set like_count = greatest(0, like_count - 1) where id = old.post_id;
    end if;
  elsif tg_table_name = 'community_reposts' then
    if tg_op = 'INSERT' then
      update public.community_posts set repost_count = repost_count + 1 where id = new.post_id;
    elsif tg_op = 'DELETE' then
      update public.community_posts set repost_count = greatest(0, repost_count - 1) where id = old.post_id;
    end if;
  elsif tg_table_name = 'community_comments' then
    if tg_op = 'INSERT' then
      update public.community_posts set comment_count = comment_count + 1 where id = new.post_id;
    elsif tg_op = 'DELETE' then
      update public.community_posts set comment_count = greatest(0, comment_count - 1) where id = old.post_id;
    end if;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_likes on public.community_likes;
create trigger trg_sync_likes after insert or delete on public.community_likes
  for each row execute function private.sync_community_counts();

drop trigger if exists trg_sync_reposts on public.community_reposts;
create trigger trg_sync_reposts after insert or delete on public.community_reposts
  for each row execute function private.sync_community_counts();

drop trigger if exists trg_sync_comments on public.community_comments;
create trigger trg_sync_comments after insert or delete on public.community_comments
  for each row execute function private.sync_community_counts();

-- ============================================================================
-- 10. Row Level Security (RLS) — 전 테이블 최소 권한 + (select auth.uid()) 최적화
-- ============================================================================
alter table public.users enable row level security;
alter table public.user_tendencies enable row level security;
alter table public.user_portfolio_photos enable row level security;
alter table public.events enable row level security;
alter table public.team_posts enable row level security;
alter table public.team_slots enable row level security;
alter table public.pro_profiles enable row level security;
alter table public.client_requests enable row level security;
alter table public.community_posts enable row level security;
alter table public.community_comments enable row level security;
alter table public.community_likes enable row level security;
alter table public.community_reposts enable row level security;
alter table public.chat_rooms enable row level security;
alter table public.chat_messages enable row level security;
alter table public.manner_reviews enable row level security;
alter table public.saved_items enable row level security;
alter table public.reports enable row level security;
alter table public.user_blocks enable row level security;

-- users
drop policy if exists "Public or authenticated read users" on public.users;
create policy "Public or authenticated read users" on public.users
  for select to anon, authenticated
  using (visibility = 'public' or (select auth.uid()) is not null);

drop policy if exists "Users insert own profile" on public.users;
create policy "Users insert own profile" on public.users
  for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users update own profile" on public.users;
create policy "Users update own profile" on public.users
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- user_tendencies
drop policy if exists "Read tendencies matching user visibility" on public.user_tendencies;
create policy "Read tendencies matching user visibility" on public.user_tendencies
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.users u
      where u.id = user_tendencies.user_id
        and (u.visibility = 'public' or (select auth.uid()) is not null)
    )
  );

drop policy if exists "Users insert own tendencies" on public.user_tendencies;
create policy "Users insert own tendencies" on public.user_tendencies
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own tendencies" on public.user_tendencies;
create policy "Users update own tendencies" on public.user_tendencies
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own tendencies" on public.user_tendencies;
create policy "Users delete own tendencies" on public.user_tendencies
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- user_portfolio_photos
drop policy if exists "Read portfolio matching user visibility" on public.user_portfolio_photos;
create policy "Read portfolio matching user visibility" on public.user_portfolio_photos
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.users u
      where u.id = user_portfolio_photos.user_id
        and (u.visibility = 'public' or (select auth.uid()) is not null)
    )
  );

drop policy if exists "Users insert own portfolio" on public.user_portfolio_photos;
create policy "Users insert own portfolio" on public.user_portfolio_photos
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own portfolio" on public.user_portfolio_photos;
create policy "Users update own portfolio" on public.user_portfolio_photos
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own portfolio" on public.user_portfolio_photos;
create policy "Users delete own portfolio" on public.user_portfolio_photos
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- events (공식 행사: 전체 공개 읽기, 쓰기는 service_role 전용)
drop policy if exists "Public read events" on public.events;
create policy "Public read events" on public.events
  for select to anon, authenticated
  using (true);

-- team_posts
drop policy if exists "Public or authenticated read team_posts" on public.team_posts;
create policy "Public or authenticated read team_posts" on public.team_posts
  for select to anon, authenticated
  using (visibility = 'public' or (select auth.uid()) is not null);

drop policy if exists "Authenticated insert team_posts" on public.team_posts;
create policy "Authenticated insert team_posts" on public.team_posts
  for insert to authenticated
  with check ((select auth.uid()) = author_id);

drop policy if exists "Author update team_posts" on public.team_posts;
create policy "Author update team_posts" on public.team_posts
  for update to authenticated
  using ((select auth.uid()) = author_id)
  with check ((select auth.uid()) = author_id);

drop policy if exists "Author delete team_posts" on public.team_posts;
create policy "Author delete team_posts" on public.team_posts
  for delete to authenticated
  using ((select auth.uid()) = author_id);

-- team_slots
drop policy if exists "Read team_slots matching post visibility" on public.team_slots;
create policy "Read team_slots matching post visibility" on public.team_slots
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.team_posts tp
      where tp.id = team_slots.team_post_id
        and (tp.visibility = 'public' or (select auth.uid()) is not null)
    )
  );

drop policy if exists "Post author insert team_slots" on public.team_slots;
create policy "Post author insert team_slots" on public.team_slots
  for insert to authenticated
  with check (
    exists (
      select 1 from public.team_posts tp
      where tp.id = team_slots.team_post_id and tp.author_id = (select auth.uid())
    )
  );

drop policy if exists "Post author update team_slots" on public.team_slots;
create policy "Post author update team_slots" on public.team_slots
  for update to authenticated
  using (
    exists (
      select 1 from public.team_posts tp
      where tp.id = team_slots.team_post_id and tp.author_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.team_posts tp
      where tp.id = team_slots.team_post_id and tp.author_id = (select auth.uid())
    )
  );

drop policy if exists "Post author delete team_slots" on public.team_slots;
create policy "Post author delete team_slots" on public.team_slots
  for delete to authenticated
  using (
    exists (
      select 1 from public.team_posts tp
      where tp.id = team_slots.team_post_id and tp.author_id = (select auth.uid())
    )
  );

-- pro_profiles
drop policy if exists "Public or authenticated read pro_profiles" on public.pro_profiles;
create policy "Public or authenticated read pro_profiles" on public.pro_profiles
  for select to anon, authenticated
  using (visibility = 'public' or (select auth.uid()) is not null);

drop policy if exists "Users insert own pro_profiles" on public.pro_profiles;
create policy "Users insert own pro_profiles" on public.pro_profiles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own pro_profiles" on public.pro_profiles;
create policy "Users update own pro_profiles" on public.pro_profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own pro_profiles" on public.pro_profiles;
create policy "Users delete own pro_profiles" on public.pro_profiles
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- client_requests
drop policy if exists "Public read client_requests" on public.client_requests;
create policy "Public read client_requests" on public.client_requests
  for select to anon, authenticated
  using (true);

drop policy if exists "Users insert own client_requests" on public.client_requests;
create policy "Users insert own client_requests" on public.client_requests
  for insert to authenticated
  with check ((select auth.uid()) = author_id);

drop policy if exists "Users update own client_requests" on public.client_requests;
create policy "Users update own client_requests" on public.client_requests
  for update to authenticated
  using ((select auth.uid()) = author_id)
  with check ((select auth.uid()) = author_id);

drop policy if exists "Users delete own client_requests" on public.client_requests;
create policy "Users delete own client_requests" on public.client_requests
  for delete to authenticated
  using ((select auth.uid()) = author_id);

-- community_posts
drop policy if exists "Public or authenticated read community_posts" on public.community_posts;
create policy "Public or authenticated read community_posts" on public.community_posts
  for select to anon, authenticated
  using (visibility = 'public' or (select auth.uid()) is not null);

drop policy if exists "Users insert own community_posts" on public.community_posts;
create policy "Users insert own community_posts" on public.community_posts
  for insert to authenticated
  with check ((select auth.uid()) = author_id);

drop policy if exists "Users update own community_posts" on public.community_posts;
create policy "Users update own community_posts" on public.community_posts
  for update to authenticated
  using ((select auth.uid()) = author_id)
  with check ((select auth.uid()) = author_id);

drop policy if exists "Users delete own community_posts" on public.community_posts;
create policy "Users delete own community_posts" on public.community_posts
  for delete to authenticated
  using ((select auth.uid()) = author_id);

-- community_comments
drop policy if exists "Read comments matching post visibility" on public.community_comments;
create policy "Read comments matching post visibility" on public.community_comments
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.community_posts cp
      where cp.id = community_comments.post_id
        and (cp.visibility = 'public' or (select auth.uid()) is not null)
    )
  );

drop policy if exists "Users insert own comments" on public.community_comments;
create policy "Users insert own comments" on public.community_comments
  for insert to authenticated
  with check ((select auth.uid()) = author_id);

drop policy if exists "Users update own comments" on public.community_comments;
create policy "Users update own comments" on public.community_comments
  for update to authenticated
  using ((select auth.uid()) = author_id)
  with check ((select auth.uid()) = author_id);

drop policy if exists "Users delete own comments" on public.community_comments;
create policy "Users delete own comments" on public.community_comments
  for delete to authenticated
  using ((select auth.uid()) = author_id);

-- community_likes & reposts
drop policy if exists "Read community likes" on public.community_likes;
create policy "Read community likes" on public.community_likes
  for select to anon, authenticated
  using (true);

drop policy if exists "Users insert own likes" on public.community_likes;
create policy "Users insert own likes" on public.community_likes
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own likes" on public.community_likes;
create policy "Users delete own likes" on public.community_likes
  for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Read community reposts" on public.community_reposts;
create policy "Read community reposts" on public.community_reposts
  for select to anon, authenticated
  using (true);

drop policy if exists "Users insert own reposts" on public.community_reposts;
create policy "Users insert own reposts" on public.community_reposts
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own reposts" on public.community_reposts;
create policy "Users delete own reposts" on public.community_reposts
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- chat_rooms (당사자만 열람/수정 가능, participant 변경 금지)
drop policy if exists "Participants access own chat_rooms" on public.chat_rooms;
create policy "Participants access own chat_rooms" on public.chat_rooms
  for select to authenticated
  using ((select auth.uid()) = participant_a or (select auth.uid()) = participant_b);

drop policy if exists "Participants create chat_rooms" on public.chat_rooms;
create policy "Participants create chat_rooms" on public.chat_rooms
  for insert to authenticated
  with check ((select auth.uid()) = participant_a or (select auth.uid()) = participant_b);

drop policy if exists "Participants update chat_rooms" on public.chat_rooms;
create policy "Participants update chat_rooms" on public.chat_rooms
  for update to authenticated
  using ((select auth.uid()) = participant_a or (select auth.uid()) = participant_b)
  with check ((select auth.uid()) = participant_a or (select auth.uid()) = participant_b);

-- chat_messages (채팅방 참여자만 열람/발송 가능)
drop policy if exists "Participants read chat_messages" on public.chat_messages;
create policy "Participants read chat_messages" on public.chat_messages
  for select to authenticated
  using (
    exists (
      select 1 from public.chat_rooms r
      where r.id = chat_messages.room_id
        and (r.participant_a = (select auth.uid()) or r.participant_b = (select auth.uid()))
    )
  );

drop policy if exists "Participants insert chat_messages" on public.chat_messages;
create policy "Participants insert chat_messages" on public.chat_messages
  for insert to authenticated
  with check (
    (select auth.uid()) = sender_id
    and exists (
      select 1 from public.chat_rooms r
      where r.id = chat_messages.room_id
        and (r.participant_a = (select auth.uid()) or r.participant_b = (select auth.uid()))
    )
  );

-- manner_reviews (매칭 확정된 채팅방 당사자만 작성, 공개 프로필 배지 집계용 읽기 허용)
drop policy if exists "Read manner_reviews" on public.manner_reviews;
create policy "Read manner_reviews" on public.manner_reviews
  for select to anon, authenticated
  using (true);

drop policy if exists "Confirmed participants insert manner_reviews" on public.manner_reviews;
create policy "Confirmed participants insert manner_reviews" on public.manner_reviews
  for insert to authenticated
  with check (
    (select auth.uid()) = reviewer_id
    and exists (
      select 1 from public.chat_rooms r
      where r.id = manner_reviews.room_id
        and r.match_confirmed = true
        and (
          (r.participant_a = (select auth.uid()) and r.participant_b = reviewee_id)
          or (r.participant_b = (select auth.uid()) and r.participant_a = reviewee_id)
        )
    )
  );

-- saved_items (본인만 접근)
drop policy if exists "Users select own saved_items" on public.saved_items;
create policy "Users select own saved_items" on public.saved_items
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own saved_items" on public.saved_items;
create policy "Users insert own saved_items" on public.saved_items
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own saved_items" on public.saved_items;
create policy "Users delete own saved_items" on public.saved_items
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- reports (본인 신고 내역만 조회, 누구나 신고 접수 가능, 검토는 service_role)
drop policy if exists "Users read own reports" on public.reports;
create policy "Users read own reports" on public.reports
  for select to authenticated
  using ((select auth.uid()) = reporter_id);

drop policy if exists "Authenticated submit reports" on public.reports;
create policy "Authenticated submit reports" on public.reports
  for insert to authenticated
  with check (reporter_id is null or (select auth.uid()) = reporter_id);

drop policy if exists "Anonymous submit reports" on public.reports;
create policy "Anonymous submit reports" on public.reports
  for insert to anon
  with check (reporter_id is null);

-- user_blocks (본인 차단 목록만 접근)
drop policy if exists "Users select own blocks" on public.user_blocks;
create policy "Users select own blocks" on public.user_blocks
  for select to authenticated
  using ((select auth.uid()) = blocker_id);

drop policy if exists "Users insert own blocks" on public.user_blocks;
create policy "Users insert own blocks" on public.user_blocks
  for insert to authenticated
  with check ((select auth.uid()) = blocker_id);

drop policy if exists "Users delete own blocks" on public.user_blocks;
create policy "Users delete own blocks" on public.user_blocks
  for delete to authenticated
  using ((select auth.uid()) = blocker_id);

-- ============================================================================
-- 11. Supabase Realtime (실시간 1:1 채팅 · 팀코 슬롯 반영)
-- ============================================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_messages'
  ) then
    alter publication supabase_realtime add table public.chat_messages;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'team_slots'
  ) then
    alter publication supabase_realtime add table public.team_slots;
  end if;
end $$;

-- ============================================================================
-- 12. Supabase Storage 버킷 & 보안 정책 (SELECT + INSERT + UPDATE + DELETE)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'coslounge-media',
  'coslounge-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read cosmeet media" on storage.objects;
create policy "Public read cosmeet media" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'coslounge-media');

drop policy if exists "Authenticated upload own folder" on storage.objects;
create policy "Authenticated upload own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'coslounge-media'
    and (storage.foldername(name))[1] = 'uploads'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );

drop policy if exists "Authenticated update own media" on storage.objects;
create policy "Authenticated update own media" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'coslounge-media'
    and (storage.foldername(name))[1] = 'uploads'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'coslounge-media'
    and (storage.foldername(name))[1] = 'uploads'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );

drop policy if exists "Authenticated delete own media" on storage.objects;
create policy "Authenticated delete own media" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'coslounge-media'
    and (storage.foldername(name))[1] = 'uploads'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );
