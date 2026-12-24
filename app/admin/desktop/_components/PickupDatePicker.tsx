import { AdminOrder } from '../_lib/types';
import { formatJaDate } from '../_lib/dateHelpers';

type Props = {
  loading: boolean;
  orders: AdminOrder[];
  availableDates: string[];
  selectedDate: string;
  onSelect: (dateStr: string) => void;
};

export function PickupDatePicker({
  loading,
  orders,
  availableDates,
  selectedDate,
  onSelect,
}: Props) {
  if (loading && orders.length === 0) {
    return (
      <div className="ad-days">
        <p style={{ fontSize: 13, color: 'var(--dim)', padding: '12px 0' }}>
          注文データを読み込んでいます...
        </p>
      </div>
    );
  }

  // 選べる日が1日も無いとき（年末年始などで先まで休みが続く）。
  // 以前は何も出ず、下に「この日 の予約はありません」と日付が空のまま出ていた。
  if (availableDates.length === 0) {
    return (
      <div className="ad-days">
        <p className="ad-days-none">
          受け取れる日がありません。販売カレンダーで、この先の平日が休みになっています。
        </p>
      </div>
    );
  }

  return (
    <div className="ad-days">
      {availableDates.map((dateStr) => {
        const countForDate = orders
          .filter(
            (o) => (o.pickup_date || o.created_at?.slice(0, 10)) === dateStr
          )
          .reduce((sum, o) => sum + o.quantity, 0);

        return (
          <button
            key={dateStr}
            className={`ad-day${dateStr === selectedDate ? ' on' : ''}`}
            onClick={() => onSelect(dateStr)}
          >
            <div className="d">{formatJaDate(dateStr)}</div>
            <div className="c">{countForDate} 個の予約</div>
          </button>
        );
      })}
    </div>
  );
}
