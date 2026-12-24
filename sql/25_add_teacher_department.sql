-- ============================================================
-- 25_add_teacher_department.sql : 学科に「教員」を追加
--
-- 背景:
--   これまで予約できるのは生徒のみだったが、教員も予約できるようにする。
--   lib/departmentData.ts に code='teacher' を追加したのに合わせて、
--   20_departments.sql が新設した departments テーブル（将来のFK移行用の
--   並行データ。現状はアプリの動作に影響しない）にも同じ内容を反映する。
--
-- 何度実行してもOK（冪等）。
-- ============================================================

insert into public.departments (code, name, grades, classes) values
  ('teacher',
   '教員',
   '["-"]',
   '{"-":["-"]}')
on conflict (code) do update set
  name       = excluded.name,
  grades     = excluded.grades,
  classes    = excluded.classes,
  updated_at = timezone('utc'::text, now());
