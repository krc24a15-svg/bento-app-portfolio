import { useCallback, useEffect, useState } from 'react';

/** メンテナンスモードの状態取得とON/OFF切り替え（/dev/api/maintenance経由） */
export function useMaintenanceToggle() {
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 画面を開いたときに今の状態を読む。途中で画面が閉じられたら、結果を入れない
  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const res = await fetch('/dev/api/maintenance');
        const json = await res.json().catch(() => ({}));

        if (!res.ok || !json.success) {
          throw new Error(json.error || '状態の取得に失敗しました。');
        }

        if (!ignore) {
          setEnabled(Boolean(json.enabled));
          setError(null);
        }
      } catch (e) {
        if (!ignore) setError(e instanceof Error ? e.message : '状態の取得に失敗しました。');
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, []);

  const toggle = useCallback(async () => {
    setToggling(true);
    setError(null);

    try {
      const res = await fetch('/dev/api/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !enabled }),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || '切り替えに失敗しました。');
      }

      setEnabled(Boolean(json.enabled));
    } catch (e) {
      setError(e instanceof Error ? e.message : '切り替えに失敗しました。');
    } finally {
      setToggling(false);
    }
  }, [enabled]);

  return { enabled, loading, toggling, error, toggle };
}
