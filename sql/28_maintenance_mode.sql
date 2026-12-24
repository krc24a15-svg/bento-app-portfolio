-- 28_maintenance_mode.sql

-- 手動のメンテナンスモード。ON/OFFの状態だけを持つ1行だけのテーブル。
-- /dev/maintenance（開発者専用ページ）から切り替える。
--
-- 環境変数ではなくDBに持たせている理由：
-- .env.local の変更は Docker イメージの再ビルドが要るため、すぐに切り替えられない
-- （Dockerfileが `COPY . .` でビルド時のスナップショットを作る構成のため）。
CREATE TABLE IF NOT EXISTS public.maintenance_mode (
    id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    enabled BOOLEAN NOT NULL DEFAULT false,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

INSERT INTO public.maintenance_mode (id, enabled)
VALUES (1, false)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.maintenance_mode ENABLE ROW LEVEL SECURITY;

GRANT ALL ON TABLE public.maintenance_mode TO service_role;
GRANT SELECT ON TABLE public.maintenance_mode TO anon, authenticated;

CREATE POLICY "Allow service role full access to maintenance_mode"
ON public.maintenance_mode
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow public read access to maintenance_mode"
ON public.maintenance_mode
FOR SELECT
TO public
USING (true);
