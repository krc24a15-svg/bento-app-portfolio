import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import {
  isNoticeActive,
  isNoticeDismissed,
  noticePriority,
  rememberNoticeDismissed,
  sortNotices,
} from '@/app/_lib/notice';
import { NoticeRow } from '../_lib/types';

const REFRESH_INTERVAL_MS = 60_000;

/**
 * 掲載中の重要なお知らせを取ってくるだけ（新しい順）。画面の状態には触らない。
 * 取れなかったときは null（いま出ているものをそのまま残す）。
 */
async function requestImportantNotices(): Promise<NoticeRow[] | null> {
  try {
    const { data, error } = await supabase
      .from('announcements')
      .select('*')
      .eq('enabled', true)
      .order('created_at', { ascending: false });

    if (error || !data) return null;

    // 掲載期間の判定は notice.ts に集約してある。
    // 日付だけの文字列を素朴に new Date() すると協定世界時の午前0時になり、
    // 「終了日を今日にすると朝には消える」というズレが出る。
    // 並び順は管理画面・ダッシュボードと同じ（新しい順）。
    return sortNotices(data).filter((row) => isNoticeActive(row) && noticePriority(row) === 'high');
  } catch (e) {
    console.error('お知らせエラー:', e);
    return null;
  }
}

export function useMenuNotice() {
  // まだ閉じていない重要なお知らせ（新しい順）
  const [notices, setNotices] = useState<NoticeRow[]>([]);

  // 開いたときと、60秒ごと・アプリに戻ってきたときに読み込み直す。
  useEffect(() => {
    let ignore = false;
    const reload = () => {
      requestImportantNotices().then((rows) => {
        // 画面を離れたあとに届いた結果は使わない（既読にもしない）
        if (ignore || !rows) return;
        const toShow = rows.filter((row) => !isNoticeDismissed(row));

        // 表示すると同時に既読にする。✕を押させて初めて既読にする形だと、
        // 閉じずにアプリを離れた人には次の起動でまた同じものが出てしまう。
        // 既読にするのは、実際に画面に入れるこのときだけ
        // （先に既読にすると、開発中に effect が2回動いたとき、2回目で消えてしまう）。
        toShow.forEach((row) => rememberNoticeDismissed(row));
        setNotices(toShow);
      });
    };

    reload();
    const interval = setInterval(reload, REFRESH_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') reload();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      ignore = true;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  // 1件だけ閉じる
  const dismissNotice = (target: NoticeRow) => {
    rememberNoticeDismissed(target);
    setNotices((prev) => prev.filter((row) => row !== target));
  };

  // 外側を押したとき。出ているものをまとめて閉じる
  const dismissAll = () => {
    notices.forEach((row) => rememberNoticeDismissed(row));
    setNotices([]);
  };

  return { notices, dismissNotice, dismissAll };
}
