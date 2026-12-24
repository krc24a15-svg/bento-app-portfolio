
create or replace function public.create_order(
  p_name text,
  p_phone text,
  p_department text,
  p_grade text,
  p_class_name text,
  p_pickup_location text,
  p_items jsonb -- [{ "bentoId": uuid, "quantity": int, "pickupDate": "YYYY-MM-DD" }, ...]
) returns jsonb
language plpgsql
as $$
declare
  v_user_id      uuid;
  v_dates        date[];
  v_date         date;
  v_item         jsonb;
  v_bento_id     uuid;
  v_quantity     integer;
  v_pickup_date  date;
  v_price        integer;
  v_is_available boolean;
  v_code         text;
  v_tries        integer;
begin
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception '注文内容がありません。';
  end if;

  -- 受取日ごとに排他ロック。必ず昇順で取る（デッドロック対策）。
  select array_agg(distinct (item->>'pickupDate')::date order by (item->>'pickupDate')::date)
    into v_dates
    from jsonb_array_elements(p_items) as item;

  foreach v_date in array v_dates loop
    perform pg_advisory_xact_lock(hashtext(v_date::text));
  end loop;

  -- 注文者を登録（これまでどおり、注文のたびに新規行を作る）
  insert into public.users (name, phone_number, department, grade, class_name)
  values (p_name, p_phone, p_department, p_grade, p_class_name)
  returning id into v_user_id;

  -- 明細ごとに、価格・提供状態の確認 → 予約番号の採番 → 登録
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_bento_id    := (v_item->>'bentoId')::uuid;
    v_quantity    := greatest(1, floor((v_item->>'quantity')::numeric)::integer);
    v_pickup_date := (v_item->>'pickupDate')::date;

    -- 価格は必ずDBの値を使う。ロックの中で見ることで、確認と登録の間に
    -- 価格や提供状態が変わる余地を無くす。
    select price, is_available into v_price, v_is_available
      from public.bentos where id = v_bento_id;

    if v_price is null then
      raise exception '選択されたお弁当が見つかりません。';
    end if;

    if not v_is_available then
      raise exception '選択されたお弁当は現在ご注文いただけません。';
    end if;

    -- 予約番号（受取日ごとに一意）。ロック済みなので、他のリクエストと
    -- 競合せずに安全に引き直せる。
    v_tries := 0;
    loop
      v_code := public.gen_reservation_code();
      v_tries := v_tries + 1;

      exit when not exists (
        select 1 from public.orders
        where pickup_date = v_pickup_date and reservation_code = v_code
      );

      if v_tries > 200 then
        raise exception '受取日 % の予約番号が埋まりました。', v_pickup_date;
      end if;
    end loop;

    insert into public.orders (
      user_id, bento_id, quantity, total_price,
      pickup_location, pickup_date, reservation_code, status
    ) values (
      v_user_id, v_bento_id, v_quantity, v_price * v_quantity,
      p_pickup_location, v_pickup_date, v_code, 'pending'
    );
  end loop;

  return jsonb_build_object('success', true, 'userId', v_user_id);
end;
$$;

-- サーバー側（service_role）だけが呼べればよい。
-- デフォルトはPUBLICに実行権が付くため、明示的に絞る。
revoke execute on function public.create_order(text, text, text, text, text, text, jsonb) from public;
grant  execute on function public.create_order(text, text, text, text, text, text, jsonb) to service_role;
