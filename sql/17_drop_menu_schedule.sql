
-- 実行前に中身を見たい場合：
-- SELECT * FROM public.menu_schedule LIMIT 50;

DROP TABLE IF EXISTS public.menu_schedule;

-- 確認用：
-- SELECT tablename FROM pg_tables
--  WHERE schemaname = 'public' AND tablename = 'menu_schedule';
-- → 0行なら削除できている。
