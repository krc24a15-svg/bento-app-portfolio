-- ============================================================
-- 05_push.sql : アプリ通知（Web Push）用のテーブル
--
-- 生徒が「通知を許可」すると、ブラウザが端末ごとに固有の
-- 購読情報（endpoint と暗号鍵）を発行します。
-- 通知はこの endpoint 宛に送るので、生徒と紐づけて保存します。
--
-- 生徒の識別には電話番号を使います。
-- （users テーブルは注文のたびに行が増える作りのため、
--   users.id ではなく電話番号で紐づけたほうが安定します）
--
-- 何度実行してもOK（冪等）。
-- ============================================================

create table if not exists public.push_subscriptions (
  id           uuid primary key default gen_random_uuid(),
  phone_number text not null,
  endpoint     text not null unique,   -- 端末＋ブラウザごとに一意
  p256dh       text not null,          -- payload暗号化用の公開鍵
  auth         text not null,          -- payload暗号化用の認証シークレット
  user_agent   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists push_subscriptions_phone_idx
  on public.push_subscriptions (phone_number);

-- ★ 権限付与（これが無いと 42501 permission denied で保存できません）
--   SQL Editor で create table した場合、権限は自動では付きません。
--   他の4テーブルは画面から作ったため自動で付いていました。
--
--   service_role はサーバー側の処理（通知の送信・購読の保存）で使うので必須。
grant select, insert, update, delete on public.push_subscriptions to service_role;

--   anon はアプリをサーバー経由に移行するまでの経過措置。
--   06_lockdown.sql を実行するとここは剥奪されます。
grant select, insert, update, delete on public.push_subscriptions to anon, authenticated;

-- 確認用
-- select phone_number, left(endpoint, 60) as endpoint, created_at
--   from public.push_subscriptions order by created_at desc;
