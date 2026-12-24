'use client';

import { DateGroup } from '../_hooks/useConfirmOrder';
import { useT } from '@/app/_lib/i18n/useT';
import { translateDate } from '@/app/_lib/dateLabel';

type Props = {
  itemsByDate: DateGroup[];
  /** 受け取る号館。お品書きで決めたものを、注文の一部として一緒に出す */
  building: string;
};

export function OrderSummaryBlock({ itemsByDate, building }: Props) {
  const t = useT();

  return (
    <div className="cf-block">
      <div className="lb">Order</div>

      {itemsByDate.length === 0 ? (
        <div className="cf-empty">{t('えらんだお弁当がありません')}</div>
      ) : (
        <>
          {itemsByDate.map((group) => (
            <div className="cf-day" key={group.isoDate}>
              <div className="hd">
                <span className="d">{translateDate(group.label, t)}</span>
              </div>

              {group.items.map((item) => (
                <div className="cf-line" key={item.id}>
                  <div>
                    <div className="nm">{item.bento.name}</div>
                  </div>
                  <div className="pr">¥{(item.bento.price * item.count).toLocaleString()}</div>
                </div>
              ))}

              <div className="cf-line cf-pickup">
                <div className="nm">{t('受け取り')}</div>
                <div className="pl">{building ? t(building) : '—'}</div>
              </div>
            </div>
          ))}

        </>
      )}
    </div>
  );
}
