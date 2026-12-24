'use client';

import { noticeDateLabel } from '@/app/_lib/notice';
import { NoticeRow } from '../_lib/types';
import { useT } from '@/app/_lib/i18n/useT';

type Props = {
  notices: NoticeRow[];
  onDismiss: (notice: NoticeRow) => void;
  onDismissAll: () => void;
};

export function MenuNoticeModal({ notices, onDismiss, onDismissAll }: Props) {
  const t = useT();

  if (notices.length === 0) return null;

  return (
    // 外側を押すと、出ているお知らせをまとめて閉じる
    <div className="nt-ovl" onClick={onDismissAll}>
      <div className="nt-stack">
        {notices.map((notice) => {
          // 配信した日（ダッシュボードの帯と同じ出し方）
          const date = noticeDateLabel(notice);

          return (
            <div
              key={notice.id}
              className="nt-modal is-high"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="x"
                onClick={() => onDismiss(notice)}
                aria-label={t('このお知らせを閉じる')}
              >
                ✕
              </button>

              <div className="hd">
                <span className="lb">Important</span>
                {date && <span className="dt">{t('{date} 配信', { date })}</span>}
              </div>

              <p>{notice.text}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
