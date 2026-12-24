'use client';

import { CanceledOrder } from '../_lib/types';
import { formatPickupDate } from '@/utils/schedule';
import { useT } from '@/app/_lib/i18n/useT';
import { translateDate } from '@/app/_lib/dateLabel';

type Props = {
  canceled: CanceledOrder[];
};

export function CanceledList({ canceled }: Props) {
  const t = useT();

  if (canceled.length === 0) return null;

  return (
    <div className="db-canceled">
      <div className="lb">{t('キャンセルしました')}</div>
      {canceled.map((c) => (
        <div className="row" key={c.id}>
          <span className="d">{translateDate(formatPickupDate(c.pickup_date), t)}</span>
          <span className="nm">{c.bento_name}</span>
        </div>
      ))}
      <p className="note">{t('締切前なら、下のボタンから予約し直せます。')}</p>
    </div>
  );
}
