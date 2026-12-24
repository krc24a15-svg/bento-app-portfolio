import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminOrder } from '../_lib/types';

/**
 * 注文データの取得と、複数タブが共有する集計を1箇所にまとめたもの。
 *
 * bentoSummary・totalCount は「発注集計」「FAX送信票」「予約者一覧」の
 * 3箇所で使う同じ数字。タブごとに計算し直すと、片方だけ直したときに
 * 数字がずれるバグを踏みやすい（この開発で実際に何度か起きている）ので、
 * ここで1回だけ計算する。
 */
export function useAdminOrders(selectedDate: string) {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);

      const res = await fetch('/admin/api/orders');
      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || 'データ取得に失敗しました。');
      }

      setOrders((json.orders as AdminOrder[]) || []);
    } catch (e) {
      console.error('データ取得エラー:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const filteredHistory = useMemo(
    () =>
      orders.filter(
        (o) => (o.pickup_date || o.created_at?.slice(0, 10)) === selectedDate
      ),
    [orders, selectedDate]
  );

  const bentoSummary = useMemo(
    () =>
      filteredHistory.reduce(
        (acc, order) => {
          const name = order.bento?.name || '不明な弁当';
          acc[name] = (acc[name] || 0) + (order.quantity || 0);
          return acc;
        },
        {} as Record<string, number>
      ),
    [filteredHistory]
  );

  const totalCount = useMemo(
    () => Object.values(bentoSummary).reduce((a, b) => a + b, 0),
    [bentoSummary]
  );

  return {
    orders,
    loading,
    refetch: fetchOrders,
    filteredHistory,
    bentoSummary,
    totalCount,
  };
}
