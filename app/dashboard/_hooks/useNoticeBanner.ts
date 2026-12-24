import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import {
  isNoticeActive,
  isNoticeDismissed,
  noticePriority,
  rememberNoticeDismissed,
  sortNotices,
} from '@/app/_lib/notice';
import { AnnouncementNotice } from '../_lib/types';

const REFRESH_INTERVAL_MS = 60_000;

/**
 * 帯に出すお知らせを取ってくるだけ。画面の状態には触らない。
 * 取れなかったときは null（いま出ている帯をそのまま残す）。
 */
async function requestBannerNotices(): Promise<AnnouncementNotice[] | null> {
  try {
    const { data, error } = await supabase
      .from('announcements')
      .select('*')
      .eq('enabled', true)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('お知らせの取得エラー:', error);
      return null;
    }

    // 掲載期間の判定は notice.ts に集約してある。
    // 日付だけの文字列を素朴に new Date() すると協定世界時の午前0時になり、
    // 「終了日を今日にすると朝には消える」というズレが出る。
    //
    // すでに閉じた帯は最初から出さない。
    // 重要度の高い順、同じなら新しい順。
    // 管理画面と同じ並びにすること（sortNotices を共有している）。
    return sortNotices(
      (data ?? []).filter((row) => isNoticeActive(row) && !isNoticeDismissed(row, 'banner'))
    );
  } catch (e) {
    console.error('お知らせ処理で予期せぬエラーが発生しました:', e);
    return null;
  }
}

export function useNoticeBanner() {
  const [notices, setNotices] = useState<AnnouncementNotice[]>([]);

  // 開いたときと、60秒ごと・アプリに戻ってきたときに読み込み直す。
  // 画面を離れたあとに届いた結果は入れない。
  useEffect(() => {
    let ignore = false;
    const reload = () => {
      requestBannerNotices().then((rows) => {
        if (!ignore && rows) setNotices(rows);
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

  /** 1件だけ閉じる。他の帯は残る */
  const dismissNotice = useCallback((notice: AnnouncementNotice) => {
    rememberNoticeDismissed(notice, 'banner');
    setNotices((prev) => prev.filter((item) => item !== notice));
  }, []);

  /** 流れる帯をまとめて閉じる。動いているものは1件ずつ狙って押せないため */
  const dismissMany = useCallback((rows: AnnouncementNotice[]) => {
    for (const row of rows) rememberNoticeDismissed(row, 'banner');
    setNotices((prev) => prev.filter((item) => !rows.includes(item)));
  }, []);

  const important = notices.filter((n) => noticePriority(n) === 'high');
  const ticker = notices.filter((n) => noticePriority(n) !== 'high');

  return { notices, important, ticker, dismissNotice, dismissMany };
}
