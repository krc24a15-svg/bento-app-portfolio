'use client';

import { useT } from '@/app/_lib/i18n/useT';
type Props = {
  changed: boolean;
  saving: boolean;
  onSave: () => void;
};

// 下に固定する「変更内容を保存」。
// お弁当も号館も元のままなら押せない（保存しても何も変わらないため）。
export function ChangeSaveButton({ changed, saving, onSave }: Props) {
  const t = useT();

  const enabled = changed && !saving;

  return (
    <div className="board-ctawrap">
      <button
        className={`board-cta${enabled ? '' : ' is-off'}`}
        aria-disabled={!enabled}
        onClick={enabled ? onSave : undefined}
      >
        {saving ? t('保存しています...') : t('変更内容を保存')}
      </button>
    </div>
  );
}
