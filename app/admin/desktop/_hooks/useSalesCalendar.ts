import { useCallback, useEffect, useMemo, useState } from 'react';
import { getGroupForDate, type MenuOverride } from '@/utils/schedule';

/**
 * 販売カレンダーのデータ。
 *
 * 「販売日設定」（休業日）と「日付ごとの献立」（献立の指定）を1つにまとめた。
 * 献立は販売する日だけを数えて A→B→C→D→E と回るので、
 * 休みを1日入れるとその先の献立が全部ずれる。2画面に分かれていると、
 * そのずれが休みを入れる画面に出ない。
 * そこで、保存する前に「どこがどうずれるか」を見せる。
 *
 * どちらの変更も、押した時点では「変更予定（pending）」にたまるだけ。
 * ［保存する］→ 確認モーダルで初めて書き込む。
 *
 * このフックはページ側（page.tsx）で使っているので、
 * 保存前にほかのタブへ移っても変更予定は消えない。
 */

type OverrideRow = { date: string; group_code: string };

type Loaded = {
  closedDates?: string[];
  overrides?: OverrideRow[];
  orderCounts?: Record<string, number>;
};

/** 1日の選び方。休み・順番どおり・献立を指定（A〜E） */
export type DayChoice = 'closed' | 'auto' | string;

const toUtc = (iso: string): Date => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

async function loadAll(): Promise<Loaded> {
  const getJson = (url: string) =>
    fetch(url)
      .then((r) => r.json())
      .catch(() => null);

  const [c, o, n] = await Promise.all([
    getJson('/admin/api/closed-dates'),
    getJson('/admin/api/menu-overrides'),
    getJson('/admin/api/order-counts'),
  ]);

  return {
    closedDates: c?.success && Array.isArray(c.closedDates) ? c.closedDates : undefined,
    overrides:
      o?.success && Array.isArray(o.overrides)
        ? o.overrides.map((r: OverrideRow) => ({ date: r.date, group_code: r.group_code }))
        : undefined,
    orderCounts: n?.success && n.counts ? n.counts : undefined,
  };
}

