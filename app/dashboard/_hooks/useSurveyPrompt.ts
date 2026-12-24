'use client';

import { useCallback, useEffect, useState } from 'react';
import { canAskAgain, clearJustOrdered, markSurveySkipped, useJustOrdered } from '@/app/_lib/surveyFlag';
import { useT } from '@/app/_lib/i18n/useT';

/**
 * 改善アンケートのポップアップ。
 *
 * **予約を確定してダッシュボードに戻ってきたときだけ**出す。
 * ダッシュボードを開くたびに出すと、予約を見に来ただけの人の邪魔になる。
 *
 * それに加えて、サーバー側で次の2つを確かめている（/api/survey）。
 *   ・2回以上注文している（1回目の直後は、受け取りまで済んでいないので
 *     良し悪しを答えようがない）
 *   ・まだ答えていない
 *
 * 答えないまま閉じられた場合は、**注文4回ぶん空けてから**聞き直す。
 * 答えるまで毎回出すと、予約するたびに同じお願いが挟まって邪魔になる。
 * 2回目で出す → 3〜6回目は出さない → 7回目でまた出す、という間隔。
 */

/** 評価がこれ以下なら、何が不満だったかを書いてもらう。 */
export const COMMENT_THRESHOLD = 3;

export function useSurveyPrompt(phone: string | null) {
  const t = useT();

  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  // 予約を確定して戻ってきたか。合図は、出すかどうか決めたあとに消す（1回きり）。
  // 先に消すと、開発中に effect が2回動いたとき、2回目で合図が無くなって出なくなる。
  const cameFromOrder = useJustOrdered();

  useEffect(() => {
    if (!cameFromOrder || !phone) return;

    let alive = true;

    (async () => {
      try {
        const res = await fetch(`/api/survey?phone=${encodeURIComponent(phone)}`);
        const json = await res.json().catch(() => ({}));
        if (!alive) return;
        clearJustOrdered();

        const count = Number(json?.orderCount ?? 0);

        // 前に出したときから4回ぶん空くまでは出さない。
        // 回数はサーバーが数えた注文の件数で見る（端末を変えてもずれない）。
        if (json?.shouldAsk && canAskAgain(count)) {
          setOpen(true);

          // **出した時点で**覚える。閉じたときではない。
          // 答えずに画面を離れられた場合も「一度は見せた」に数えないと、
          // 次の注文でまた出てしまう。
          // 答えてくれた人にはサーバー側がもう出さないので、ここは害にならない。
          markSurveySkipped(count);
        }
      } catch (e) {
        // 出せなければ出さないだけ。お願いごとなので、迷ったら邪魔をしない。
        console.error('アンケートの判定エラー:', e);
        if (alive) clearJustOrdered();
      }
    })();

    return () => {
      alive = false;
    };
  }, [cameFromOrder, phone]);

  const close = useCallback(() => {
    setOpen(false);
    setError(null);
  }, []);

  const submit = useCallback(async () => {
    if (rating === null || !phone) return;

    setSending(true);
    setError(null);

    try {
      const res = await fetch('/api/survey', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          rating,
          // 評価が高い人の記入欄は出していないので、送るのは低かった人のぶんだけ。
          comment: rating <= COMMENT_THRESHOLD ? comment : '',
        }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || t('送信に失敗しました。'));
      }

      setDone(true);
    } catch (e) {
      console.error('アンケートの送信エラー:', e);
      setError(t(e instanceof Error ? e.message : '送信に失敗しました。'));
    } finally {
      setSending(false);
    }
  }, [rating, comment, phone, t]);

  return {
    open,
    rating,
    setRating,
    comment,
    setComment,
    sending,
    error,
    done,
    close,
    submit,
    needsComment: rating !== null && rating <= COMMENT_THRESHOLD,
  };
}

export type SurveyPromptState = ReturnType<typeof useSurveyPrompt>;
