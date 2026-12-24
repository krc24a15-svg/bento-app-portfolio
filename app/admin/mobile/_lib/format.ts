// 'YYYY-MM-DD' → '8/1(金)'
export function formatPickupDate(iso?: string | null): string {
  if (!iso) return '日付不明';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dayName = ['日', '月', '火', '水', '木', '金', '土'][new Date(y, m - 1, d).getDay()];
  return `${m}/${d}(${dayName})`;
}

// 受渡日時を '8/8 12:34' の形式にする
export function formatReceivedAt(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const m = d.getMonth() + 1;
  const date = d.getDate();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${m}/${date} ${hh}:${mm}`;
}
