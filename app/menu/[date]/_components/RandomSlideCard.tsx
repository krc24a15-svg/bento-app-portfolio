'use client';

import { useT } from '@/app/_lib/i18n/useT';
export function RandomSlideCard() {
  const t = useT();

  return (
    <div className="md-card">
      <div className="ph wood">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="md-qmark" src="/images/random.svg" alt="" aria-hidden />
      </div>

      <h3>{t('おまかせ')}</h3>

      <p className="desc">{t('どれにするか決められない人へ')}</p>
    </div>
  );
}
