import { useState } from 'react';

/**
 * 事務からの予約取り消し。
 *
 * 生徒がスマホを忘れた・壊した等で自分では操作できないときの救済。
 * 取り消しは元に戻せないので、同じボタンを2回押させる。
 * ブラウザの confirm() は使わない（環境によっては出ないまま false が返り、
 * 「押しても何も起きない」に見える。生徒側で実際に起きた不具合）。
 */
export function useAdminCancel(onCanceled: () => void | Promise<void>) {
  const [cancelingId, setCancelingId] = useState<string | null>(null);
  const [cancelBusyId, setCancelBusyId] = useState<string | null>(null);

  const askCancel = (orderId: string) => setCancelingId(orderId);
  const cancelAsk = () => setCancelingId(null);

  const confirmCancel = async (orderId: string) => {
    setCancelBusyId(orderId);

    try {
      const res = await fetch(
        `/admin/api/orders?id=${encodeURIComponent(orderId)}`,
        { method: 'DELETE' }
      );

      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || '予約の取り消しに失敗しました。');
      }

      setCancelingId(null);
      await onCanceled();
    } catch (e) {
      console.error('予約の取り消しエラー:', e);
      alert(e instanceof Error ? e.message : '予約の取り消しに失敗しました。');
    } finally {
      setCancelBusyId(null);
    }
  };

  return { cancelingId, cancelBusyId, askCancel, cancelAsk, confirmCancel };
}
