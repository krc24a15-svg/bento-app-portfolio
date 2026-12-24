
/** 曜日1文字。en.ts に '月' → 'Mon' などを入れておく */
const DAY_CHARS = ['日', '月', '火', '水', '木', '金', '土'];

type T = (text: string, vars?: Record<string, string | number>) => string;

/**
 * `11/5 (木)` や `11/5 (木) 13:20` の中の曜日だけを訳す。
 * 曜日が見つからなければ、そのまま返す。
 */
export function translateDate(label: string, t: T): string {
  if (!label) return label;

  let out = label;
  for (const ch of DAY_CHARS) {
    if (!out.includes(`(${ch})`)) continue;
    out = out.replace(`(${ch})`, `(${t(ch)})`);
    break;
  }

  return out;
}
