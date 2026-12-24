-- ============================================================
-- 14_menu_slots.sql
-- 弁当マスタと献立の配置枠を分離する
-- ============================================================

create table if not exists public.menu_slots (
  id uuid primary key default gen_random_uuid(),

  group_code text not null,
  slot_no integer not null,

  bento_id uuid not null references public.bentos(id),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint menu_slots_group_code_check
    check (group_code in ('A', 'B', 'C', 'D', 'E')),

  constraint menu_slots_slot_no_check
    check (slot_no between 1 and 4),

  constraint menu_slots_group_slot_key
    unique (group_code, slot_no)
);