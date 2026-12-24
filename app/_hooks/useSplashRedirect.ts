import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { generateUpcomingSchedules } from '@/utils/schedule';
import { fetchMenuOverrides } from '@/app/_lib/menuOverrides';

/** スプラッシュを見せている時間（フェードアウトの時間を含む） */
export const SPLASH_MS = 3200;
/** 消えぎわのフェードにかける時間 */
export const FADE_MS = 700;

export function useSplashRedirect() {
  const router = useRouter();
  const [drawn, setDrawn] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const started = useRef(false);

  // 遷移先（直近の受取日）。休業日の取得を待たず仮の値を入れておき、
  // 取得できたら休業日を除いた正しい日に差し替える。
  // 遷移は SPLASH_MS 後（3.2秒）なので、その前に届けば間に合う。
  const nextDayRef = useRef<ReturnType<typeof generateUpcomingSchedules>[number] | null>(
    generateUpcomingSchedules().find((s) => s.isAvailable) ?? null
  );

  useEffect(() => {
    const id = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    // 開発中は React が「準備 → 片付け → もう一度準備」と2回動かす。
    // 読み込みは1回で足りるので印で止めるが、タイマーは片付けで消えるので毎回セットし直す。
    // （タイマーまで印で止めると、2回目に何もセットされず、スプラッシュから先へ進まない）
    if (!started.current) {
      started.current = true;

      // 休業日を除いた正しい遷移先に差し替える。
      // 渡さないと休業日を除けず、閉まっている日へ案内してしまう。
      // 献立の指定も一緒に渡す（片方だけだと画面ごとに違う献立が出る）。
      Promise.all([
        supabase.from('closed_dates').select('date'),
        fetchMenuOverrides(),
      ]).then(([{ data, error }, overrides]) => {
        const closedDates = !error && data ? data.map((row) => row.date as string) : [];

        // generateUpcomingSchedules は休業日・締切済みの日も含めて
        // 返すので、実際に予約できる最初の1件を選ぶ。
        nextDayRef.current =
          generateUpcomingSchedules(closedDates, overrides).find((s) => s.isAvailable) ?? null;
      });
    }

    // データの読み込みを待たず、決まった時間で次へ進む。
    // 通信が遅い・失敗した場合でもスプラッシュに留まり続けないようにするため。
    //
    // 先にフェードを始めてから、消えきったところで移動する。
    // いきなり router.replace すると画面がぷつっと切り替わって見える。
    const fadeTimer = window.setTimeout(() => setLeaving(true), SPLASH_MS - FADE_MS);
    const goTimer = window.setTimeout(() => {
      const nextDay = nextDayRef.current;
      router.replace(nextDay ? `/menu/${nextDay.isoDate}` : '/dashboard');
    }, SPLASH_MS);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(goTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { drawn, leaving };
}
