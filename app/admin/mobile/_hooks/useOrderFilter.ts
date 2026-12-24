import { useMemo, useState } from 'react';
import { AdminOrder } from '../_lib/types';

export function useOrderFilter(visibleOrders: AdminOrder[]) {
  const [bentoFilter, setBentoFilter] = useState<string | null>(null);

  // お弁当ごとの残り（未受取）と全体の数。チップに出す
  const bentoCounts = useMemo(() => {
    const map = new Map<string, { name: string; total: number; pending: number }>();

    for (const o of visibleOrders) {
      const name = o.bento?.name || '不明な弁当';
      const row = map.get(name) || { name, total: 0, pending: 0 };
      row.total += o.quantity || 1;
      if (o.status !== 'completed') row.pending += o.quantity || 1;
      map.set(name, row);
    }

    return [...map.values()].sort((a, b) => b.total - a.total);
  }, [visibleOrders]);

  const filteredOrders = useMemo(
    () => (bentoFilter ? visibleOrders.filter((o) => (o.bento?.name || '不明な弁当') === bentoFilter) : visibleOrders),
    [visibleOrders, bentoFilter]
  );

  return { bentoFilter, setBentoFilter, bentoCounts, filteredOrders };
}
