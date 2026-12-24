
-- ------------------------------------------------------------
-- ① 上限を広げる
--
-- 制約は付け替えになるので、いったん外してから付け直す。
-- 名前は 14_menu_slots.sql で付けたものと同じにしておくこと。
-- 違う名前で足すと、次に流したとき古い制約（1〜4）が残ったままになる。
-- ------------------------------------------------------------

alter table public.menu_slots
  drop constraint if exists menu_slots_slot_no_check;

alter table public.menu_slots
  add constraint menu_slots_slot_no_check
  check (slot_no between 1 and 5);

-- ------------------------------------------------------------
-- ② 枚数の設定
--
-- 値は JSONB の数値。管理画面（献立設定）から書き換える。
--
-- ON CONFLICT DO NOTHING にしてあるので、
-- 既に設定してある枚数を、流し直しで 4 に戻してしまうことはない。
-- ------------------------------------------------------------

insert into public.system_settings (key, value)
values ('slots_per_group', '4'::jsonb)
on conflict (key) do nothing;

-- ------------------------------------------------------------
-- 権限
--
-- 読み書きするのは管理画面（service_role）だけ。
-- 生徒側は menu_slots を直接読むので、この設定は要らない。
-- ------------------------------------------------------------

grant all on table public.system_settings to service_role;

-- ------------------------------------------------------------
-- 確認用
-- ------------------------------------------------------------

-- 制約が 1〜5 になっているか：
-- SELECT conname, pg_get_constraintdef(oid)
--   FROM pg_constraint
--  WHERE conrelid = 'public.menu_slots'::regclass
--    AND conname = 'menu_slots_slot_no_check';
-- → check ((slot_no >= 1) AND (slot_no <= 5))

-- 枚数の設定が入っているか：
-- SELECT key, value FROM public.system_settings WHERE key = 'slots_per_group';
-- → 1行返る

-- いま何枠使っているか：
-- SELECT group_code, count(*) FROM public.menu_slots
--  GROUP BY group_code ORDER BY group_code;
