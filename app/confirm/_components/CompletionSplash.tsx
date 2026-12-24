'use client';

import { FADE_MS } from '../_lib/constants';
import { useT } from '@/app/_lib/i18n/useT';

type Props = {
  visible: boolean;
  leaving: boolean;
};

export function CompletionSplash({ visible, leaving }: Props) {
  const t = useT();

  if (!visible) return null;

  return (
    <div
      className={`cf-splash${leaving ? ' is-leaving' : ''}`}
      style={{ ['--fade' as string]: `${FADE_MS}ms` }}
    >
      <div className="cf-splash-in">
        <svg className="mark" viewBox="0 0 100 100" aria-hidden>
          <path
            pathLength="1"
            d="M50 8 C74 8 92 26 92 50 C92 74 74 92 50 92 C26 92 8 74 8 50 C8 26 27 9 50 8 Z"
          />
          <path className="tick" pathLength="1" d="M30 52 L44 66 L71 36" />
        </svg>
        <div className="title" style={{ fontFamily: 'var(--hand)' }}>
          Thank you!
        </div>
        <p className="msg">{t('予約が完了しました。')}</p>
      </div>
    </div>
  );
}
