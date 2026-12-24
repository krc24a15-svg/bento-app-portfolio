'use client';

import { useT } from '@/app/_lib/i18n/useT';
type Props = {
  message: string | null;
  onDismiss: () => void;
};

// 操作の結果。alert() の代わり。消えるまで残す方式にして、読み落としを防ぐ。
export function FlashMessage({ message, onDismiss }: Props) {
  const t = useT();

  if (!message) return null;

  return (
    <div className="db-flash" role="status">
      <span>{message}</span>
      <button type="button" aria-label={t('閉じる')} onClick={onDismiss}>
        ✕
      </button>
    </div>
  );
}
