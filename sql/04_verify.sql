-- ============================================================
-- 04_verify.sql : セットアップ後の確認（読み取りのみ）
-- 01 を流した後に実行してください。
--
-- ※ Supabase の SQL Editor は「最後の1文」の結果しか表示しません。
--   そのため下は全部まとめて 1 クエリにしてあります。
--   result 列が全て OK なら完了です。
-- ============================================================

with checks as (

  -- 1) orders に新しい列がそろっているか
  select 1 as ord, 'orders の新列' as item,
         string_agg(column_name, ', ' order by column_name) as detail,
         case when count(*) = 4 then 'OK' else 'NG (4つ必要)' end as result
  from information_schema.columns
  where table_schema='public' and table_name='orders'
    and column_name in ('quantity','total_price','pickup_location','pickup_date')

  union all
  -- 2) 古い列名が消えているか
  select 2, 'orders の旧列(残っていたらNG)',
         coalesce(string_agg(column_name, ', ' order by column_name), '(なし)'),
         case when count(*) = 0 then 'OK' else 'NG (rename未実行)' end
  from information_schema.columns
  where table_schema='public' and table_name='orders'
    and column_name in ('count','building','scheduled_date')

  union all
  -- 3) pickup_date の型（date であること / コードは isoDate を送ります）
  select 3, 'pickup_date の型', data_type,
         case when data_type = 'date' then 'OK' else 'NG' end
  from information_schema.columns
  where table_schema='public' and table_name='orders' and column_name='pickup_date'

  union all
  -- 4) status に大文字が残っていないか
  select 4, 'orders.status の値',
         coalesce(string_agg(distinct status, ', '), '(注文0件)'),
         case when count(*) filter (where status <> lower(status)) = 0
              then 'OK' else 'NG (大文字が残存)' end
  from public.orders

  union all
  -- 5) 外部キー（PostgREST の埋め込みに必須）
  select 5, 'orders の外部キー',
         string_agg(conname, ', ' order by conname),
         case when count(*) = 2 then 'OK' else 'NG (2つ必要)' end
  from pg_constraint
  where conrelid = 'public.orders'::regclass and contype = 'f'

  union all
  -- 6) announcements.updated_at
  select 6, 'announcements.updated_at', coalesce(max(column_name), '(なし)'),
         case when count(*) = 1 then 'OK' else 'NG' end
  from information_schema.columns
  where table_schema='public' and table_name='announcements' and column_name='updated_at'

  union all
  -- 7) 弁当マスタの件数
  select 7, '弁当マスタ(is_available)', count(*)::text || ' 件',
         case when count(*) >= 16 then 'OK' else 'NG (少なすぎ)' end
  from public.bentos where is_available

  union all
  -- 8) グループ内訳（A〜D が画面に出る。E は現状未使用）
  select 8, '弁当のグループ内訳',
         string_agg(grp || ':' || cnt, ' / ' order by grp),
         'INFO'
  from (
    select upper(substring(image_url from '/images/([a-eA-E])')) as grp, count(*) as cnt
    from public.bentos where is_available group by 1
  ) g

  union all
  -- 9) RLS 状況（無効でも動きます。02_rls.sql を流すと有効になります）
  select 9, 'RLS 有効なテーブル',
         coalesce(string_agg(relname, ', ' order by relname), '(なし=全て無効)'),
         'INFO'
  from pg_class
  where relnamespace = 'public'::regnamespace and relkind = 'r' and relrowsecurity

  union all
  -- 10) 現在の注文件数
  select 10, '注文データ', count(*)::text || ' 件', 'INFO'
  from public.orders
)
select item, detail, result from checks order by ord;


-- ------------------------------------------------------------
-- 注文が入った後、アプリと同じ結合が通るかの確認（個別に実行）
-- ------------------------------------------------------------
-- select o.id, o.quantity, o.total_price, o.pickup_location, o.pickup_date, o.status,
--        b.name as bento_name, u.name as user_name, u.phone_number
-- from public.orders o
-- join public.bentos b on b.id = o.bento_id
-- join public.users  u on u.id = o.user_id
-- order by o.created_at desc
-- limit 20;
