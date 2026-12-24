-- 12_closed_dates.sql

-- 休業日・販売停止日を管理するテーブル
CREATE TABLE IF NOT EXISTS public.closed_dates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    date DATE NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS（Row Level Security）の有効化
ALTER TABLE public.closed_dates ENABLE ROW LEVEL SECURITY;

-- 権限の付与（権限エラー対策）
GRANT ALL ON TABLE public.closed_dates TO service_role;
GRANT SELECT ON TABLE public.closed_dates TO anon, authenticated;

-- API（service_role）からの操作を許可
CREATE POLICY "Allow service role full access to closed_dates"
ON public.closed_dates
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- 一般ユーザーの参照（SELECT）のみ許可
CREATE POLICY "Allow public read access to closed_dates"
ON public.closed_dates
FOR SELECT
TO public
USING (true);