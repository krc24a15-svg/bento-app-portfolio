import { useState } from 'react';

/**
 * 受取口のスマホ画面でいまどちらの作業をしているか。
 *
 *   sort    … 号館仕分け。届いた弁当を号館ごとに分ける（昼前、1回だけ）
 *   receive … 受取作業。生徒に渡して受渡済みにする（昼休みのあいだずっと）
 *
 * 別の作業なので、入口で先に選んでもらう。
 * 受取作業のほうは、そのあと担当の号館を選ぶ。
 */
export type MobileMode = 'sort' | 'receive';

export function useMobileMode() {
  const [mode, setMode] = useState<MobileMode | null>(null);

  return { mode, setMode };
}
