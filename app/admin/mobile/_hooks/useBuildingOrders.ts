import { useCallback, useEffect, useRef, useState } from 'react';
import { AdminOrder } from '../_lib/types';
import { formatPickupDate } from '../_lib/format';

/** 自動で取り直す間隔。昼休みのあいだ画面を開きっぱなしにする使い方を想定している */
const RELOAD_MS = 30000;

export function useBuildingOrders() {
  const [selectedBuilding, setSelectedBuilding] = useState<string | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [todayIso, setTodayIso] = useState<string | null>(null);
  const [scannedOrder, setScannedOrder] = useState<AdminOrder | null>(null);
  // 初回だけ「読み込み中」を出す。自動更新のたびに一覧が消えると、
  // 押そうとしていたボタンが手の下から無くなる
  const loadedOnce = useRef(false);

  useEffect(() => {
    const d = new Date();
    setTodayIso(
      [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join(
        '-'
      )
    );
  }, []);

  const todayLabel = todayIso ? formatPickupDate(todayIso) : '';

  // サーバー側にも受取日を渡して絞る。
  // 絞らずに全件取ると、Supabaseの既定上限（1000行）に当たったときに
  // 今日の分から黙って消えることがあるため（route.ts参照）。
  // 'all' はもともと本番前に外す想定の確認用表示なので、ここでは絞らない。
  const fetchOrders = useCallback(async () => {
    if (!selectedBuilding) return;
    if (!todayIso) return;

    try {
      if (!loadedOnce.current) setLoading(true);
      const params = new URLSearchParams({ building: selectedBuilding });
      params.set('date', todayIso);

      const res = await fetch(`/admin/api/orders?${params.toString()}`);
      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || 'データ取得に失敗しました。');
      }

      setOrders((json.orders as AdminOrder[]) || []);
      loadedOnce.current = true;
    } catch (e) {
      console.error('データ取得エラー:', e);
    } finally {
      setLoading(false);
    }
  }, [selectedBuilding, todayIso]);

  useEffect(() => {
    if (!selectedBuilding) return;
    fetchOrders();

    const timer = window.setInterval(fetchOrders, RELOAD_MS);
    // 他のアプリから戻ってきたとき。事務が取消した予約を持ったまま渡さないように
    const onWake = () => {
      if (document.visibilityState === 'visible') fetchOrders();
    };
    document.addEventListener('visibilitychange', onWake);
    window.addEventListener('focus', fetchOrders);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onWake);
      window.removeEventListener('focus', fetchOrders);
    };
  }, [selectedBuilding, fetchOrders]);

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
