-- ============================================================
-- 07_bento_slots.sql : 弁当マスタを管理画面から運用できるようにする
--
-- 【なぜ必要か】
--   これまでメニュー画面は「画像ファイル名の a〜e」を読んで
--   弁当のグループを判定していました（/images/a1.jpg → Aグループ）。
--   この作りだと献立が変わるたびに、開発者がファイル名を合わせて
--   差し替え・再デプロイする必要があり、現場で運用できません。
--
--   スーパーの弁当なので献立は頻繁に変わる、という前提に合わせて、
--   グループと枠番号をDBの列として持たせます。
--
-- 【入れるもの】
--   group_code : 'A'〜'E'（曜日ごとの献立グループ）
--   slot_no    : 1〜4（グループ内の枠）
--   この2つで20枠（A〜E × 4）を表します。
--
-- 何度実行してもOK（冪等）。
-- ============================================================

alter table public.bentos add column if not exists group_code text;
alter table public.bentos add column if not exists slot_no    integer;
alter table public.bentos add column if not exists updated_at timestamptz not null default now();

-- 既存データの移行：今の image_url から自動で埋める。
-- 例: '/images/c3.jpg' → group_code='C', slot_no=3
update public.bentos
set
  group_code = upper(substring(image_url from '/images/([a-eA-E])[1-4]')),
  slot_no    = (substring(image_url from '/images/[a-eA-E]([1-4])'))::int
where group_code is null
  and image_url ~ '/images/[a-eA-E][1-4]';

-- 値の妥当性を保証する
do $$
begin
  if not exists (select 1 from pg_constraint
                 where conname = 'bentos_group_code_check' and conrelid = 'public.bentos'::regclass) then
    alter table public.bentos
      add constraint bentos_group_code_check check (group_code in ('A','B','C','D','E'));
  end if;

  if not exists (select 1 from pg_constraint
                 where conname = 'bentos_slot_no_check' and conrelid = 'public.bentos'::regclass) then
    alter table public.bentos
      add constraint bentos_slot_no_check check (slot_no between 1 and 4);
  end if;
end $$;

-- 1枠に2つの弁当が入らないようにする
create unique index if not exists bentos_slot_key
  on public.bentos (group_code, slot_no)
  where group_code is not null and slot_no is not null;

-- 献立の入れ替えで image_url を使い回すことがあるので、
-- 03_seed.sql で作った image_url の一意制約は外す
drop index if exists public.bentos_image_url_key;


-- ------------------------------------------------------------
-- 写真の保管場所（Supabase Storage）
--   管理画面からアップロードした写真をここに置きます。
--   public = true なので、生徒のブラウザから画像を直接読めます。
--   アップロードはサーバー側（service_role）からのみ行うため、
--   anon に書き込み権限は与えません。
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('bento-images', 'bento-images', true)
on conflict (id) do update set public = true;


-- ------------------------------------------------------------
-- 確認
-- ------------------------------------------------------------
-- select group_code, slot_no, name, price, is_available, image_url
--   from public.bentos
--  order by group_code, slot_no;
