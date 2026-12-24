'use client';

import { noticeDateLabel } from '@/app/_lib/notice';
import { AnnouncementNotice } from '../_lib/types';
import { useT } from '@/app/_lib/i18n/useT';


type Props = {
  notices: AnnouncementNotice[];
  onDismissAll: () => void;
};

/** 区切り。文と文の間に入れる */
const SEP = '　◆　';

export function NoticeTicker({ notices, onDismissAll }: Props) {
  const t = useT();

  if (notices.length === 0) return null;

  const line =
    notices
      .map((n) => {
        const text = n.text.replace(/\s+/g, ' ').trim();
        const date = noticeDateLabel(n);
        return date ? `${text}（${date}）` : text;
      })
      .join(SEP) + SEP;

  // 流れる速さ。文字数に比例させる。
  // 一定時間にすると、長い文ほど速くなって読めなくなる。
  // 1文字あたり 0.38秒。短くても 16秒はかけて、せわしなくしない。
  const seconds = Math.max(16, Math.round(line.length * 0.38));

  return (
    <div className="db-ticker">
      {/* 1行目：見出し。流さない */}
      <div className="db-ticker-lb">Notice</div>

      {/* 2行目：流れる文 */}
      <div className="db-ticker-win">
        <div
          className="db-ticker-track"
          style={{ ['--dur' as string]: `${seconds}s` }}
        >
          {/* 同じ文を2つ並べて、-50% まで動かすと切れ目なくつながる。
              1つだけだと、末尾が抜けたあと先頭が来るまで空白が出る。 */}
          <span className="run">{line}</span>
          <span className="run" aria-hidden>
            {line}
          </span>
        </div>
      </div>

      <button
        className="x"
        onClick={onDismissAll}
        aria-label={t('お知らせ{n}件を閉じる', { n: notices.length })}
      >
        ✕
      </button>
    </div>
  );
}
