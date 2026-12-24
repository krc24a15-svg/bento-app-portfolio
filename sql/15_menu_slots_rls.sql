-- ============================================================
-- 15_menu_slots_rls.sql
-- menu_slots を生徒（anon）から読めるようにする
-- ============================================================
--
-- 14_menu_slots.sql はテーブルを作っただけで、権限を付けていなかった。
-- そのため次のねじれが起きていた：
--
--   管理画面（service_role）        … menu_slots を見て配置を保存する
--   生徒のお品書き（anon）          … menu_slots が読めないので
--                                     bentos.group_code / slot_no を見ていた
--
-- 2つの中身は同期していないので、管理画面で配置した献立が生徒側に出ず、
-- 写真も「枠に今いる別の弁当」に付いてしまっていた。
-- 配置の正は menu_slots ひとつに寄せる。
--
-- 中身は「どの枠にどの弁当を置くか」だけで、個人情報は含まない。
-- bentos と同じく公開読み取りにしてよい。
-- 書き込みは従来どおり service_role（管理APIの内側）に限る。

ALTER TABLE public.menu_slots ENABLE ROW LEVEL SECURITY;

GRANT ALL ON TABLE public.menu_slots TO service_role;
GRANT SELECT ON TABLE public.menu_slots TO anon, authenticated;

-- 管理API（service_role）からの全操作を許可
DROP POLICY IF EXISTS "Allow service role full access to menu_slots" ON public.menu_slots;
CREATE POLICY "Allow service role full access to menu_slots"
ON public.menu_slots
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- 生徒側は参照のみ
DROP POLICY IF EXISTS "Allow public read access to menu_slots" ON public.menu_slots;
CREATE POLICY "Allow public read access to menu_slots"
ON public.menu_slots
FOR SELECT
TO public
USING (true);

-- 確認用：
-- select group_code, slot_no, bento_id from public.menu_slots
--  order by group_code, slot_no;
