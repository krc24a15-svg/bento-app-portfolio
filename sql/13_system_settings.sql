-- システム設定テーブルの作成
CREATE TABLE IF NOT EXISTS system_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- 初期データ（予約停止フラグ：初期値 false）を挿入
INSERT INTO system_settings (key, value)
VALUES ('booking_stopped', 'false'::jsonb)
ON CONFLICT (key) DO NOTHING;