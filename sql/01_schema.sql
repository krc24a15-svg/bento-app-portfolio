
-- ------------------------------------------------------------
-- bentos : ほぼ現状のままでOK
--   id は uuid のまま。app/menu/page.tsx は DB の id をそのまま
--   カート → orders.bento_id に渡すので uuid が正しい。
--   （data/bento.ts の 'a1' などは Supabase 導入前の静的データ）
--   image_url は '/images/a1.jpg' 形式必須。先頭の英字 a〜e が
--   メニュー画面のグループ判定に使われる。
-- ------------------------------------------------------------
create table if not exists public.bentos (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  price        integer not null,
  description  text,
  image_url    text,
  is_available boolean not null default true,
  created_at   timestamptz not null default timezone('utc'::text, now())
);

alter table public.bentos add column if not exists description  text;
alter table public.bentos add column if not exists image_url    text;
alter table public.bentos add column if not exists is_available boolean not null default true;

-- 03_seed.sql を何度流しても重複しないよう image_url を自然キーにする
create unique index if not exists bentos_image_url_key on public.bentos (image_url);


-- ------------------------------------------------------------
-- users : 現状のままでOK（列名はコードと一致済み）
--   ※ 全列 NOT NULL のため、app/confirm/page.tsx が
--     phone_number に '' を入れている点に依存しています。
-- ------------------------------------------------------------
create table if not exists public.users (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  department   text not null,
  grade        text not null,
  class_name   text not null,
  phone_number text not null,
  created_at   timestamptz not null default timezone('utc'::text, now())
);

create index if not exists users_phone_number_idx on public.users (phone_number);


-- ------------------------------------------------------------
-- orders : ★ここが本命★ 列名がコードと食い違っています
--   count          → quantity
--   building       → pickup_location
--   scheduled_date → pickup_date
--   total_price    → 存在しないので追加
--   status         → 'PENDING' (大文字) を 'pending' に統一
-- ------------------------------------------------------------
-- ⚠️ 下の on delete cascade は 16_orders_fk_restrict.sql で restrict に変更済み。
--    ここは初期構築時の記録として残してあるだけで、**現在の状態ではない**。
--    新しく環境を作る場合も 16 まで流すこと。
create table if not exists public.orders (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid references public.users(id)  on delete cascade,
  bento_id        uuid references public.bentos(id) on delete cascade,
  quantity        integer not null default 1,
  total_price     integer not null default 0,
  pickup_location text not null,
  pickup_date     date not null,
  status          text not null default 'pending',
  created_at      timestamptz not null default timezone('utc'::text, now())
);

do $$
declare
  has_old boolean;
  has_new boolean;
begin
  -- count → quantity
  select exists (select 1 from information_schema.columns
                 where table_schema='public' and table_name='orders' and column_name='count'),
         exists (select 1 from information_schema.columns
                 where table_schema='public' and table_name='orders' and column_name='quantity')
    into has_old, has_new;
  if has_old and not has_new then
    alter table public.orders rename column "count" to quantity;
  end if;

  -- building → pickup_location
  select exists (select 1 from information_schema.columns
                 where table_schema='public' and table_name='orders' and column_name='building'),
         exists (select 1 from information_schema.columns
                 where table_schema='public' and table_name='orders' and column_name='pickup_location')
    into has_old, has_new;
  if has_old and not has_new then
    alter table public.orders rename column building to pickup_location;
  end if;

  -- scheduled_date → pickup_date
  select exists (select 1 from information_schema.columns
                 where table_schema='public' and table_name='orders' and column_name='scheduled_date'),
         exists (select 1 from information_schema.columns
                 where table_schema='public' and table_name='orders' and column_name='pickup_date')
    into has_old, has_new;
  if has_old and not has_new then
    alter table public.orders rename column scheduled_date to pickup_date;
  end if;
end $$;

-- 不足カラムの追加
alter table public.orders add column if not exists quantity    integer not null default 1;
alter table public.orders add column if not exists total_price integer not null default 0;

-- status を小文字に統一（コードは 'pending' / 'completed' で読み書きします）
update public.orders set status = lower(status) where status <> lower(status);
alter table public.orders alter column status set default 'pending';

do $$
begin
  if not exists (select 1 from pg_constraint
                 where conname = 'orders_status_check' and conrelid = 'public.orders'::regclass) then
    alter table public.orders
      add constraint orders_status_check check (status in ('pending','completed'));
  end if;
end $$;

create index if not exists orders_user_id_idx         on public.orders (user_id);
create index if not exists orders_bento_id_idx        on public.orders (bento_id);
create index if not exists orders_pickup_location_idx on public.orders (pickup_location);
create index if not exists orders_pickup_date_idx     on public.orders (pickup_date);
create index if not exists orders_created_at_idx      on public.orders (created_at desc);


-- ------------------------------------------------------------
-- announcements : updated_at が無く、管理画面の保存(upsert)が
--   PGRST204 で失敗します。追加します。
-- ------------------------------------------------------------
create table if not exists public.announcements (
  id         uuid primary key default gen_random_uuid(),
  text       text not null,
  start_date timestamptz,
  end_date   timestamptz,
  enabled    boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.announcements add column if not exists updated_at timestamptz default now();

create index if not exists announcements_created_at_idx on public.announcements (created_at desc);
