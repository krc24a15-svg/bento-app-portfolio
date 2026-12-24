import { useCallback, useEffect, useState } from 'react';

/** メンテナンスモードの状態取得とON/OFF切り替え（/dev/api/maintenance経由） */
export function useMaintenanceToggle() {
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch('/dev/api/maintenance');
      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || '状態の取得に失敗しました。');
      }

      setEnabled(Boolean(json.enabled));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : '状態の取得に失敗しました。');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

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
