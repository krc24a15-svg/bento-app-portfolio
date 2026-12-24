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

/** 集計を取ってくるだけ。画面の状態には触らない（失敗したら例外を投げる） */
async function requestResults(): Promise<SurveyResults> {
  const res = await fetch('/admin/api/survey');
  const json = await res.json().catch(() => ({}));

  if (!res.ok || !json.success) {
    throw new Error(json.error || 'データ取得に失敗しました。');
  }

  return {
    total: json.total ?? 0,
    average: json.average ?? null,
    distribution: json.distribution ?? { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    responses: json.responses ?? [],
  };
}

const errorText = (e: unknown) => {
  console.error('アンケートの取得エラー:', e);
  return e instanceof Error ? e.message : 'データ取得に失敗しました。';
};

/** 改善アンケートの集計の取得。 */
export function useSurveyResults() {
  const [data, setData] = useState<SurveyResults | null>(null);
  // 最初から読み込み中。画面を開いたときに立て直す必要はない
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // 読み込みの途中で画面が閉じられたら、結果を入れない
    let ignore = false;
    requestResults()
      .then((results) => {
        if (!ignore) setData(results);
      })
      .catch((e) => {
        if (!ignore) setError(errorText(e));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  // 読み込み直すとき
  const fetchResults = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await requestResults());
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, []);

  return { data, loading, error, refetch: fetchResults };
}
