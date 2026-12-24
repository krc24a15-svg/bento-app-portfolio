-- ============================================================
-- 21_users_department_fk.sql : users.department を外部キー化する
--
-- 【これを実行する前に、必ずアプリ側の改修を先に反映してください】
--   実行すると users.department の値が「学科の表示名」から
--   「departments.code（例: it_engineer）」に書き換わります。
--   register / confirm / dashboard / admin 系など、学科名を
--   文字列としてやり取りしているコードを先に code ベースへ
--   直してからでないと、次のことが起きます：
--     - /api/orders への新規登録が外部キー違反で失敗する
--       （フォームは今も表示名の文字列を送ってくるため）
--     - 既存の画面表示が「ITエンジニア科」ではなく「it_engineer」
--       という code のまま出てしまう
--
-- 今のデータはデモデータのため、改名前後で名前が重複するケース
--（'建築設計科' が現役学科と旧インテリアデザイン科の両方に該当する等）の
--  厳密な突合は行わず、departments.name との完全一致だけで割り当てます。
--
-- 何度実行してもOK（冪等）。ただし2回目以降は
-- 「既にcodeになっている行」はdepartments.nameと一致しないため
-- 何も変わりません（=事故で二重変換される心配はない）。
-- ============================================================

-- ------------------------------------------------------------
-- 1. 現在の表示名を code に置き換える（完全一致のみ）
--    一致しない行（すでにcodeになっている／未知の学科名）はそのまま。
-- ------------------------------------------------------------
update public.users u
set department = d.code
from public.departments d
where u.department = d.name;

-- ------------------------------------------------------------
-- 2. 変換できなかった行が無いか確認
--    ここで1件でも出た場合は、departments テーブルへの学科追加漏れか
--    デモデータ特有の未知の値。外部キーを張る前に対処すること。
-- ------------------------------------------------------------
do $$
declare
  orphan_count integer;
begin
  select count(*) into orphan_count
  from public.users u
  where not exists (
    select 1 from public.departments d where d.code = u.department
  );

  if orphan_count > 0 then
    raise notice '外部キー化できない users.department が % 件あります。departments テーブルを確認してください。', orphan_count;
  end if;
end $$;

-- ------------------------------------------------------------
-- 3. 外部キー制約を追加
--    孤立行が残っている状態で実行すると、この行でエラーになり止まる
--   （＝上のNOTICEを無視して進めても、ここで安全に検知される）。
-- ------------------------------------------------------------
alter table public.users
  add constraint users_department_fkey
  foreign key (department) references public.departments(code)
  on delete restrict;

create index if not exists users_department_idx on public.users (department);
