export type AdminOrder = {
  id: string;
  quantity: number;
  total_price: number;
  pickup_location: string;
  status: 'pending' | 'completed';
  created_at: string;
  pickup_date?: string;
  reservation_code?: string | null;
  bento: {
    name: string;
    price: number;
  };
  user: {
    name: string;
    phone_number?: string;
    department?: string;
    grade?: string;
    class_name?: string;
  };
};

export type AnnouncementNotice = {
  id?: string;
  title?: string | null;
  text: string;
  start_date?: string | null;
  end_date?: string | null;
  enabled: boolean;
  /** 'high' | 'normal' | 'low'。未設定は通常扱い（app/_lib/notice.ts） */
  priority?: string | null;
  created_at?: string | null;
};

export type Tab =
  | 'students'
  | 'orders'
  | 'notice'
  | 'calendar'
  | 'slots'
  | 'bentos'
  | 'survey';

export const TAB_GROUPS: { key: Tab; label: string }[][] = [
  [
    { key: 'students', label: '予約者一覧' },
    { key: 'orders', label: '注文管理' },
    { key: 'notice', label: 'お知らせ配信' },
  ],
  // 「販売日設定」と「日付ごとの献立」を1つにした。
  // 休みを入れると献立がずれるので、同じ画面で見えないと事故になる。
  [{ key: 'calendar', label: '販売カレンダー' }],
  [
    { key: 'slots', label: '献立の組み合わせ' },
    { key: 'bentos', label: '弁当登録' },
    { key: 'survey', label: '改善アンケート' },
  ],
];

/** 受取日を選ぶ意味があるタブ。それ以外では受取日のボタンを出さない */
export const DATE_TABS: Tab[] = ['students', 'orders'];

/**
 * 「注文管理」タブの中のページ。
 *
 *   total … 発注集計。弁当ごとの必要数を画面で確認する
 *   fax   … FAX送信票。同じ数字を、業者へ送る書式で出す
 *
 * 以前は別々のタブだったが、**中身は同じ集計**で、
 * 違うのは「画面で見る形」か「紙の書式か」だけだった。
 * 同じ数字を2つのタブに分けて持つと、片方だけ直したときにずれる。
 * この開発で何度も踏んだ型なので、1つにまとめてある。
 */
export type OrderPage = 'total' | 'fax';

export const ORDER_PAGES: { key: OrderPage; en: string; jp: string }[] = [
  { key: 'total', en: 'Summary', jp: '発注集計' },
  { key: 'fax', en: 'Fax', jp: 'FAX送信票' },
];

export type CalendarDay = {
  dateStr: string;
  day: number;
  isCurrentMonth: boolean;
  isWeekend: boolean;
};
