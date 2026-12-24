// 「たったいま予約を確定した」という合図。
//
// 改善アンケートは、予約を確定してダッシュボードに戻ってきたときだけ出す。
// ダッシュボードを開くたびに出すと、予約の確認をしに来ただけの人の
// 邪魔になるため。
//
// sessionStorage に置くのは、タブを閉じたら消えてほしいから。
// localStorage だと、次の日に開いたときにも残っていて出てしまう。
// 端末をまたいで共有する必要もない。

import { useStoredString, writeStored } from './browserStore';

const KEY = 'bento:justOrdered';

/** 予約が確定したときに呼ぶ（/confirm）。 */
export function markJustOrdered(): void {
  // プライベートモードなどで書けないときは、開いているあいだだけ覚える（browserStore）
  writeStored('session', KEY, '1');
}

/** 合図が立っているか（ダッシュボード）。読むだけで消さない */
export function useJustOrdered(): boolean {
  return useStoredString('session', KEY) === '1';
}

/** 合図を消す。アンケートを出すかどうか決めたあとに呼ぶ（1回きりにするため） */
export function clearJustOrdered(): void {
  writeStored('session', KEY, null);
}

/* ------------------------------------------------------------
   一度出したあと、次に聞くまでの間合い
   ------------------------------------------------------------ */

const SKIP_KEY = 'bento:surveySkippedAt';

/**
 * 一度出したら、次に聞くまでに**注文4回ぶん**空ける。
 *
 * 答えるまで毎回出すと、予約するたびに同じお願いが挟まって邪魔になる。
 * かといって一度断られたきり二度と聞かないと、
 * 「そのとき急いでいただけの人」の声が永久に取れない。
 *
 *   1回目 … 出さない（受け取りまで済んでいないので評価しようがない）
 *   2回目 … 出す（そこでまた0から数え直す）
 *   3〜6回目 … 出さない
 *   7回目 … 出す
 *   8〜11回目 … 出さない
 *   12回目 … 出す
 *
 * 数えるのは「出した回数」ではなく「注文の回数」。
 * 答えてくれた人にはサーバー側がもう出さないので、ここは効かない。
 *
 * 覚えておくのは端末の中だけ。回答そのものではないのでDBに持つほどではなく、
 * 消えても「もう一度聞かれる」だけで済む。
 */
export const SKIP_ORDERS = 4;

/** 出したとき、そのときの注文回数を覚える。 */
export function markSurveySkipped(orderCount: number): void {
  try {
    localStorage.setItem(SKIP_KEY, String(orderCount));
  } catch {
    // 書けなければ次も聞かれるだけ。何もしない。
  }
}

/** いまの注文回数で、もう一度聞いてよいか。 */
export function canAskAgain(orderCount: number): boolean {
  try {
    const raw = localStorage.getItem(SKIP_KEY);
    if (!raw) return true;

    const skippedAt = Number(raw);
    if (!Number.isFinite(skippedAt)) return true;

    // 空けるのが4回ぶんなので、出すのはその次（＝5回あと）。
    return orderCount >= skippedAt + SKIP_ORDERS + 1;
  } catch {
    return true;
  }
}
