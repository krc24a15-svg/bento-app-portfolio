-- ============================================================
-- 06_lockdown.sql : 個人情報の保護（RLS＋権限の絞り込み）
--
-- 【これを実行する前に、必ずアプリ側の改修を先に反映してください】
--   users / orders / push_subscriptions への直接アクセスを止めるため、
--   先に Route Handler 経由に切り替えたコードをデプロイしてから
--   このSQLを流さないと、アプリが動かなくなります。
--
-- 【何をするか】
--   ブラウザに埋め込まれた anon キーは誰でも取り出せます。
--   これまでは RLS が無効だったため、そのキーで
--   全生徒の氏名・電話番号・注文履歴を取得でき、
--   予約の削除や受取ステータスの改ざんもできる状態でした。
--
--   個人情報を含むテーブルを anon から完全に遮断し、
--   サーバー側（service_role）だけがアクセスできるようにします。
--   service_role キーはブラウザに出ないため安全です。
--   （service_role は RLS を迂回するので、ポリシーは不要です）
--
-- 何度実行してもOK（冪等）。
-- ============================================================

-- ------------------------------------------------------------
-- 1. 個人情報を含むテーブル：anon から完全に遮断する
--    アプリは /api/* と /admin/api/* 経由でのみ触る。
-- ------------------------------------------------------------
alter table public.users              enable row level security;
alter table public.orders             enable row level security;
alter table public.push_subscriptions enable row level security;

-- 以前のバージョンで全開放のポリシーを作っていた場合に備えて削除する
drop policy if exists "users_select_all"  on public.users;
drop policy if exists "users_insert_all"  on public.users;
drop policy if exists "users_update_all"  on public.users;
drop policy if exists "orders_select_all" on public.orders;
drop policy if exists "orders_insert_all" on public.orders;
drop policy if exists "orders_update_all" on public.orders;
drop policy if exists "orders_delete_all" on public.orders;

-- RLSを有効にしてポリシーを1つも作らない＝anonからは何も見えない・書けない。
-- 加えてテーブル権限そのものも剥奪しておく（多層防御）。
revoke all on public.users              from anon, authenticated;
revoke all on public.orders             from anon, authenticated;
revoke all on public.push_subscriptions from anon, authenticated;

-- サーバー側（service_role）の権限は明示的に確保しておく。
-- SQL Editor で作ったテーブルには自動で付かないため、
-- これが無いと 42501 permission denied でAPIが500になる。
grant select, insert, update, delete
  on public.users, public.orders, public.push_subscriptions,
     public.bentos, public.announcements
  to service_role;


-- ------------------------------------------------------------
-- 2. 公開して問題ない情報：anon の「読み取りのみ」を許可する
--    献立とお知らせは、生徒のブラウザから直接読んでいる。
-- ------------------------------------------------------------
alter table public.bentos        enable row level security;
alter table public.announcements enable row level security;

-- 書き込みは管理APIからのみ（service_role）。anon には読み取りだけ残す。
revoke all    on public.bentos        from anon, authenticated;
revoke all    on public.announcements from anon, authenticated;
grant  select on public.bentos        to   anon, authenticated;
grant  select on public.announcements to   anon, authenticated;

drop policy if exists "bentos_select_all" on public.bentos;
create policy "bentos_select_all"
  on public.bentos for select
  to anon, authenticated
  using (true);

drop policy if exists "announcements_select_all" on public.announcements;
drop policy if exists "announcements_insert_all" on public.announcements;
drop policy if exists "announcements_update_all" on public.announcements;
drop policy if exists "announcements_delete_all" on public.announcements;

-- 配信中のお知らせだけ見せる（下書きや期限切れは隠す）
create policy "announcements_select_enabled"
  on public.announcements for select
  to anon, authenticated
  using (enabled = true);


-- ------------------------------------------------------------
-- 3. 確認
--    実行後、下のクエリで anon の権限が意図どおりか見られます。
--    users / orders / push_subscriptions が1行も出てこなければ成功です。
-- ------------------------------------------------------------
-- select table_name, privilege_type
--   from information_schema.role_table_grants
--  where grantee = 'anon' and table_schema = 'public'
--  order by table_name, privilege_type;