export function useSalesCalendar() {
  // DB に保存されている状態
  const [closedDates, setClosedDates] = useState<string[]>([]);
  const [overrides, setOverrides] = useState<OverrideRow[]>([]);
  const [orderCounts, setOrderCounts] = useState<Record<string, number>>({});

  // 変更予定。
  //   pendingClosed：日付 → 休みにするなら true、販売日に戻すなら false
  //   pendingMenu  ：日付 → 献立を指定するなら 'A'〜'E'、指定をやめるなら null
  // 保存済みと同じになった日は消す（＝変更なし）。
  const [pendingClosed, setPendingClosed] = useState<Record<string, boolean>>({});
  const [pendingMenu, setPendingMenu] = useState<Record<string, string | null>>({});
  const [saving, setSaving] = useState(false);

  // 読み込んだ結果を画面に入れる。
  // 保存済みと同じになった予定は外す（保存が途中で失敗したとき用）。
  const apply = useCallback((d: Loaded) => {
    if (d.closedDates) {
      const saved = d.closedDates;
      setClosedDates(saved);
      setPendingClosed((prev) => {
        const next = { ...prev };
        for (const [date, isClosed] of Object.entries(prev)) {
          if (saved.includes(date) === isClosed) delete next[date];
        }
        return next;
      });
    }

    if (d.overrides) {
      const rows = d.overrides;
      setOverrides(rows);
      setPendingMenu((prev) => {
        const next = { ...prev };
        for (const [date, group] of Object.entries(prev)) {
          const saved = rows.find((r) => r.date === date)?.group_code ?? null;
          if (saved === group) delete next[date];
        }
        return next;
      });
    }

    if (d.orderCounts) setOrderCounts(d.orderCounts);
  }, []);

  const refetch = useCallback(async () => apply(await loadAll()), [apply]);

  useEffect(() => {
    let alive = true;
    loadAll().then((d) => {
      if (alive) apply(d);
    });
    return () => {
      alive = false;
    };
  }, [apply]);

  // ---- 画面に出す状態（保存済み ＋ 変更予定） ----

  const savedOverrides = useMemo<MenuOverride[]>(
    () => overrides.map((o) => ({ date: o.date, group: o.group_code })),
    [overrides]
  );

  const viewClosedDates = useMemo(() => {
    const set = new Set(closedDates);
    for (const [date, isClosed] of Object.entries(pendingClosed)) {
      if (isClosed) set.add(date);
      else set.delete(date);
    }
    return [...set].sort();
  }, [closedDates, pendingClosed]);

  const viewOverrides = useMemo<MenuOverride[]>(() => {
    const map = new Map(savedOverrides.map((o) => [o.date, o.group]));
    for (const [date, group] of Object.entries(pendingMenu)) {
      if (group === null) map.delete(date);
      else map.set(date, group);
    }
    return [...map].map(([date, group]) => ({ date, group }));
  }, [savedOverrides, pendingMenu]);

  /** 保存済みの状態での、その日の献立 */
  const savedGroup = useCallback(
    (date: string) => getGroupForDate(toUtc(date), closedDates, savedOverrides),
    [closedDates, savedOverrides]
  );

  /** 変更予定を反映した、その日の献立 */
  const viewGroup = useCallback(
    (date: string) => getGroupForDate(toUtc(date), viewClosedDates, viewOverrides),
    [viewClosedDates, viewOverrides]
  );

  /** その日に指定が無かったら何になるか（「順番どおり」の中身） */
  const autoGroup = useCallback(
    (date: string) =>
      getGroupForDate(
        toUtc(date),
        viewClosedDates,
        viewOverrides.filter((o) => o.date !== date)
      ),
    [viewClosedDates, viewOverrides]
  );

  /** 変更予定を反映した、その日の指定（無ければ null） */
  const viewAnchor = useCallback(
    (date: string) => viewOverrides.find((o) => o.date === date)?.group ?? null,
    [viewOverrides]
  );

  // ---- 操作 ----

  /** 指定した日をまとめて「休み」または「販売する日」の予定にする */
  const setClosed = useCallback(
    (dates: string[], isClosed: boolean) => {
      setPendingClosed((prev) => {
        const next = { ...prev };
        for (const date of dates) {
          if (closedDates.includes(date) === isClosed) delete next[date];
          else next[date] = isClosed;
        }
        return next;
      });

      // 休みにする日に、まだ保存していない献立の指定があれば外す
      if (isClosed) {
        setPendingMenu((prev) => {
          const next = { ...prev };
          for (const date of dates) delete next[date];
          return next;
        });
      }
    },
    [closedDates]
  );

  /** 1日の選び方を決める（日付を押したときの選択肢） */
  const choose = useCallback(
    (date: string, choice: DayChoice) => {
      if (choice === 'closed') {
        setClosed([date], true);
        return;
      }

      // 休みだった日に献立を選んだら、販売する日に戻す
      setClosed([date], false);

      const saved = overrides.find((o) => o.date === date)?.group_code ?? null;
      const want = choice === 'auto' ? null : choice;

      setPendingMenu((prev) => {
        const next = { ...prev };
        if (saved === want) delete next[date];
        else next[date] = want;
        return next;
      });
    },
    [overrides, setClosed]
  );

  const discard = useCallback(() => {
    setPendingClosed({});
    setPendingMenu({});
  }, []);

  /** 変更予定をまとめて保存する。失敗したらエラー文を返す */
  const save = useCallback(async (): Promise<string | null> => {
    const post = async (url: string, method: string, body: unknown, fallback: string) => {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.error || fallback);
    };

    const toClose = Object.keys(pendingClosed).filter((d) => pendingClosed[d]);
    const toOpen = Object.keys(pendingClosed).filter((d) => !pendingClosed[d]);

    setSaving(true);
    try {
      if (toClose.length > 0) {
        await post('/admin/api/closed-dates', 'POST', { bulk: true, dates: toClose, isClosed: true }, '休みの保存に失敗しました。');
      }
      if (toOpen.length > 0) {
        await post('/admin/api/closed-dates', 'POST', { bulk: true, dates: toOpen, isClosed: false }, '販売日の保存に失敗しました。');
      }
      for (const [date, group] of Object.entries(pendingMenu)) {
        if (group === null) {
          await post('/admin/api/menu-overrides', 'DELETE', { date }, '献立の指定を取り消せませんでした。');
        } else {
          await post('/admin/api/menu-overrides', 'POST', { date, groupCode: group }, '献立の指定を保存できませんでした。');
        }
      }

      setPendingClosed({});
      setPendingMenu({});
      return null;
    } catch (e) {
      console.error('販売カレンダーの保存エラー:', e);
      return e instanceof Error ? e.message : '保存に失敗しました。';
    } finally {
      // 途中で失敗しても、DB の実際の状態に画面を合わせる
      await refetch();
      setSaving(false);
    }
  }, [pendingClosed, pendingMenu, refetch]);

  /** 変更予定のある日（休み・献立どちらか） */
  const pendingDates = useMemo(
    () => [...new Set([...Object.keys(pendingClosed), ...Object.keys(pendingMenu)])].sort(),
    [pendingClosed, pendingMenu]
  );
  const hasPending = pendingDates.length > 0;

  // 保存し忘れたままページを閉じようとしたら止める
  useEffect(() => {
    if (!hasPending) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasPending]);

  return {
    closedDates,
    viewClosedDates,
    pendingClosed,
    pendingMenu,
    pendingDates,
    hasPending,
    orderCounts,
    saving,
    savedGroup,
    viewGroup,
    autoGroup,
    viewAnchor,
    setClosed,
    choose,
    discard,
    save,
    refetch,
  };
}
