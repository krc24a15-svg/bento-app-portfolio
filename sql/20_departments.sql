-- ============================================================
-- 20_departments.sql : 学科マスタテーブルの新設（正規化 #05）
--
-- 背景（DB点検表 #05）:
--   学科名は改名されるたびに「新名称(旧：旧名称)」という形で
--   文字列そのものに旧名を埋め込んでいる（app/register/_lib/departmentData.ts）。
--   学科を指す不変の識別子（自然キー）が無く、表示名が識別子を
--   兼ねてしまっているのが原因。bentos.group_code と同じ考え方で、
--   「不変のcode」と「変わりうるname」を分離する。
--
-- このマイグレーションでやること／やらないこと:
--   ○ departments テーブルを新設し、現状の9学科をそのまま登録する。
--   ○ 何度実行してもOK（冪等）。
--   × users.department を外部キーに置き換えることはしない。
--     それには register/confirm/dashboard/admin 系など十数ファイルの
--     書き換えがセットで必要（DB点検表#05の「要判断」項目）。
--     このテーブルは当面「将来の参照先」として並行して存在するだけで、
--     アプリの動作には一切影響しない。
-- ============================================================

create table if not exists public.departments (
  code       text primary key,
  name       text not null,
  grades     jsonb not null,
  classes    jsonb not null,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

comment on table public.departments is
  '学科マスタ。code は不変の内部キー、name は改名されうる表示名。';
comment on column public.departments.code is
  '不変の識別子。名前が変わってもこの値は変えない。';
comment on column public.departments.grades is
  '学年の配列。例: ["1年", "2年", "3年"]';
comment on column public.departments.classes is
  '学年ごとのクラス配列。例: {"1年": ["B"], "2年": ["B"]}';

-- 現状の app/register/_lib/departmentData.ts をそのまま移植したシード。
-- 学科名（name）が変わっても code は変えない前提。
insert into public.departments (code, name, grades, classes) values
  ('it_specialist',
   'ITスペシャリスト科',
   '["2年","3年","4年"]',
   '{"2年":["A"],"3年":["A"],"4年":["A"]}'),

  ('it_engineer',
   'ITエンジニア科(旧：高度情報処理科)',
   '["1年","2年","3年"]',
   '{"1年":["B"],"2年":["B"],"3年":["B"]}'),

  ('info_system',
   '情報システム科',
   '["1年","2年"]',
   '{"1年":["C"],"2年":["C"]}'),

  ('game_creator',
   'ゲームクリエイター科',
   '["1年","2年","3年","4年"]',
   '{"1年":["D","E"],"2年":["D","E"],"3年":["D","E"],"4年":["D","E"]}'),

  ('design',
   '総合デザイン科(旧：Web・CGデザイン科)',
   '["1年","2年"]',
   '{"1年":["F"],"2年":["F"]}'),

  ('global_it_business',
   '国際ITビジネス科',
   '["1年","2年"]',
   '{"1年":["G"],"2年":["G"]}'),

  ('architecture',
   '建築設計科',
   '["1年","2年","3年"]',
   '{"1年":["H"],"2年":["H"],"3年":["H"]}'),

  ('interior_design',
   'インテリアデザイン科(旧：建築設計科)',
   '["1年","2年"]',
   '{"1年":["I"],"2年":["I"]}'),

  ('architect_senior',
   '建築士専攻科',
   '["1年"]',
   '{"1年":["K"]}')
on conflict (code) do update set
  name       = excluded.name,
  grades     = excluded.grades,
  classes    = excluded.classes,
  updated_at = timezone('utc'::text, now());


-- ------------------------------------------------------------
-- RLS: bentos / menu_slots と同じ扱い。
--   個人情報を含まない公開マスタなので、生徒側（anon）は読み取りのみ許可。
--   書き込みは管理API経由（service_role）に限定する。
-- ------------------------------------------------------------
alter table public.departments enable row level security;

revoke all    on public.departments from anon, authenticated;
grant  select on public.departments to   anon, authenticated;
grant  all    on public.departments to   service_role;

drop policy if exists "departments_select_all" on public.departments;
create policy "departments_select_all"
  on public.departments for select
  to anon, authenticated
  using (true);

drop policy if exists "departments_service_role_all" on public.departments;
create policy "departments_service_role_all"
  on public.departments for all
  to service_role
  using (true)
  with check (true);
