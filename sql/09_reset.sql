-- ============================================================
-- 09_reset.sql : ⚠️ 全消去 ⚠️
-- 4テーブルとデータを完全に削除します。作り直したいときだけ実行。
-- 実行後は 01 → 02 → 03 の順で流し直してください。
-- ============================================================

drop table if exists public.orders        cascade;
drop table if exists public.announcements cascade;
drop table if exists public.users         cascade;
drop table if exists public.bentos        cascade;
