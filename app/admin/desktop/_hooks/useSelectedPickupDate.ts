import { useMemo, useState } from 'react';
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

  // 人が選んだ日付だけを持つ。表示する日付は、選べる日付の一覧から毎回その場で決める
  // （一覧が変わるたびに state を書き直すと、描画がもう1回余分に走る）
  const [pickedDate, setSelectedDate] = useState('');

  // 選んだ日付がまだ選べるならそれ、選べなければ先頭の日付。一覧が空なら ''
  const selectedDate = availableDates.includes(pickedDate) ? pickedDate : (availableDates[0] ?? '');

  return { selectedDate, setSelectedDate, availableDates };
}
