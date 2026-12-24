-- ============================================================
-- 11_received_info.sql : 受渡完了日時（received_at）を記録する
--
-- 【なぜ必要か】
--   受渡時に「いつ受け渡したか」のタイムスタンプを残すことで、
--   イタズラや二重受渡、渡し間違いといったトラブル発生時に
--   ログを追跡できるようにする。
--
-- 【仕様】
--    status が 'completed' になった時点のサーバ日時を記録する。
--    'pending' に戻された場合は NULL にリセットする。
-- ============================================================

-- 1. orders テーブルに受渡日時カラムを追加
alter table public.orders 
add column if not exists received_at timestamp with time zone;

-- 2. カラムの説明（ドキュメント用）
comment on column public.orders.received_at is '受渡完了日時（トラブル防止・監査ログ用）';

-- 3. インデックスの追加（受渡日時の集計や検索を高速化）
create index if not exists orders_received_at_idx
  on public.orders (received_at);