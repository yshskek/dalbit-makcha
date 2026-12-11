-- 달빛막차 DB 스키마 (Supabase / PostgreSQL)
-- Supabase 대시보드 SQL Editor에 붙여넣어 실행. 본선 전까지는 deals만 써도 시연 가능.

create table if not exists stores (
  id text primary key,
  name text not null,
  category text not null check (category in ('meal','takeout','dessert','cafe','experience')),
  area text not null,
  prep_min int not null default 10,
  stay_min int not null default 0,
  wait_min int not null default 0,       -- 상인이 실시간으로 갱신
  close_kst text not null,               -- 'HH:MM'
  avg_ticket int,
  owner_id uuid references auth.users(id)
);

create table if not exists store_walk (
  store_id text references stores(id) on delete cascade,
  stop_id text not null,
  walk_min int not null,                 -- scripts/data/walk_times.py 결과
  primary key (store_id, stop_id)
);

create table if not exists deals (
  id uuid primary key default gen_random_uuid(),
  store_id text not null,
  title text not null,
  description text not null default '',
  price int not null,
  start_kst text not null,
  end_kst text not null,
  kind text not null check (kind in ('send-one','before-last','relay')),
  created_at timestamptz not null default now()
);

-- 예약(앱은 예약만, 결제는 가게에서 서울페이)
create table if not exists reservations (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid references deals(id) on delete set null,
  store_id text not null,
  stop_id text not null,
  bus_depart_at timestamptz not null,
  status text not null default 'reserved' check (status in ('reserved','visited','cancelled')),
  created_at timestamptz not null default now()
);

-- 웨이팅 송객 포인트 장부 (정산은 MVP에서 모의)
create table if not exists referral_points (
  id uuid primary key default gen_random_uuid(),
  from_store_id text not null,
  to_store_id text not null,
  points int not null,
  created_at timestamptz not null default now()
);

-- 읽기는 누구나, 쓰기는 서버(service role)만. 상인 인증을 붙이면 owner_id 기반 정책 추가.
alter table stores enable row level security;
alter table deals enable row level security;
alter table reservations enable row level security;
alter table referral_points enable row level security;
create policy "public read stores" on stores for select using (true);
create policy "public read deals" on deals for select using (true);

-- 딜 즉시 반영용 Realtime
alter publication supabase_realtime add table deals;
