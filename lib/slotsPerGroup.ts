import { supabaseAdmin } from '@/lib/supabaseAdmin';


export const MIN_SLOTS_PER_GROUP = 4;

/**
 * 枚数の上限。
 *
 * **ここだけ直しても増えない。**
 * menu_slots に `check (slot_no between 1 and 5)` があるので、
 * 6以上にするなら sql/18_slots_per_group.sql の数字も書き換えて流し直すこと。
 * 片方だけ直すと、5枠目までは動くのに6枠目の保存だけがDBで弾かれる。
 */
export const MAX_SLOTS_PER_GROUP = 5;

/** 設定が無いときの枚数。これまでの運用と同じ4。 */
export const DEFAULT_SLOTS_PER_GROUP = 4;

export const SLOTS_KEY = 'slots_per_group';

/** 1〜5 の整数に丸める。範囲外や数値でないものは既定値に落とす。 */
export function clampSlots(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SLOTS_PER_GROUP;

  const n = Math.floor(value);

  if (n < MIN_SLOTS_PER_GROUP) return MIN_SLOTS_PER_GROUP;
  if (n > MAX_SLOTS_PER_GROUP) return MAX_SLOTS_PER_GROUP;

  return n;
}

/**
 * いまの枚数を読む。
 *
 * 設定が無い・壊れている場合は既定値（4）に落とす。
 * ここで例外を投げると献立設定の画面ごと開けなくなるため。
 * sql/18_slots_per_group.sql を流す前でも、4枠で動き続ける。
 */
export async function readSlotsPerGroup(): Promise<number> {
  const { data, error } = await supabaseAdmin
    .from('system_settings')
    .select('value')
    .eq('key', SLOTS_KEY)
    .maybeSingle();

  if (error) {
    console.error('枚数設定の取得エラー:', error);
    return DEFAULT_SLOTS_PER_GROUP;
  }

  if (data?.value === null || data?.value === undefined) {
    return DEFAULT_SLOTS_PER_GROUP;
  }

  return clampSlots(Number(data.value));
}
