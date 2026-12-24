import { useSyncExternalStore } from 'react';

/** スマホの時計での今日（'2026-12-24'）。日付をまたいでも開き直すまでは変えない */
function todayInBrowser(): string {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join(
    '-'
  );
}

let cached: string | null = null;
const getSnapshot = () => (cached ??= todayInBrowser());
// サーバーで描くときは日付を決めない（サーバーとスマホで時計がずれると、表示が食い違うため）
const getServerSnapshot = () => null;
// 変わったことを知らせる相手はいない（開いているあいだは同じ日付を使う）
const subscribe = () => () => {};

/**
 * 受取口の画面で使う「今日」。サーバーで描くときは null、ブラウザでは今日の日付になる。
 * effect の中で setState して入れると、描画がもう1回余分に走るので、この形で読む。
 */
export function useTodayIso(): string | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
