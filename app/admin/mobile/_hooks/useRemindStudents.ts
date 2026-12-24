import { useMemo, useState } from 'react';
import { AdminOrder, PendingStudent } from '../_lib/types';
import { formatPickupDate } from '../_lib/format';
import { formatGradeClass } from '@/lib/departmentData';

/**
 * 未受取者への催促（連絡先一覧・アプリ通知の送信）。
 *
 * 催促の対象は、いま画面に出している範囲に合わせる。
 *   「本日」表示 … 本日受取ぶんの未受取だけ（ふだんの運用はこちら）
 *
 * 日付を絞らずに送ると、明日の予約を入れただけの生徒に
 * 「まだ受け取られていません」が飛ぶ。既定は必ず本日ぶんにしておくこと。
 */
export function useRemindStudents(
  visibleOrders: AdminOrder[],
  selectedBuilding: string | null,
  todayIso: string | null
) {
  const [showCallList, setShowCallList] = useState(false);
  const [sendingPush, setSendingPush] = useState(false);

  const pendingStudents = useMemo<PendingStudent[]>(() => {
    const map = new Map<string, PendingStudent>();

    for (const order of visibleOrders) {
      if (order.status === 'completed') continue;

      const user = order.user;
      const name = user?.name || '名称未設定';
      const phone = user?.phone_number?.trim() || '';
      const key = phone || `name:${name}`;

      const date = formatPickupDate(order.pickup_date || order.created_at?.slice(0, 10));
      const item = `${date} ${order.bento?.name || '不明な弁当'} ×${order.quantity}`;

      const existing = map.get(key);
      if (existing) {
        existing.items.push(item);
      } else {
        map.set(key, {
          name,
          phone,
          classText: user ? formatGradeClass(user.department, user.grade, user.class_name) : '',
          items: [item],
        });
      }
    }

    return Array.from(map.values());
  }, [visibleOrders]);

  const handleSendPush = async () => {
    if (!confirm(`【${selectedBuilding}】の未受取者にアプリ通知を送信しますか？`)) return;

    setSendingPush(true);
    try {
      const res = await fetch('/remind', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          building: selectedBuilding,
          pickupDate: todayIso,
        }),
      });

      const data = await res.json().catch(() => ({}));
      alert(res.ok ? data.message || '通知を送信しました。' : data.error || '送信に失敗しました。');
    } catch (e) {
      console.error(e);
      alert('通信エラーが発生しました。');
    } finally {
      setSendingPush(false);
    }
  };

  return { pendingStudents, showCallList, setShowCallList, sendingPush, handleSendPush };
}
