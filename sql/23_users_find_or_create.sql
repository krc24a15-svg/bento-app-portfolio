
-- ------------------------------------------------------------
-- 1. 既存データを全消し（テストデータのため。決定済み）
--    orders → users の順（外部キーが users を restrict で参照しているため）。
--    1つの TRUNCATE にまとめれば依存関係も一緒に解決される。
-- ------------------------------------------------------------
truncate table public.orders, public.users;

-- ------------------------------------------------------------
-- 2. phone_number に UNIQUE 制約
-- ------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'users_phone_number_key' and conrelid = 'public.users'::regclass
  ) then
    alter table public.users add constraint users_phone_number_key unique (phone_number);
  end if;
end $$;

-- ------------------------------------------------------------
-- 3. create_order() を find-or-create に変更
--    電話番号が一致する行があれば、氏名・学科・学年・クラスを
--    最新の入力値で上書きする（決定(1)：名前が変わって良い）。
--    無ければ新規作成。ON CONFLICT DO UPDATE を使うことで、
--    「読んでから作る」形にせず1文で完結させ、新たな競合の種を作らない。
-- ------------------------------------------------------------
create or replace function public.create_order(
  p_name text,
  p_phone text,
  p_department text,
  p_grade text,
  p_class_name text,
  p_pickup_location text,
  p_items jsonb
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

  select array_agg(distinct (item->>'pickupDate')::date order by (item->>'pickupDate')::date)
    into v_dates
    from jsonb_array_elements(p_items) as item;

  foreach v_date in array v_dates loop
    perform pg_advisory_xact_lock(hashtext(v_date::text));
  end loop;

  -- 注文者を find-or-create。電話番号が既にあれば最新の入力値で更新する。
  insert into public.users (name, phone_number, department, grade, class_name)
  values (p_name, p_phone, p_department, p_grade, p_class_name)
  on conflict (phone_number) do update set
    name       = excluded.name,
    department = excluded.department,
    grade      = excluded.grade,
    class_name = excluded.class_name
  returning id into v_user_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_bento_id    := (v_item->>'bentoId')::uuid;
    v_quantity    := least(10, greatest(1, floor((v_item->>'quantity')::numeric)::integer));
    v_pickup_date := (v_item->>'pickupDate')::date;

    select price, is_available into v_price, v_is_available
      from public.bentos where id = v_bento_id;

    if v_price is null then
      raise exception '選択されたお弁当が見つかりません。';
    end if;

    if not v_is_available then
      raise exception '選択されたお弁当は現在ご注文いただけません。';
    end if;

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

revoke execute on function public.create_order(text, text, text, text, text, text, jsonb) from public;
grant  execute on function public.create_order(text, text, text, text, text, text, jsonb) to service_role;
