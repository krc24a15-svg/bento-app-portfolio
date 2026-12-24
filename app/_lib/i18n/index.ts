import type { Lang } from './types';
import { EN } from './en';

export type { Lang } from './types';


/** 言語ごとの辞書。日本語は「鍵がそのまま答え」なので持たない */
const DICTS: Record<Exclude<Lang, 'ja'>, Record<string, string>> = {
  en: EN,
};

/**
 * 差し込みのある文字は `{名前}` を使う。
 *
 *   t('{n}件の予約', { n: 3 })  → '3件の予約' / '3 orders'
 */
function fill(text: string, vars?: Record<string, string | number>): string {
  if (!vars) return text;

  return text.replace(/\{(\w+)\}/g, (whole, key) =>
    key in vars ? String(vars[key]) : whole
  );
}

/**
 * 訳を引く。
 *
 * **訳が無ければ日本語をそのまま返す。** 画面が壊れるより、
 * 一部が日本語のまま出るほうが被害が小さい。
 */
export function translate(
  lang: Lang,
  text: string,
  vars?: Record<string, string | number>
): string {
  if (lang === 'ja') return fill(text, vars);

  const dict = DICTS[lang];
  return fill(dict?.[text] ?? text, vars);
}

/** 訳がまだ無いものを数える。ビルド時の点検に使う */
export function findMissing(lang: Exclude<Lang, 'ja'>, texts: string[]): string[] {
  const dict = DICTS[lang];
  return texts.filter((t) => !(t in dict));
}
