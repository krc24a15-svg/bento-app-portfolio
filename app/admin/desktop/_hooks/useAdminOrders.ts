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
/** 注文を取ってくるだけ。画面の状態には触らない（失敗したら例外を投げる） */
async function requestOrders(): Promise<AdminOrder[]> {
  const res = await fetch('/admin/api/orders');
  const json = await res.json().catch(() => ({}));

  if (!res.ok || !json.success) {
    throw new Error(json.error || 'データ取得に失敗しました。');
  }
  return (json.orders as AdminOrder[]) || [];
}

export function useAdminOrders(selectedDate: string) {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  // 最初から読み込み中。画面を開いたときに立て直す必要はない
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 読み込みの途中で画面が閉じられたら、結果を入れない
    let ignore = false;
    requestOrders()
      .then((list) => {
        if (!ignore) setOrders(list);
      })
      .catch((e) => console.error('データ取得エラー:', e))
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  // 保存のあとなどに読み込み直す
  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      setOrders(await requestOrders());
    } catch (e) {
      console.error('データ取得エラー:', e);
    } finally {
      setLoading(false);
    }
  }, []);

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
