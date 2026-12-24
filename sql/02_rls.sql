-- ============================================================
-- 02_rls.sql : RLS（行レベルセキュリティ）とアクセス権限
--
-- 【現状】4テーブルとも RLS は「無効」でした。
--   つまり今は anon キーで全部読み書きできる状態で、
--   動作させるだけならこのファイルは実行しなくても構いません。
--   ただし RLS 無効は Supabase ダッシュボードで警告が出続けるため、
--   明示的に有効化 + 全許可ポリシーにしておくのが推奨です
--   （挙動は今と同じまま、後から絞り込める形になります）。
--
-- 【重要な前提】
-- このアプリはログイン機構が無く、ブラウザから anon キーだけで
-- 読み書き・管理画面まで動かしています。
-- そのため「誰でも全テーブルを読み書きできる」ポリシーになります。
-- → 学内デモ/検証用としては動きますが、本番運用では
--    注文の書き込みと管理画面を Route Handler + service_role に移し、
--    ここのポリシーを絞ってください。
-- ============================================================

alter table public.bentos        enable row level security;
alter table public.users         enable row level security;
alter table public.orders        enable row level security;
alter table public.announcements enable row level security;

-- PostgREST が使うロールへのテーブル権限（Supabase では通常自動付与されますが念のため）
grant usage on schema public to anon, authenticated;
grant select                         on public.bentos        to anon, authenticated;
grant select, insert, update, delete on public.users         to anon, authenticated;
grant select, insert, update, delete on public.orders        to anon, authenticated;
grant select, insert, update, delete on public.announcements to anon, authenticated;

-- ------------------------------------------------------------
-- bentos : 読み取りのみ（メニュー表示）
-- ------------------------------------------------------------
drop policy if exists "bentos_select_all" on public.bentos;
create policy "bentos_select_all"
  on public.bentos for select
  to anon, authenticated
  using (true);

-- ------------------------------------------------------------
-- users : 注文時に insert、注文履歴の絞り込み(!inner)で select が必要
-- ------------------------------------------------------------
drop policy if exists "users_select_all" on public.users;
create policy "users_select_all"
  on public.users for select to anon, authenticated using (true);

drop policy if exists "users_insert_all" on public.users;
create policy "users_insert_all"
  on public.users for insert to anon, authenticated with check (true);

drop policy if exists "users_update_all" on public.users;
create policy "users_update_all"
  on public.users for update to anon, authenticated using (true) with check (true);

-- ------------------------------------------------------------
-- orders : 注文確定(insert) / 履歴・管理画面(select) /
--          受取ステータス変更(update) / キャンセル(delete)
-- ------------------------------------------------------------
drop policy if exists "orders_select_all" on public.orders;
create policy "orders_select_all"
  on public.orders for select to anon, authenticated using (true);

drop policy if exists "orders_insert_all" on public.orders;
create policy "orders_insert_all"
  on public.orders for insert to anon, authenticated with check (true);

drop policy if exists "orders_update_all" on public.orders;
create policy "orders_update_all"
  on public.orders for update to anon, authenticated using (true) with check (true);

drop policy if exists "orders_delete_all" on public.orders;
create policy "orders_delete_all"
  on public.orders for delete to anon, authenticated using (true);

-- ------------------------------------------------------------
-- announcements : dashboard で select、admin/desktop で upsert(insert+update)
-- ------------------------------------------------------------
drop policy if exists "announcements_select_all" on public.announcements;
create policy "announcements_select_all"
  on public.announcements for select to anon, authenticated using (true);

drop policy if exists "announcements_insert_all" on public.announcements;
create policy "announcements_insert_all"
  on public.announcements for insert to anon, authenticated with check (true);

drop policy if exists "announcements_update_all" on public.announcements;
create policy "announcements_update_all"
  on public.announcements for update to anon, authenticated using (true) with check (true);

drop policy if exists "announcements_delete_all" on public.announcements;
create policy "announcements_delete_all"
  on public.announcements for delete to anon, authenticated using (true);
