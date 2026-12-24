import { AdminOrder } from '../_lib/types';
import { formatPickupDate, formatReceivedAt } from '../_lib/format';
import { formatGradeClass } from '@/lib/departmentData';
import { isNoShow } from '@/utils/schedule';

type Props = {
  loading: boolean;
  orders: AdminOrder[];
  todayIso: string | null;
  onToggleComplete: (orderId: string, currentStatus: 'pending' | 'completed') => void;
};

export function OrderCardList({ loading, orders, todayIso, onToggleComplete }: Props) {
  if (loading) {
    return <p className="mb-none">読み込んでいます...</p>;
  }

  if (orders.length === 0) {
    return <p className="mb-none">本日の受取はありません</p>;
  }

  return (
    <>
      {orders.map((order) => {
        const isCompleted = order.status === 'completed';
        const user = order.user;
        const pickupDate = order.pickup_date || order.created_at?.slice(0, 10);
        // 本日以外は赤い札。予約番号で照会したときに、別の日のものを渡さないため
        const isToday = pickupDate === todayIso;
        const noShow = pickupDate ? isNoShow(pickupDate, order.status) : false;

        return (
          <div
            className={`mb-card${isCompleted ? ' done' : ''}${noShow ? ' noshow' : ''}`}
            key={order.id}
          >
            <div className="body">
              <div className="top">
                <span className={`nt-tag${isToday ? '' : ' warn'}`}>{formatPickupDate(pickupDate)}</span>
                {order.reservation_code && (
                  <span className="code">
                    <span className="k">予約番号：</span>
                    <span className="mb-code">{order.reservation_code}</span>
                  </span>
                )}
                {noShow && <span className="late">未受取</span>}
                {isCompleted && order.received_at && (
                  <span className="at">受渡: {formatReceivedAt(order.received_at)}</span>
                )}
              </div>

              <div className="who">
                {user && (
                  <span className="cls">
                    {formatGradeClass(user.department, user.grade, user.class_name)}
                  </span>
                )}
                <span className="nm">{user?.name || '名称未設定'} 様</span>
              </div>

              <div className="it">
                {order.bento?.name}
                {/* 1個のときは「×1」を出さない。ふだんは全員1個なので、毎行に出ると読む量が増える */}
                {order.quantity > 1 && <b> × {order.quantity}</b>}
              </div>
            </div>

            {isCompleted ? (
              <button className="mb-undo" onClick={() => onToggleComplete(order.id, order.status)}>
                取消
              </button>
            ) : (
              <button className="mb-take" onClick={() => onToggleComplete(order.id, order.status)}>
                受取完了
              </button>
            )}
          </div>
        );
      })}
    </>
  );
}
