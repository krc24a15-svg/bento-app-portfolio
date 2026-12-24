import { useCallback, useEffect, useState } from 'react';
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

export function useMenuNotice() {
  // まだ閉じていない重要なお知らせ（新しい順）
  const [notices, setNotices] = useState<NoticeRow[]>([]);

  const fetchNotice = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .eq('enabled', true)
        .order('created_at', { ascending: false });

      if (error || !data) return;

      // 掲載期間の判定は notice.ts に集約してある。
      // 日付だけの文字列を素朴に new Date() すると協定世界時の午前0時になり、
      // 「終了日を今日にすると朝には消える」というズレが出る。
      // 並び順は管理画面・ダッシュボードと同じ（新しい順）。
      const toShow = sortNotices(data).filter(
        (row) => isNoticeActive(row) && noticePriority(row) === 'high' && !isNoticeDismissed(row)
      );

      // 表示すると同時に既読にする。✕を押させて初めて既読にする形だと、
      // 閉じずにアプリを離れた人には次の起動でまた同じものが出てしまう。
      toShow.forEach((row) => rememberNoticeDismissed(row));

      setNotices(toShow);
    } catch (e) {
      console.error('お知らせエラー:', e);
    }
  }, []);

  useEffect(() => {
    fetchNotice();

    const interval = setInterval(fetchNotice, REFRESH_INTERVAL_MS);

    const onVisible = () => {
      if (document.visibilityState === 'visible') fetchNotice();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [fetchNotice]);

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
