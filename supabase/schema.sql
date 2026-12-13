-- 코스밋 (CosMeet) Supabase PostgreSQL 초기 스키마 및 RLS 설계
-- Phase 2 백엔드 실연동 시 Supabase SQL Editor에서 실행합니다.

create extension if not exists "pgcrypto";

-- 1. 사용자 프로필 (auth.users 연동)
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text unique not null check (handle ~ '^[a-zA-Z0-9_]{3,20}$'),
  nickname text not null,
  avatar_url text,
  bio text default '',
  roles text[] not null default array['cosplayer'], -- cosplayer, makeup, photo, wig, craft
  main_genres text[] not null default '{}',
  region text not null default '서울/수도권',
  age_group text not null default 'adult' check (age_group in ('adult', 'minor')),
  x_handle text,
  x_verified boolean not null default false,
  insta_handle text,
  open_chat_url text,
  manner_temp numeric(4,1) not null default 36.5,
  visibility text not null default 'public' check (visibility in ('public', 'members_only')),
  bumped_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- 2. 계정 홍보(코스친소) 성향표
create table public.user_tendencies (
  user_id uuid primary key references public.users(id) on delete cascade,
  play_style text not null default '즐코/밸런스', -- 즐코위주 | 퀄코/고정 | 즐코/밸런스
  social_style text[] not null default '{}', -- 흔적선팔, 맞팔환영, 행사교류, 촬영위주 등
  avoid_notes text default '',
  intro_headline text default '',
  updated_at timestamptz not null default now()
);

-- 3. 국내 서브컬처/코스프레 행사 캘린더
create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  short_name text not null,
  start_date date not null,
  end_date date not null,
  venue text not null,
  region text not null,
  tags text[] not null default '{}'
);

-- 4. 팀코 구인 게시글 및 캐릭터 슬롯
create table public.team_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.users(id) on delete cascade,
  event_id uuid references public.events(id) on delete set null,
  title text not null,
  genre text not null,
  purpose text not null check (purpose in ('event', 'studio', 'outdoor')),
  target_date date not null,
  region text not null,
  age_limit text not null default 'all' check (age_limit in ('all', 'adult_only')),
  description text not null,
  open_chat_url text,
  visibility text not null default 'public' check (visibility in ('public', 'members_only')),
  created_at timestamptz not null default now()
);

create table public.team_slots (
  id uuid primary key default gen_random_uuid(),
  team_post_id uuid not null references public.team_posts(id) on delete cascade,
  character_name text not null,
  role_type text not null default 'cosplayer' check (role_type in ('cosplayer', 'photographer', 'supporter')),
  status text not null default 'open' check (status in ('open', 'pending', 'filled')),
  matched_user_id uuid references public.users(id) on delete set null,
  matched_handle text,
  note text default '',
  sort_order int not null default 0
);

-- 5. 4대 전문 직군 (메쿠 · 사진 · 가발 · 수주) 영업 프로필 카탈로그
create table public.pro_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  category text not null check (category in ('makeup', 'photo', 'wig', 'craft')),
  title text not null,
  summary text not null,
  region text not null,
  lead_time text default '',
  price_items jsonb not null default '[]'::jsonb,
  portfolio_tags text[] not null default '{}',
  available_event_ids uuid[] not null default '{}',
  boosted_until timestamptz,
  visibility text not null default 'public' check (visibility in ('public', 'members_only')),
  created_at timestamptz not null default now()
);

-- 6. 전문 직군 코스어 구인 게시판
create table public.client_requests (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.users(id) on delete cascade,
  category text not null check (category in ('makeup', 'photo', 'wig', 'craft')),
  event_id uuid references public.events(id) on delete set null,
  title text not null,
  genre_character text not null,
  target_date date not null,
  region text not null,
  budget_text text not null,
  description text not null,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);

-- 7. 커뮤니티 게시판
create table public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.users(id) on delete cascade,
  board text not null check (board in ('free', 'gallery', 'tips', 'review')),
  title text not null,
  content text not null,
  tags text[] not null default '{}',
  like_count int not null default 0,
  comment_count int not null default 0,
  visibility text not null default 'public' check (visibility in ('public', 'members_only')),
  created_at timestamptz not null default now()
);

-- 8. 1:1 채팅방, 메시지, 매칭 확정 및 키워드 매너 후기
create table public.chat_rooms (
  id uuid primary key default gen_random_uuid(),
  context_type text not null check (context_type in ('team', 'pro', 'request', 'promo')),
  context_title text not null,
  participant_a uuid not null references public.users(id) on delete cascade,
  participant_b uuid not null references public.users(id) on delete cascade,
  match_confirmed boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_rooms(id) on delete cascade,
  sender_id uuid not null references public.users(id) on delete cascade,
  body text not null,
  is_application_form boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.manner_reviews (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_rooms(id) on delete cascade,
  reviewer_id uuid not null references public.users(id) on delete cascade,
  reviewee_id uuid not null references public.users(id) on delete cascade,
  keywords text[] not null,
  created_at timestamptz not null default now(),
  unique(room_id, reviewer_id)
);

-- RLS 활성화
alter table public.users enable row level security;
alter table public.team_posts enable row level security;
alter table public.pro_profiles enable row level security;
alter table public.client_requests enable row level security;
alter table public.community_posts enable row level security;

-- 공개 콘텐츠 조회 정책 (비회원은 public만, 로그인 회원은 members_only까지 열람 가능)
create policy "Public or authenticated read users" on public.users
  for select using (visibility = 'public' or auth.role() = 'authenticated');

create policy "Public or authenticated read team_posts" on public.team_posts
  for select using (visibility = 'public' or auth.role() = 'authenticated');

create policy "Public or authenticated read pro_profiles" on public.pro_profiles
  for select using (visibility = 'public' or auth.role() = 'authenticated');

create policy "Public read client_requests" on public.client_requests
  for select using (true);

create policy "Public or authenticated read community_posts" on public.community_posts
  for select using (visibility = 'public' or auth.role() = 'authenticated');
