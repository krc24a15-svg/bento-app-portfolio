
alter table public.announcements
  add column if not exists priority text not null default 'normal';

-- 想定外の値が入らないようにする。
-- 制約は付け替えになるので、いったん外してから付け直す（冪等にするため）。
alter table public.announcements
  drop constraint if exists announcements_priority_check;

alter table public.announcements
  add constraint announcements_priority_check
  check (priority in ('high', 'normal', 'low'));

-- ------------------------------------------------------------
-- 確認用
-- ------------------------------------------------------------

-- 列と既定値：
-- SELECT column_name, data_type, column_default
--   FROM information_schema.columns
--  WHERE table_schema = 'public' AND table_name = 'announcements'
--    AND column_name = 'priority';

-- 制約：
-- SELECT conname, pg_get_constraintdef(oid)
--   FROM pg_constraint
--  WHERE conrelid = 'public.announcements'::regclass
--    AND conname = 'announcements_priority_check';

-- いまの中身：
-- SELECT priority, count(*) FROM public.announcements GROUP BY priority;
