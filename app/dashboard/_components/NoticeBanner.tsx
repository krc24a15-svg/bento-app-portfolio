'use client';

import { noticeDateLabel, noticePriority } from '@/app/_lib/notice';
import { AnnouncementNotice } from '../_lib/types';
import { useT } from '@/app/_lib/i18n/useT';


type Props = {
  notice: AnnouncementNotice;
  onDismiss: () => void;
};

export function NoticeBanner({ notice, onDismiss }: Props) {
  const t = useT();

  const priority = noticePriority(notice);
  const date = noticeDateLabel(notice);

  return (
    <div className={`db-notice is-${priority}`}>
      <button className="x" onClick={onDismiss} aria-label={t('このお知らせを閉じる')}>
        ✕
      </button>

      <div className="hd">
        {/* 重要なものだけ見出しを変える。
            全部同じ「Notice」だと、並んだときに軽重が伝わらない。 */}
        <span className="lb">{priority === 'high' ? 'Important' : 'Notice'}</span>

        {date && <span className="dt">{t('{date} 配信', { date })}</span>}
      </div>

      <p>{notice.text}</p>
    </div>
  );
}
