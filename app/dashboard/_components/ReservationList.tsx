'use client';

import { formatPickupDate, isNoShow, isOrderable } from '@/utils/schedule';
import { DbOrder } from '../_lib/types';
import { useT } from '@/app/_lib/i18n/useT';
import { translateDate } from '@/app/_lib/dateLabel';

type Props = {
  orders: DbOrder[];
  onEdit: (order: DbOrder) => void;
  onCancel: (order: DbOrder) => void;
};

export function ReservationList({ orders, onEdit, onCancel }: Props) {
  const t = useT();

  if (orders.length === 0) {
    return (
      <div className="db-empty">
        <b>{t('まだ予約がありません')}</b>
        <span>{t('下のボタンからお弁当をえらべます')}</span>
      </div>
    );
  }

  return (
    <div>
      {orders.map((item) => {
        const done = item.status === 'completed';
        const closed = !isOrderable(item.pickup_date);
        const noShow = isNoShow(item.pickup_date, item.status);

        return (
          <div key={item.id} className={`db-item${done ? ' is-done' : ''}${noShow ? ' is-noshow' : ''}`}>
            <div className="body">
              <div className="d">{translateDate(formatPickupDate(item.pickup_date), t)}</div>

              <h3>{item.bento?.name}</h3>

              {/* 以前ここは「予約完了」だった。
                  一覧に出ている時点で予約できているので、その札は情報を足していない。
                  代わりに、当日いちばん必要になる受取場所を出す。
                  「〇号館でお受け取り」の行はこれと重複するので消した。 */}
              <span className="st">{t(item.pickup_location)}</span>

              {/* 受渡担当が名前で見つけられないときの保険。控えめに小さく出す */}
              {item.reservation_code && <span className="code">No. {item.reservation_code}</span>}
            </div>

            {done ? (
              <div className="db-state is-done">{t('受取済み')}</div>
            ) : noShow ? (
              <div className="db-state is-noshow">{t('未受取')}</div>
            ) : closed ? (
              <div className="db-state is-closed">{t('受付終了')}</div>
            ) : (
              <div className="db-ops">
                <button className="db-editbtn" onClick={() => onEdit(item)}>
                  {t('変更')}
                </button>

                <button
                  className="db-editbtn db-cancelbtn"
                  onClick={() => onCancel(item)}
                >
                  {t('キャンセル')}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
