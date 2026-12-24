'use client';

import { formatDeadline } from '@/utils/schedule';
import { ChangeStatus } from '../_hooks/useChangeOrder';
import { useT } from '@/app/_lib/i18n/useT';
import { translateDate } from '@/app/_lib/dateLabel';

type Props = {
  status: Exclude<ChangeStatus, 'ready'>;
  pickupDate: string | null;
};

// 変更できないときの案内。読み込み中もここで出す。
export function ChangeStatusScreen({ status, pickupDate }: Props) {
  const t = useT();

  if (status === 'loading') {
    return (
      <div className="ch-guard">
        <p>{t('予約を読み込んでいます...')}</p>
      </div>
    );
  }

  const message = {
    noPhone: {
      title: t('この端末では変更できません'),
      body: t('予約をした端末で開いてください。'),
    },
    notFound: {
      title: t('予約が見つかりませんでした'),
      body: t('キャンセル済み、または受け取り済みの可能性があります。予約の確認画面で確かめてください。'),
    },
    closed: {
      title: t('変更の受付を終了しました'),
      body: pickupDate
        ? t('受付は {at} まででした。ご都合が悪くなった場合は、受取カウンターへお申し出ください。', { at: translateDate(formatDeadline(pickupDate), t) })
        : t('ご都合が悪くなった場合は、受取カウンターへお申し出ください。'),
    },
  }[status];

  return (
    <div className="ch-guard">
      <div className="box">
        <b>{message.title}</b>
        <p>{message.body}</p>
      </div>
    </div>
  );
}
