export type AdminOrder = {
  id: string;
  quantity: number;
  total_price: number;
  pickup_location: string; // 例: '2号館', '5号館', '6号館'
  status: 'pending' | 'completed';
  created_at: string;
  pickup_date?: string; // 'YYYY-MM-DD'
  received_at?: string | null; // 受渡完了日時
  /** 予約番号（4文字）。QRが読めないときの手入力用 */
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

export const BUILDINGS = ['2号館', '5号館', '6号館'];

export type PendingStudent = {
  name: string;
  phone: string;
  classText: string;
  items: string[];
};
