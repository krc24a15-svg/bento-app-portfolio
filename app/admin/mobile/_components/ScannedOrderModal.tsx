import { AdminOrder } from '../_lib/types';
import { formatPickupDate, formatReceivedAt } from '../_lib/format';
import { formatGradeClass } from '@/lib/departmentData';

type Props = {
  order: AdminOrder;
  todayIso: string | null;
  todayLabel: string;
  onClose: () => void;
  onToggleComplete: (orderId: string, currentStatus: 'pending' | 'completed') => void;
};

export function ScannedOrderModal({ order, todayIso, todayLabel, onClose, onToggleComplete }: Props) {
  const scannedPickupIso = order.pickup_date || order.created_at?.slice(0, 10);
  const isScannedToday = scannedPickupIso === todayIso;
  const scannedPickupLabel = formatPickupDate(scannedPickupIso);

  return (
    <div className="mb-modal" onClick={onClose}>
      <div className="mb-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="hd">
          <span className="nt-tag">{order.pickup_location}</span>
          <div className="nm" style={{ marginTop: 8 }}>
            {order.user?.name || '名称未設定'} 様
          </div>
          <div className="sub">
            {formatGradeClass(order.user?.department, order.user?.grade, order.user?.class_name)}
          </div>
        </div>

        <div className="bd">
          {order.status === 'completed' && (
            <>
              <div className="mb-alert done">
                <b>すでに受け取り済みです</b>
                二重にお渡ししないでください。
              </div>
              {order.received_at && (
                <div className="mb-line">
                  <span className="k">RECEIVED AT</span>
                  <span className="v" style={{ color: 'var(--leaf)', fontWeight: 600 }}>
                    {formatReceivedAt(order.received_at)}
                  </span>
                </div>
              )}
            </>
          )}

          {!isScannedToday && (
            <div className="mb-alert danger">
              <b>本日の分ではありません</b>
              この予約は {scannedPickupLabel} の分です。本日は {todayLabel} です。
            </div>
          )}

          {order.reservation_code && (
            <div className="mb-line">
              <span className="k">CODE</span>
              <span className="v mb-code">{order.reservation_code}</span>
            </div>
          )}
          <div className="mb-line">
            <span className="k">ITEM</span>
            <span className="v">{order.bento?.name}</span>
          </div>
          <div className="mb-line">
            <span className="k">QTY</span>
            <span className="v q">
              {order.quantity}
              <small>個</small>
            </span>
          </div>
          <div className="mb-line">
            <span className="k">DATE</span>
            <span className={`v${isScannedToday ? '' : ' mb-warn'}`}>{scannedPickupLabel}</span>
          </div>
        </div>

        <div className="ft">
          {order.status === 'completed' ? (
            <button
              className="nt-btn mb-btn-danger"
              onClick={() => onToggleComplete(order.id, order.status)}
            >
              受け取りを取り消す
            </button>
          ) : (
            <button
              className={`nt-btn ${isScannedToday ? 'nt-btn-fill' : 'mb-btn-danger'}`}
              onClick={() => onToggleComplete(order.id, order.status)}
            >
              {isScannedToday ? '受取完了' : '別の日の分だが渡す'}
            </button>
          )}

          <button className="nt-btn nt-btn-quiet" onClick={onClose}>
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
}
