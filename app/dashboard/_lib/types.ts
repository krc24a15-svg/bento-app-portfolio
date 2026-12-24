export type AnnouncementNotice = {
  id?: string;
  enabled: boolean;
  text: string;
  start_date?: string | null;
  end_date?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  /** 'high' | 'normal' | 'low'。未設定は通常扱い（app/_lib/notice.ts） */
  priority?: string | null;
  created_at?: string | null;
};

/** キャンセルの控え（sql/27）。生徒の画面には1日だけ出す */
export type CanceledOrder = {
  id: string;
  bento_name: string;
  quantity: number;
  pickup_date: string;
  pickup_location?: string | null;
  canceled_at: string;
};

export type DbOrder = {
  id: string;
  quantity: number;
  total_price: number;
  pickup_location: string;
  pickup_date: string;
  /** 予約番号。QRが読めないとき、受渡担当がこれを打ち込む */
  reservation_code?: string | null;
  status: string;
  /** いま予約している弁当。変更画面（/change）で「現在選択中」を出すのに使う */
  bento_id?: string | null;
  bento: {
    name: string;
    price: number;
  };
};
