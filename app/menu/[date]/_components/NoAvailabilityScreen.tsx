'use client';

import { useT } from '@/app/_lib/i18n/useT';
type Props = {
  onGoHome: () => void;
};

export function NoAvailabilityScreen({ onGoHome }: Props) {
  const t = useT();

  return (
    <div className="md-guard">
      <div className="box">
        <b>{t('ただいま予約を受け付けておりません')}</b>
        <p>
          {t('近い受取日はすべて休業日のため、いまご案内できる日がありません。')}
          <br />
          {t('受付が再開しましたら、あらためてお知らせします。')}
        </p>
        <button type="button" className="board-cta" style={{ marginTop: 16 }} onClick={onGoHome}>
          {t('ホームへもどる')}
        </button>
      </div>
    </div>
  );
}
