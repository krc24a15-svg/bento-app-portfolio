import { CalendarDay } from './types';

export const formatDateStr = (
  year: number,
  month: number,
  day: number
): string => {
  const m = String(month + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');

  return `${year}-${m}-${d}`;
};

/**
 * 画面に出す日付。'2026-12-24' → '12/24（木）'
 * 'YYYY-MM-DD' はコンピューター向けの書き方なので、人が読む場所ではこれを使う。
 */
export const formatJaDate = (iso: string): string => {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const w = '日月火水木金土'[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${m}/${d}（${w}）`;
};

// 日本時間(JST)の今日
export const getTodayJST = (): string => {
  const now = new Date();

  const jst = new Date(
    now.getTime() + (9 * 60 + now.getTimezoneOffset()) * 60000
  );

  return formatDateStr(jst.getFullYear(), jst.getMonth(), jst.getDate());
};

// カレンダー構築
export const getDaysInMonth = (
  year: number,
  month: number
): CalendarDay[] => {
  const days: CalendarDay[] = [];

  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const lastDateOfMonth = new Date(year, month + 1, 0).getDate();
  const lastDateOfPrevMonth = new Date(year, month, 0).getDate();

  // 前月埋め
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    const prevDay = lastDateOfPrevMonth - i;
    const prevMonth = month === 0 ? 11 : month - 1;
    const prevYear = month === 0 ? year - 1 : year;
    const d = new Date(prevYear, prevMonth, prevDay);

    days.push({
      dateStr: formatDateStr(prevYear, prevMonth, prevDay),
      day: prevDay,
      isCurrentMonth: false,
      isWeekend: d.getDay() === 0 || d.getDay() === 6,
    });
  }

  // 当月
  for (let i = 1; i <= lastDateOfMonth; i++) {
    const d = new Date(year, month, i);

    days.push({
      dateStr: formatDateStr(year, month, i),
      day: i,
      isCurrentMonth: true,
      isWeekend: d.getDay() === 0 || d.getDay() === 6,
    });
  }

  // 翌月埋め
  const remaining = (7 - (days.length % 7)) % 7;

  for (let i = 1; i <= remaining; i++) {
    const nextMonth = month === 11 ? 0 : month + 1;
    const nextYear = month === 11 ? year + 1 : year;
    const d = new Date(nextYear, nextMonth, i);

    days.push({
      dateStr: formatDateStr(nextYear, nextMonth, i),
      day: i,
      isCurrentMonth: false,
      isWeekend: d.getDay() === 0 || d.getDay() === 6,
    });
  }

  return days;
};
