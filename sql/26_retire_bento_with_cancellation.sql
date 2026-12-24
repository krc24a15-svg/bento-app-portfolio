
create or replace function public.retire_bento(
  p_bento_id uuid,
  p_confirm_cancel boolean default false
) returns jsonb
language plpgsql
as $$
declare
  v_slot_label         text;
  v_cancellable_count  integer;
  v_locked_count       integer;
begin
  -- 1. 献立の枠に置かれていないか（今までの assignedSlotLabel と同じ判定）
  select string_agg(group_code || slot_no::text, '・' order by group_code, slot_no)
    into v_slot_label
    from public.menu_slots
    where bento_id = p_bento_id;

  if v_slot_label is not null then
    raise exception
      'この弁当は献立 % に置かれています。このまま廃止にすると、その日のお品書きから黙って1品減ります。「献立設定」で別の弁当に変えてから、もう一度お試しください。',
      v_slot_label;
  end if;

  -- 2. 締切（受取日前日13:20 JST）で pending 注文を仕分ける。
  --    utils/schedule.ts の isOrderable() と同じ基準
  --    （DEADLINE_DAYS_BEFORE=1, DEADLINE_HOUR=13, DEADLINE_MINUTE=20）。
  select
    count(*) filter (
      where now() < ((pickup_date - 1)::timestamp + time '13:20:00') at time zone 'Asia/Tokyo'
    ),
    count(*) filter (
      where now() >= ((pickup_date - 1)::timestamp + time '13:20:00') at time zone 'Asia/Tokyo'
    )
    into v_cancellable_count, v_locked_count
    from public.orders
    where bento_id = p_bento_id
      and status = 'pending';

  -- 3. キャンセル対象があるのに確認前なら、削除も廃止もせずに件数だけ返す
  if v_cancellable_count > 0 and not p_confirm_cancel then
    return jsonb_build_object(
      'success', false,
      'needsConfirmation', true,
      'cancellableCount', v_cancellable_count,
      'lockedCount', v_locked_count
    );
  end if;

  -- 4. 締切前の pending 注文をキャンセル（削除）。
  --    締切後（v_locked_count ぶん）の注文には触れない。
  delete from public.orders
    where bento_id = p_bento_id
      and status = 'pending'
      and now() < ((pickup_date - 1)::timestamp + time '13:20:00') at time zone 'Asia/Tokyo';

  -- 5. 廃止にする
  update public.bentos
    set is_available = false,
        updated_at   = timezone('utc'::text, now())
    where id = p_bento_id;

  return jsonb_build_object(
    'success', true,
    'cancelledCount', v_cancellable_count,
    'lockedCount', v_locked_count
  );
end;
$$;

-- サーバー側（service_role）だけが呼べればよい。
revoke execute on function public.retire_bento(uuid, boolean) from public;
grant  execute on function public.retire_bento(uuid, boolean) to service_role;
