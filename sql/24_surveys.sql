-- ============================================================
-- 24_surveys.sql : 改善アンケート
-- ============================================================
--
-- 【何のための表か】
--
-- 生徒に「いまの満足度」を1〜5で答えてもらい、
-- 低かった人には何が不満かを書いてもらう。
--
-- 【いつ聞くか】
--
-- **2回注文したあと。** ダッシュボードにポップアップを出す。
-- 初回の注文直後だと、受け取りまで済んでいないので評価のしようがない。
-- 2回目まで使った人なら、良し悪しを答えられる。
--
-- 【1人1件】
--
-- user_id に UNIQUE を付けて、同じ人が何度も送れないようにする。
-- 答え直したいときは上書き（アプリ側は upsert で送る）。
--
-- 学期ごとに取り直したくなったら、この制約を外して
-- 「いつの調査か」の列を足すことになる。いまは1回ぶんだけ持つ。
--
-- 何度実行してもOK（冪等）。
-- ============================================================

create table if not exists public.surveys (
  id         uuid primary key default gen_random_uuid(),

  -- 誰が答えたか。退学などで users から消えても回答は残す
  -- （集計の母数が変わってしまうため）。
  user_id    uuid references public.users(id) on delete set null,

  -- 満足度。1がいちばん悪い、5がいちばん良い
  rating     smallint not null check (rating between 1 and 5),

  -- 不満だった人の自由記述。満足な人は空のまま
  comment    text,

  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

comment on table public.surveys is
  '改善アンケート。2回注文した生徒に満足度を聞く。1人1件。';
comment on column public.surveys.rating is
  '満足度 1〜5。1がいちばん悪い。';
comment on column public.surveys.comment is
  '不満だった人の自由記述。評価が高い人は空。';

-- 1人1件。答え直しは上書きになる。
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'surveys_user_id_key' and conrelid = 'public.surveys'::regclass
  ) then
    alter table public.surveys add constraint surveys_user_id_key unique (user_id);
  end if;
end $$;

-- 管理画面で新しい順に出すので、並べ替え用の索引を付けておく。
create index if not exists surveys_created_at_idx
  on public.surveys (created_at desc);

-- ------------------------------------------------------------
-- RLS: 回答は他人に見せない。
--   生徒側（anon）は読むことも書くこともできない。
--   出し入れはすべてサーバー（/api/survey・/admin/api/survey）経由で、
--   そこは service_role で動く。
--
--   ここを anon に開けると、誰でも全員ぶんの不満の文面を読めてしまう。
-- ------------------------------------------------------------
alter table public.surveys enable row level security;

revoke all on public.surveys from anon, authenticated;
grant  all on public.surveys to   service_role;

drop policy if exists "surveys_service_role_all" on public.surveys;
create policy "surveys_service_role_all"
  on public.surveys for all
  to service_role
  using (true)
  with check (true);

-- ------------------------------------------------------------
-- 確認用
-- ------------------------------------------------------------
-- SELECT rating, count(*) FROM public.surveys GROUP BY rating ORDER BY rating;
-- SELECT rating, comment, created_at FROM public.surveys ORDER BY created_at DESC LIMIT 20;
