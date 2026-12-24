import { useCallback, useEffect, useState } from 'react';
import { AdminOrder } from '../_lib/types';
import { formatPickupDate } from '../_lib/format';
import { useTodayIso } from './useTodayIso';

/** 自動で取り直す間隔。昼休みのあいだ画面を開きっぱなしにする使い方を想定している */
const RELOAD_MS = 30000;

/**
 * 号館の今日の予約を取ってくるだけ。画面の状態には触らない（失敗したら例外を投げる）。
 *
 * サーバー側にも受取日を渡して絞る。
 * 絞らずに全件取ると、Supabaseの既定上限（1000行）に当たったときに
 * 今日の分から黙って消えることがあるため（route.ts参照）。
 */
async function requestBuildingOrders(building: string, date: string): Promise<AdminOrder[]> {
  const params = new URLSearchParams({ building, date });
  const res = await fetch(`/admin/api/orders?${params.toString()}`);
  const json = await res.json().catch(() => ({}));

  if (!res.ok || !json.success) {
    throw new Error(json.error || 'データ取得に失敗しました。');
  }
  return (json.orders as AdminOrder[]) || [];
}

export function useBuildingOrders() {
  const [selectedBuilding, setSelectedBuilding] = useState<string | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const todayIso = useTodayIso();
  const [scannedOrder, setScannedOrder] = useState<AdminOrder | null>(null);
  // 初回だけ「読み込み中」を出す。自動更新のたびに一覧が消えると、
  // 押そうとしていたボタンが手の下から無くなる
  const [firstLoadDone, setFirstLoadDone] = useState(false);
  const loading = selectedBuilding !== null && todayIso !== null && !firstLoadDone;

  const todayLabel = todayIso ? formatPickupDate(todayIso) : '';

  useEffect(() => {
    if (!selectedBuilding || !todayIso) return;

    // 号館を変えた・画面を離れたあとに届いた古い結果は入れない
    let ignore = false;
    const reload = () => {
      requestBuildingOrders(selectedBuilding, todayIso)
        .then((list) => {
          if (!ignore) setOrders(list);
        })
        .catch((e) => console.error('データ取得エラー:', e))
        .finally(() => {
          if (!ignore) setFirstLoadDone(true);
        });
    };

    reload();
    const timer = window.setInterval(reload, RELOAD_MS);
    // 他のアプリから戻ってきたとき。事務が取消した予約を持ったまま渡さないように
    const onWake = () => {
      if (document.visibilityState === 'visible') reload();
    };
    document.addEventListener('visibilitychange', onWake);
    window.addEventListener('focus', reload);

    return () => {
      ignore = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onWake);
      window.removeEventListener('focus', reload);
    };
  }, [selectedBuilding, todayIso]);

  // 手で読み込み直すとき
  const fetchOrders = useCallback(async () => {
    if (!selectedBuilding || !todayIso) return;
    try {
      setOrders(await requestBuildingOrders(selectedBuilding, todayIso));
    } catch (e) {
      console.error('データ取得エラー:', e);
    }
  }, [selectedBuilding, todayIso]);

  const handleToggleComplete = async (orderId: string, currentStatus: 'pending' | 'completed') => {
    const nextStatus = currentStatus === 'completed' ? 'pending' : 'completed';

    try {
      const res = await fetch('/admin/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, status: nextStatus }),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || 'ステータスの更新に失敗しました。');
      }

      // ローカルの received_at も即座に反映（完了なら現在時刻、未受取なら null）
      const updatedReceivedAt = nextStatus === 'completed' ? new Date().toISOString() : null;

      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, status: nextStatus, received_at: updatedReceivedAt } : o
        )
      );

      setScannedOrder((prev) =>
        prev && prev.id === orderId ? { ...prev, status: nextStatus, received_at: updatedReceivedAt } : prev
      );
    } catch (e) {
      console.error('ステータス更新エラー:', e);
      alert('ステータスの更新に失敗しました。');
    }
  };

  // 未受取が上、受け取った人は下へ送る（渡す相手を探す時間を短くする）
  const visibleOrders = (
    todayIso
      ? orders.filter((o) => (o.pickup_date || o.created_at?.slice(0, 10)) === todayIso)
      : []
  )
    .slice()
    .sort((a, b) => {
      const doneA = a.status === 'completed' ? 1 : 0;
      const doneB = b.status === 'completed' ? 1 : 0;
      if (doneA !== doneB) return doneA - doneB;
      if (doneA === 1) {
        // 受け取った人どうしは、新しく渡したほうを上に（取消はだいたい直後に押す）
        return (b.received_at || '').localeCompare(a.received_at || '');
      }
      return (a.reservation_code || '').localeCompare(b.reservation_code || '');
    });

  const totalCount = visibleOrders.length;
  const completedCount = visibleOrders.filter((o) => o.status === 'completed').length;
  const pendingCount = totalCount - completedCount;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return {
    selectedBuilding,
    setSelectedBuilding,
    orders,
    loading,
    todayIso,
    todayLabel,
    fetchOrders,
    handleToggleComplete,
    visibleOrders,
    totalCount,
    completedCount,
    pendingCount,
    progress,
    scannedOrder,
    setScannedOrder,
  };
}

export type BuildingOrdersState = ReturnType<typeof useBuildingOrders>;
