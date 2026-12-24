-- ============================================================
-- 00_inspect.sql : 現状把握用（読み取り専用・何も変更しません）
-- Supabase ダッシュボード → SQL Editor に貼って RUN。
-- 表で結果が出るので、そのまま全選択してコピペしてください。
-- 1行も返らなければ「public スキーマにテーブルが無い」状態です。
-- ============================================================

with
-- 1) テーブルと列
cols as (
  select
    '1_COLUMN'::text as section,
    c.table_name || '.' || c.column_name as name,
    c.data_type
      || case when c.is_nullable = 'YES' then ' / NULL可' else ' / NOT NULL' end
      || coalesce(' / default=' || c.column_default, '') as info,
    c.table_name as sort1,
    c.ordinal_position as sort2
  from information_schema.columns c
  join information_schema.tables t
    on  t.table_schema = c.table_schema
    and t.table_name   = c.table_name
    and t.table_type   = 'BASE TABLE'
  where c.table_schema = 'public'
),

-- 2) 制約（PK / FK / UNIQUE / CHECK）
--    ※ PostgREST の埋め込み bento:bentos(...) は FK が無いと必ず失敗します
cons as (
  select
    '2_CONSTRAINT'::text,
    conrelid::regclass::text || ' : ' || conname,
    case contype when 'p' then 'PRIMARY KEY'
                 when 'f' then 'FOREIGN KEY'
                 when 'u' then 'UNIQUE'
                 when 'c' then 'CHECK' end
      || ' -- ' || pg_get_constraintdef(oid),
    conrelid::regclass::text,
    0
  from pg_constraint
  where connamespace = 'public'::regnamespace
    and contype in ('p','f','u','c')
),

-- 3) RLS の有効/無効 と 行数（概算）
rls as (
  select
    '3_TABLE'::text,
    relname::text,
    case when relrowsecurity then 'RLS=有効' else 'RLS=無効' end
      || ' / 行数(概算)=' || reltuples::bigint,
    relname::text,
    0
  from pg_class
  where relnamespace = 'public'::regnamespace and relkind = 'r'
),

-- 4) ポリシー（RLS有効なのにポリシー0件だと「空で返る」「insert失敗」になります）
pol as (
  select
    '4_POLICY'::text,
    tablename || ' : ' || policyname,
    'cmd=' || cmd
      || ' / roles=' || array_to_string(roles, ',')
      || ' / using=' || coalesce(qual, '-')
      || ' / check=' || coalesce(with_check, '-'),
    tablename::text,
    0
  from pg_policies
  where schemaname = 'public'
)

select section, name, info
from (
  select * from cols
  union all select * from cons
  union all select * from rls
  union all select * from pol
) x
order by section, sort1, sort2, name;


-- ------------------------------------------------------------
-- 上が空だった場合の確認（1つずつ実行）
-- ------------------------------------------------------------
-- select table_name from information_schema.tables where table_schema = 'public';
-- select current_database(), current_user, version();
