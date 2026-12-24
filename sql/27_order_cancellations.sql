
create table if not exists public.order_cancellations (
  id                uuid primary key default gen_random_uuid(),
  -- 誰が（消えた予約を追えるよう、そのときの値を残す）
  user_id           uuid,
  user_name         text not null,
  phone_number      text not null,
  -- 何を
  bento_name        text not null,
  quantity          integer not null default 1,
  pickup_date       date not null,
  pickup_location   text,
  reservation_code  text,
  -- いつ消したか
  canceled_at       timestamptz not null default timezone('utc'::text, now())
);

-- 生徒の画面（直近1日ぶん）と、問い合わせのときの検索に使う
create index if not exists order_cancellations_phone_idx
  on public.order_cancellations (phone_number, canceled_at desc);
create index if not exists order_cancellations_date_idx
  on public.order_cancellations (pickup_date);

-- ブラウザからは読ませない。API（service_role）経由でのみ扱う。
-- 電話番号と氏名が入るので、anon に公開しないこと。
alter table public.order_cancellations enable row level security;

revoke all on public.order_cancellations from anon, authenticated;
grant select, insert on public.order_cancellations to service_role;

-- 確認用
-- select canceled_at, user_name, bento_name, pickup_date from public.order_cancellations order by canceled_at desc limit 20;
