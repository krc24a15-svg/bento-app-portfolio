import { supabase } from '@/lib/supabaseClient';
import type { MenuOverride } from '@/utils/schedule';

/**
 * 日付ごとの献立の指定を読む（sql/29_menu_overrides.sql）。
 *
 * 献立の巡回は、指定がある日を起点に数え直す。
 * 休業日（closed_dates）と**必ずセットで**渡すこと。
 * 片方だけ渡すと、画面ごとに違う献立が出てしまう。
 *
 * 読み取りは誰でもできる（RLSでselectだけ許可）。
 * 失敗しても空で返す。指定が無いときと同じ＝いままでどおりの巡回になるので、
 * 画面が止まるより、自動の巡回で出したほうが被害が小さい。
 */
export async function fetchMenuOverrides(): Promise<MenuOverride[]> {
  try {
    const { data, error } = await supabase
      .from('menu_overrides')
      .select('date, group_code');

    if (error || !data) return [];

    return data.map((row: { date: string; group_code: string }) => ({
      date: row.date,
      group: row.group_code,
    }));
  } catch {
    return [];
  }
}
