import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { generateUpcomingSchedules, type MenuOverride } from '@/utils/schedule';
import { fetchMenuOverrides } from '@/app/_lib/menuOverrides';

/**
 * 「注文を始める」の行き先（直近の受取日）を計算する。
 *
 * generateUpcomingSchedules は休業日・締切済みの日も含めて返すので、
 * 実際に予約できる最初の1件を選ぶ。休業日を渡さないと除けず、
 * 閉まっている日へ案内してしまう。
 */
export function useNextPickupDay() {
  const [closedDates, setClosedDates] = useState<string[]>([]);

  // 日付ごとの献立の指定。休業日と必ずセットで渡す
  // （片方だけだと、画面ごとに違う献立が出る）
  const [overrides, setOverrides] = useState<MenuOverride[]>([]);

  useEffect(() => {
    fetchMenuOverrides().then(setOverrides);
  }, []);

  useEffect(() => {
    supabase
      .from('closed_dates')
      .select('date')
      .then(({ data, error }) => {
        if (error) {
          console.error('休業日の取得エラー:', error);
          return;
        }
        setClosedDates((data ?? []).map((row) => row.date as string));
      });
  }, []);

  const nextDay = generateUpcomingSchedules(closedDates, overrides).find((s) => s.isAvailable) ?? null;

  return { nextDay };
}
