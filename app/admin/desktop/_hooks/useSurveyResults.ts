import { useCallback, useEffect, useState } from 'react';

export type SurveyResponse = {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  user: { name: string; department: string | null; grade: string | null } | null;
};

export type SurveyResults = {
  total: number;
  average: number | null;
  distribution: Record<number, number>;
  responses: SurveyResponse[];
};

/** 改善アンケートの集計の取得。 */
export function useSurveyResults() {
  const [data, setData] = useState<SurveyResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchResults = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await fetch('/admin/api/survey');
      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || 'データ取得に失敗しました。');
      }

      setData({
        total: json.total ?? 0,
        average: json.average ?? null,
        distribution: json.distribution ?? { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        responses: json.responses ?? [],
      });
    } catch (e) {
      console.error('アンケートの取得エラー:', e);
      setError(e instanceof Error ? e.message : 'データ取得に失敗しました。');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  return { data, loading, error, refetch: fetchResults };
}
