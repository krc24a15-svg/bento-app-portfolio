// 一時ファイル：予約番号の移行が効いたか確認する。
// 実行: node --env-file=.env.local scripts/_check-codes.mjs
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error('環境変数が読めていません（NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY）');
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false } });

const { data, error } = await db
  .from('orders')
  .select('id, pickup_date, reservation_code, status')
  .order('pickup_date', { ascending: true });

if (error) {
  console.error('取得に失敗:', error.message);
  process.exit(1);
}

const rows = data ?? [];
const withCode = rows.filter((r) => r.reservation_code);
const without = rows.filter((r) => !r.reservation_code);

console.log(`注文 ${rows.length} 件 / 番号あり ${withCode.length} 件 / 番号なし ${without.length} 件`);

// 4桁の数字になっているか
const wrong = withCode.filter((r) => !/^[0-9]{4}$/.test(r.reservation_code));
console.log(
  wrong.length === 0
    ? 'すべて4桁の数字'
    : `[NG] 4桁の数字でないもの ${wrong.length} 件: ${wrong.map((r) => r.reservation_code).join(', ')}`
);

// 同じ受取日で番号が重複していないか
const seen = new Map();
const dup = [];
for (const r of withCode) {
  const k = `${r.pickup_date}/${r.reservation_code}`;
  if (seen.has(k)) dup.push(k);
  else seen.set(k, r.id);
}
console.log(dup.length === 0 ? '同じ受取日での重複なし' : `[NG] 重複 ${dup.length} 件: ${dup.join(', ')}`);

console.log('\n--- 抜粋 ---');
for (const r of withCode.slice(-8)) {
  console.log(`  ${r.pickup_date}  ${r.reservation_code}  ${r.status}`);
}
