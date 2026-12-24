import { useEffect, useMemo, useState } from 'react';
import { getAdminPickupDates } from '@/utils/schedule';

/**
 * 受取日の選択。
 *
 * 生徒に出している受取日と同じ集合を utils/schedule.ts の
 * getAdminPickupDates に一本化してある。ここに独自の日付計算を
 * 持たせると、生徒側とルールが食い違って発注日がずれる
 * （実際に過去に起きた不具合）ので、絶対にここでは計算しない。
 * 本日と、締切を過ぎた日も含む（発注は締切のあとにやる作業なので）。
 */
export function useSelectedPickupDate(closedDates: string[]) {
  const availableDates = useMemo(
    () => getAdminPickupDates(closedDates),
    [closedDates]
  );

  const [selectedDate, setSelectedDate] = useState('');

  useEffect(() => {
    if (availableDates.length === 0) {
      setSelectedDate('');
      return;
    }

    // 現在選択している日付が有効なら、そのまま維持
    if (selectedDate && availableDates.includes(selectedDate)) {
      return;
    }

    // 選択中の日付が存在しない場合は先頭の日付を選択
    setSelectedDate(availableDates[0]);
  }, [availableDates, selectedDate]);

  return { selectedDate, setSelectedDate, availableDates };
}
