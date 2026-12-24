import { useMemo, useState } from 'react';
import { getDaysInMonth } from '../_lib/dateHelpers';

/**
 * 販売カレンダーの月送りと、表示に必要な派生データ。
 *
 * 動ける範囲は「今月から12か月先まで」。
 *   ・前の月は見る用事が無い（過去にどの弁当が出たかは注文管理で分かる）。
 *     戻れなければ、過去の月を開いて何か押してしまうことも起きない
 *   ・学校の年間行事予定は1年分まとめて出るので、1年先まで入れられれば足りる
 */
export const MONTHS_AHEAD = 12;

export function useCalendarNav(closedDates: string[]) {
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());

  // 今月を0として、いま開いている月が何か月先か
  const offset =
    (currentYear - today.getFullYear()) * 12 + (currentMonth - today.getMonth());
  const canPrev = offset > 0;
  const canNext = offset < MONTHS_AHEAD;

  const goPrevMonth = () => {
    if (!canPrev) return;
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (!canNext) return;
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const calendarDays = useMemo(
    () => getDaysInMonth(currentYear, currentMonth),
    [currentYear, currentMonth]
  );

  // 今月の平日がすべて休業かどうか
  const currentMonthWeekdays = useMemo(() => {
    const daysInCurrentMonth = new Date(
      currentYear,
      currentMonth + 1,
      0
    ).getDate();

    const weekdays: string[] = [];

    for (let d = 1; d <= daysInCurrentMonth; d++) {
      const dateObj = new Date(currentYear, currentMonth, d);
      const dayOfWeek = dateObj.getDay();

      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        const monthStr = String(currentMonth + 1).padStart(2, '0');
        const dayStr = String(d).padStart(2, '0');
        weekdays.push(`${currentYear}-${monthStr}-${dayStr}`);
      }
    }

    return weekdays;
  }, [currentYear, currentMonth]);

  // 週ごとのまとまり。カレンダーは7列なので、7日ずつ切るだけで1週になる。
  //
  // 対象にするのは**その週のうち、今月の平日だけ**。
  //   ・土日はもともと販売しない日なので触らない
  //   ・前後の月の日は、その月のカレンダーで操作してもらう
  //     （見えているからといって隣の月を書き換えると、気づかれない）
  const weeks = useMemo(() => {
    const rows: {
      key: string;
      days: typeof calendarDays;
      weekdayDates: string[];
      allClosed: boolean;
    }[] = [];

    for (let i = 0; i < calendarDays.length; i += 7) {
      const days = calendarDays.slice(i, i + 7);

      const weekdayDates = days
        .filter((d) => d.isCurrentMonth && !d.isWeekend)
        .map((d) => d.dateStr);

      rows.push({
        key: days[0]?.dateStr ?? String(i),
        days,
        weekdayDates,
        allClosed:
          weekdayDates.length > 0 &&
          weekdayDates.every((dateStr) => closedDates.includes(dateStr)),
      });
    }

    return rows;
  }, [calendarDays, closedDates]);

  const allWeekdaysClosed = useMemo(
    () =>
      currentMonthWeekdays.length > 0 &&
      currentMonthWeekdays.every((dateStr) => closedDates.includes(dateStr)),
    [currentMonthWeekdays, closedDates]
  );

  return {
    currentYear,
    currentMonth,
    goPrevMonth,
    goNextMonth,
    canPrev,
    canNext,
    calendarDays,
    weeks,
    currentMonthWeekdays,
    allWeekdaysClosed,
  };
}
