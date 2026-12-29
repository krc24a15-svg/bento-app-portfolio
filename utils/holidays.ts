// 日本の祝日（国民の祝日に関する法律）を計算する。
//
// 祝日は自動で休みにはしない（学校によっては授業がある）。
// 販売カレンダーで「祝日なのに販売日」の日を知らせるために使う。
// 決まりは 2022年以降のもの（東京五輪の年の特例は含めない）。
// 春分・秋分の日は、毎年2月に国が翌年分を発表する。ここでは
// 1980〜2099年に使える近似式で求めている。

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

/** その月の第n月曜日（月は1〜12） */
function nthMonday(year: number, month: number, n: number): number {
  const firstDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const firstMonday = 1 + ((8 - firstDow) % 7);
  return firstMonday + (n - 1) * 7;
}

function equinoxDay(year: number, base: number): number {
  const y = year - 1980;
  return Math.floor(base + 0.242194 * y - Math.floor(y / 4));
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const dow = (isoDate: string) => new Date(`${isoDate}T00:00:00Z`).getUTCDay();

/** その年の祝日。キーは YYYY-MM-DD、値は祝日の名前 */
export function japaneseHolidays(year: number): Map<string, string> {
  const base: [string, string][] = [
    [iso(year, 1, 1), '元日'],
    [iso(year, 1, nthMonday(year, 1, 2)), '成人の日'],
    [iso(year, 2, 11), '建国記念の日'],
    [iso(year, 2, 23), '天皇誕生日'],
    [iso(year, 3, equinoxDay(year, 20.8431)), '春分の日'],
    [iso(year, 4, 29), '昭和の日'],
    [iso(year, 5, 3), '憲法記念日'],
    [iso(year, 5, 4), 'みどりの日'],
    [iso(year, 5, 5), 'こどもの日'],
    [iso(year, 7, nthMonday(year, 7, 3)), '海の日'],
    [iso(year, 8, 11), '山の日'],
    [iso(year, 9, nthMonday(year, 9, 3)), '敬老の日'],
    [iso(year, 9, equinoxDay(year, 23.2488)), '秋分の日'],
    [iso(year, 10, nthMonday(year, 10, 2)), 'スポーツの日'],
    [iso(year, 11, 3), '文化の日'],
    [iso(year, 11, 23), '勤労感謝の日'],
  ];

  const holidays = new Map(base);

  // 国民の休日：前の日と次の日が祝日にはさまれた平日（敬老の日と秋分の日のあいだなど）
  for (const [date] of base) {
    const next = addDays(date, 1);
    const afterNext = addDays(date, 2);
    if (!holidays.has(next) && holidays.has(afterNext) && dow(next) !== 0) {
      holidays.set(next, '国民の休日');
    }
  }

  // 振替休日：祝日が日曜なら、その後の最初の「祝日でない日」が休み
  for (const [date] of base) {
    if (dow(date) !== 0) continue;
    let substitute = addDays(date, 1);
    while (holidays.has(substitute)) substitute = addDays(substitute, 1);
    holidays.set(substitute, '振替休日');
  }

  return holidays;
}

const cache = new Map<number, Map<string, string>>();

/** 祝日なら名前、そうでなければ null */
export function holidayName(isoDate: string): string | null {
  const year = Number(isoDate.slice(0, 4));
  if (!Number.isInteger(year)) return null;
  let holidays = cache.get(year);
  if (!holidays) {
    holidays = japaneseHolidays(year);
    cache.set(year, holidays);
  }
  return holidays.get(isoDate) ?? null;
}
