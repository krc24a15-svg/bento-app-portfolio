'use client';

import { formatDeadline, formatPickupDate, isOrderable } from '@/utils/schedule';
import { DbOrder } from '../_lib/types';
import { useT } from '@/app/_lib/i18n/useT';
import { translateDate } from '@/app/_lib/dateLabel';

type Props = {
  order: DbOrder;
  cancelStep: 'idle' | 'ask' | 'working';
  onClose: () => void;
  onConfirmCancel: (orderId: string) => void;
};

// 予約のキャンセル確認。
//
// 以前は「変更・キャンセル」1つのボタンから開く選択画面だったが、
// 一覧のボタンを［変更］［キャンセル］に分けたので、ここはキャンセル専用。
// 「変更」は一覧から直接お品書きへ進む（このポップアップは通らない）。
//
// 締切後に［変更］を押したときだけ、理由を出すためにここが開く。

export function ManageOrderModal({ order, cancelStep, onClose, onConfirmCancel }: Props) {
  const t = useT();

  // 締切を過ぎたら操作させない。
  // 発注を出したあとに取り消されると弁当が余るため。
  const orderable = isOrderable(order.pickup_date);

  return (
    <div className="db-modal" onClick={onClose}>
      <div className="db-card" onClick={(e) => e.stopPropagation()}>
        <h3>{orderable ? 'Cancel' : 'Closed'}</h3>
        <p className="sub">{orderable ? t('ごよやくのとりけし') : t('うけつけしゅうりょう')}</p>

        <div className="db-detail">
          <div>
            <dt>{t('お品もの')}</dt>
            <dd>{order.bento?.name}</dd>
          </div>
          <div>
            <dt>{t('受取日')}</dt>
            <dd>{translateDate(formatPickupDate(order.pickup_date), t)}</dd>
          </div>
          <div>
            <dt>{t('受付は')}</dt>
            <dd>{t('{at} まで', { at: translateDate(formatDeadline(order.pickup_date), t) })}</dd>
          </div>
        </div>

        {orderable ? (
          /* 取り消しの確認。元に戻せない操作なので、一度だけ聞き直してから実行する。
             ブラウザの confirm() は使わない（出ないまま false が返る環境がある）。 */
          <>
            <p className="db-note is-thin">{t('この予約をキャンセルします。よろしいですか？')}</p>

            <div className="db-modal-actions">
              <button
                className="db-b db-b-warn"
                disabled={cancelStep === 'working'}
                onClick={() => onConfirmCancel(order.id)}
              >
                {cancelStep === 'working' ? t('キャンセルしています...') : t('はい、キャンセルする')}
              </button>

              <button className="db-b db-b-ghost" disabled={cancelStep === 'working'} onClick={onClose}>
                {t('やめる')}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="db-note">
              {t('受付を終了したため、変更・キャンセルはできません。')}
              <br />
              {t('ご都合が悪くなった場合は、受取カウンターへお申し出ください。')}
            </p>

            <div className="db-modal-actions">
              <button className="db-b db-b-ghost" onClick={onClose}>
                {t('閉じる')}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
