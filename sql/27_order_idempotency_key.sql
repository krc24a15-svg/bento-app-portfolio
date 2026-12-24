
create table if not exists public.order_idempotency_keys (
  key        text primary key,
  user_phone text,
  created_at timestamptz not null default now()
);

-- サーバー（service_role）だけが触る内部テーブル。anon/authenticatedには権限を与えない。
-- RLSも有効にしておく（service_roleはRLSを無視するので動作に影響しない。
-- 将来grantの設定を誤っても、RLSが最後の砦になる）。
revoke all on public.order_idempotency_keys from public, anon, authenticated;
grant all on public.order_idempotency_keys to service_role;
alter table public.order_idempotency_keys enable row level security;

-- 作成からしばらく経ったキーは掃除してよい（運用上の参考。自動実行はしていない）。
-- delete from public.order_idempotency_keys where created_at < now() - interval '7 days';

create or replace function public.create_order(
  p_name text,
  p_phone text,
  p_department text,
  p_grade text,
  p_class_name text,
  p_pickup_location text,
  p_items jsonb,
  p_idempotency_key text default null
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
  v_is_new_key   boolean;
begin
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception '注文内容がありません。';
  end if;

  -- 冪等性キーが来ていれば、まずそれを登録してみる。
  -- 既にあれば（＝同じ送信の再送）、ここで何も作らずに成功を返す。
  if p_idempotency_key is not null and p_idempotency_key <> '' then
    insert into public.order_idempotency_keys (key, user_phone)
    values (p_idempotency_key, p_phone)
    on conflict (key) do nothing
    returning true into v_is_new_key;

    if v_is_new_key is null then
      -- 既に処理済みの送信。新しい注文は作らない
      -- （実際に何件作ったかは呼び出し側では使っていないため、
      --  成功のみ返す。必要になれば後で詳細を返す形に変えられる）。
      return jsonb_build_object('success', true, 'duplicate', true);
    end if;
  end if;

  -- 受取日ごとに排他ロック。必ず昇順で取る（デッドロック対策）。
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

revoke execute on function public.create_order(text, text, text, text, text, text, jsonb, text) from public;
grant  execute on function public.create_order(text, text, text, text, text, text, jsonb, text) to service_role;

-- 引数が1つ増えて別シグネチャになったため、古い7引数版が残っていれば片付ける。
drop function if exists public.create_order(text, text, text, text, text, text, jsonb);
