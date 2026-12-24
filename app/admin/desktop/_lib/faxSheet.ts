
/** 送り先（宛先）。紙の左上に出る。 */
export const FAX_VENDOR = {
  name: 'サンプル弁当店　惣菜部',
  phone: '000-000-0001',
} as const;

/** 発注元。紙の右下に出る。 */
export const FAX_SENDER = {
  school: '専門学校国際理工カレッジ',
  tel: '000-000-0002',
  fax: '000-000-0003',
} as const;

/** 表題に使う学校名。紙では正式名称より短い呼び方で書かれている。 */
export const FAX_SCHOOL_LABEL = '国際理工カレッジ';

const WEEKDAY = ['日', '月', '火', '水', '木', '金', '土'];

export function formatFaxDate(isoDate: string): string {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return isoDate;

  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const weekday = WEEKDAY[new Date(year, month - 1, day).getDay()];

  return `${month}月${day}日(${weekday})`;
}
