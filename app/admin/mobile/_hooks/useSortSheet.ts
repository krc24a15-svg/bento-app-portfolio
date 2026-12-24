import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminOrder, BUILDINGS } from '../_lib/types';
import { formatPickupDate } from '../_lib/format';
import { useTodayIso } from './useTodayIso';

const LOAD_ERROR = 'データ取得に失敗しました。通信を確認して、もう一度お試しください。';

/**
 * 全号館の予約を取ってくるだけ。画面の状態には触らない（失敗したら例外を投げる）。
 * 号館を指定せずに取ると全号館ぶんが返る（app/admin/api/orders/route.ts）。
 */
async function requestAllOrders(): Promise<AdminOrder[]> {
  const res = await fetch('/admin/api/orders');
  const json = await res.json().catch(() => ({}));

  if (!res.ok || !json.success) {
    throw new Error(json.error || 'データ取得に失敗しました。');
  }
  return (json.orders as AdminOrder[]) || [];
}

export function useSortSheet(active: boolean) {
  const [selectedBuilding, setSelectedBuilding] = useState<string | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(active);
  const [error, setError] = useState<string | null>(null);
  const todayIso = useTodayIso();

  // 仕分けを開いた・離れたときの切り替えは、描画の途中で前回と比べて直す（React の推奨する形）。
  // 仕分けから離れたら号館の選択も戻す。次に開いたとき、前回の号館が開いたままだと
  // 「分け終わった号館」をもう一度分けてしまう。
  const [prevActive, setPrevActive] = useState(active);
  if (active !== prevActive) {
    setPrevActive(active);
    if (active) {
      setLoading(true);
      setError(null);
    } else {
      setSelectedBuilding(null);
    }
  }

  // 仕分けを開いたら読み込む。途中で離れたら、結果を入れない
  useEffect(() => {
    if (!active) return;
    let ignore = false;
    requestAllOrders()
      .then((list) => {
        if (!ignore) setOrders(list);
      })
      .catch((e) => {
        console.error('仕分け表の取得エラー:', e);
        if (!ignore) setError(LOAD_ERROR);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [active]);

  // 手で読み込み直すとき
  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setOrders(await requestAllOrders());
    } catch (e) {
      console.error('仕分け表の取得エラー:', e);
      setError(LOAD_ERROR);
    } finally {
      setLoading(false);
    }
  }, []);

  const sheet = useMemo(() => {
    const todays = todayIso
      ? orders.filter((o) => (o.pickup_date || o.created_at?.slice(0, 10)) === todayIso)
      : [];

    // 号館 → 弁当名 → 個数
    const grid: Record<string, Record<string, number>> = {};
    const bentoTotals: Record<string, number> = {};

    for (const o of todays) {
      const building = o.pickup_location || '未指定';
      const name = o.bento?.name || '不明な弁当';
      const qty = o.quantity || 0;

      if (!grid[building]) grid[building] = {};
      grid[building][name] = (grid[building][name] || 0) + qty;
      bentoTotals[name] = (bentoTotals[name] || 0) + qty;
    }

    // 号館は決まった並び順で出す。
    // 想定外の受取場所が入っていても落とさず、後ろに足す。
    const extras = Object.keys(grid)
      .filter((b) => !BUILDINGS.includes(b))
      .sort((a, b) => a.localeCompare(b, 'ja'));

    const buildings = [...BUILDINGS, ...extras].filter((b) => grid[b]);

    // 弁当名は毎回同じ並びにする。
    // 注文の入った順にすると、更新するたびに列が入れ替わって数え間違いのもとになる。
    const bentoNames = Object.keys(bentoTotals).sort((a, b) => a.localeCompare(b, 'ja'));

    const buildingTotals: Record<string, number> = {};
    for (const b of buildings) {
      buildingTotals[b] = Object.values(grid[b]).reduce((x, y) => x + y, 0);
    }

    const total = Object.values(bentoTotals).reduce((x, y) => x + y, 0);

    return { grid, buildings, bentoNames, buildingTotals, bentoTotals, total };
  }, [orders, todayIso]);

  return {
    selectedBuilding,
    setSelectedBuilding,
    loading,
    error,
    todayIso,
    todayLabel: todayIso ? formatPickupDate(todayIso) : '',
    refetch: fetchAll,
    ...sheet,
  };
}

export type SortSheetState = ReturnType<typeof useSortSheet>;
