'use client';

import { useT } from '@/app/_lib/i18n/useT';

export function LoadingScreen() {
  const t = useT();

  return (
    <p style={{ textAlign: 'center', padding: '120px 0', fontSize: 13, opacity: 0.7 }}>
      {t('お品書きを読み込んでいます...')}
    </p>
  );
}
