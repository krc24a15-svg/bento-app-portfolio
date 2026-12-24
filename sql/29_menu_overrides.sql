
create table if not exists public.menu_overrides (
  -- 対象の日（日本時間の暦日）。1日につき1つなので、これが主キー
  date date primary key,

  -- その日に出す献立グループ
  group_code text not null,

  -- なぜ変えたのかを残す。あとから見て理由が分からないと直せない
  note text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint menu_overrides_group_code_check
    check (group_code in ('A', 'B', 'C', 'D', 'E'))
);

comment on table public.menu_overrides is
  '日付ごとの献立の指定。指定した日を起点に、そこから巡回を数え直す';

-- 「この日以前でいちばん近い指定」を引く問い合わせが中心になる
create index if not exists menu_overrides_date_desc_idx
  on public.menu_overrides (date desc);

-- 更新時刻を自動で進める（他の表と同じやり方）
create or replace function public.set_menu_overrides_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists menu_overrides_set_updated_at on public.menu_overrides;

create trigger menu_overrides_set_updated_at
  before update on public.menu_overrides
  for each row
  execute function public.set_menu_overrides_updated_at();

-- ---- 権限 ----
--
-- 読むのは誰でもよい（生徒のお品書きが、その日の献立を知るために読む）。
-- 書けるのはサーバーだけ（service_role）。ブラウザから献立を変えられては困る。

alter table public.menu_overrides enable row level security;

drop policy if exists "menu_overrides_select_all" on public.menu_overrides;

create policy "menu_overrides_select_all"
  on public.menu_overrides
  for select
  using (true);

-- 書き込みのポリシーは作らない。
-- RLSが有効なテーブルにポリシーが無ければ、anonキーからは書けない。
-- service_role はRLSを通らないので、サーバー側だけが書ける。


grant select on public.menu_overrides to anon, authenticated;
grant select, insert, update, delete on public.menu_overrides to service_role;
