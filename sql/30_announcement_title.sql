
alter table public.announcements
  add column if not exists title text;

-- 長すぎるタイトルを入れない（管理画面・APIでも40文字で止めている）
alter table public.announcements
  drop constraint if exists announcements_title_length_check;

alter table public.announcements
  add constraint announcements_title_length_check
  check (title is null or char_length(title) <= 40);

-- ------------------------------------------------------------
-- 確認用
-- ------------------------------------------------------------

-- SELECT column_name, data_type, is_nullable
--   FROM information_schema.columns
--  WHERE table_schema = 'public' AND table_name = 'announcements'
--    AND column_name = 'title';
