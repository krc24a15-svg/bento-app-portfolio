export const SEASON_NAMES = ['spring', 'summer', 'autumn', 'winter'] as const;

export type SeasonName = (typeof SEASON_NAMES)[number];

/**
 * 月から季節を決める（3-5:春 / 6-8:夏 / 9-11:秋 / 12-2:冬）
 *
 * 見た目に関わるデータ（背景写真・漢字・ラベル・配色）は持たせない。
 * それらは globals.css の [data-theme='...'] 側に CSS 変数として定義してあるので、
 * ここで決めるのは「どのテーマ名を <html data-theme> に入れるか」だけ。
 */
export function getSeasonName(date: Date = new Date()): SeasonName {
  const month = date.getMonth() + 1;

  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

/**
 * 描画前に data-theme を実際の日付で上書きするインラインスクリプト。
 *
 * ページが静的に出力されると <html data-theme> はビルド時の季節で固定されてしまう。
 * これを最初のペイント前に実行して、常に「見た瞬間の季節」に合わせる。
 * 判定ロジックは getSeasonName と同じもの（プリペイント用に素の JS で書く必要がある）。
 */
export const SEASON_BOOTSTRAP_SCRIPT = `
(function(){
  try{
    var m = new Date().getMonth() + 1;
    document.documentElement.dataset.theme =
      m >= 3 && m <= 5  ? 'spring' :
      m >= 6 && m <= 8  ? 'summer' :
      m >= 9 && m <= 11 ? 'autumn' : 'winter';
  }catch(e){}
})();
`.trim();
