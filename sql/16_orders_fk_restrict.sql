
-- 制約名は PostgreSQL の既定（<テーブル>_<列>_fkey）。
-- 名前が違う環境でも動くよう、実際に付いている制約を探して張り替える。
DO $$
DECLARE
  con_name text;
BEGIN
  -- user_id
  SELECT conname INTO con_name
  FROM pg_constraint
  WHERE conrelid = 'public.orders'::regclass
    AND contype = 'f'
    AND conkey = ARRAY[
      (SELECT attnum FROM pg_attribute
        WHERE attrelid = 'public.orders'::regclass AND attname = 'user_id')
    ];

  IF con_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.orders DROP CONSTRAINT %I', con_name);
  END IF;

  ALTER TABLE public.orders
    ADD CONSTRAINT orders_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE RESTRICT;

  -- bento_id
  SELECT conname INTO con_name
  FROM pg_constraint
  WHERE conrelid = 'public.orders'::regclass
    AND contype = 'f'
    AND conkey = ARRAY[
      (SELECT attnum FROM pg_attribute
        WHERE attrelid = 'public.orders'::regclass AND attname = 'bento_id')
    ];

  IF con_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.orders DROP CONSTRAINT %I', con_name);
  END IF;

  ALTER TABLE public.orders
    ADD CONSTRAINT orders_bento_id_fkey
    FOREIGN KEY (bento_id) REFERENCES public.bentos(id) ON DELETE RESTRICT;
END $$;

-- 確認用：
-- SELECT conname, confdeltype
--   FROM pg_constraint
--  WHERE conrelid = 'public.orders'::regclass AND contype = 'f';
--
-- confdeltype が 'r'（restrict）になっていれば成功。'c' は cascade。
