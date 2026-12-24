-- ============================================================
-- 10_reservation_code.sql : 予約番号（短いコード）を持たせる
--
-- 【なぜ必要か】
--   受取口でQRが読めないとき、いまは注文ID（UUID・36文字）を
--   手で打ち込むしかない。昼休みの行列の中では現実的でない。
--
--   4桁の予約番号を別に持たせ、生徒の画面に大きく出す。
--   受渡担当はこれを打ち込めば同じ照会ができる。
--
-- 【なぜ数字だけか】
--   英字を混ぜれば組み合わせは増えるが、一意にしたい範囲は「受取日ごと」で、
--   1日の予約はせいぜい数百件。4桁（1万通り）で足りる。
--   それより、スマホの数字キーだけで打てること、
--   電話で読み上げやすいことを優先する。
--
-- 【一意性の範囲】
--   受取日ごとに一意。全期間で一意にする必要はないので、
--   その日の中で重複しなければ受渡は成立する。
--
-- 何度実行してもOK（冪等）。
-- 英数字で振られた古い番号は、実行すると数字に振り直される。
-- ============================================================

alter table public.orders add column if not exists reservation_code text;

-- ------------------------------------------------------------
-- 予約番号を1つ作る関数（4桁の数字。頭が 0 でもよい）
-- ------------------------------------------------------------
create or replace function public.gen_reservation_code()
returns text
language plpgsql
as $$
begin
  return lpad(floor(random() * 10000)::int::text, 4, '0');
end;
$$;

-- ------------------------------------------------------------
-- 番号が無いもの、および数字4桁になっていないもの（旧仕様の英数字）に
-- 番号を振り直す。同じ受取日の中で衝突したら引き直す。
-- ------------------------------------------------------------
do $$
declare
  rec record;
  candidate text;
  tries integer;
begin
  -- 振り直す対象を先に外しておかないと、自分自身と衝突判定してしまう
  update public.orders
     set reservation_code = null
   where reservation_code is not null
     and reservation_code !~ '^[0-9]{4}$';

  for rec in
    select id, pickup_date from public.orders where reservation_code is null
  loop
    tries := 0;
    loop
      candidate := public.gen_reservation_code();
      tries := tries + 1;

      exit when not exists (
        select 1 from public.orders
        where pickup_date = rec.pickup_date
          and reservation_code = candidate
      );

      -- 1日1万件を超えない限りここには来ない。無限ループ避け。
      if tries > 200 then
        raise exception '受取日 % の予約番号が埋まりました。桁数を増やしてください。', rec.pickup_date;
      end if;
    end loop;

    update public.orders set reservation_code = candidate where id = rec.id;
  end loop;
end $$;

-- ------------------------------------------------------------
-- 同じ受取日に同じ番号が2つできないようにする
-- ------------------------------------------------------------
create unique index if not exists orders_reservation_code_key
  on public.orders (pickup_date, reservation_code)
  where reservation_code is not null;

-- 受取口での照会（番号で引く）を速くする
create index if not exists orders_reservation_code_idx
  on public.orders (reservation_code);


-- ------------------------------------------------------------
-- 確認
-- ------------------------------------------------------------
-- select pickup_date, reservation_code, id
--   from public.orders
--  order by pickup_date desc, reservation_code
--  limit 20;
