'use client';

import { useCallback } from 'react';
import { useLang } from './LangContext';
import { translate } from './index';

// 画面から訳を引くためのフック。
//
//   const t = useT();
//   <button>{t('カートに入れる')}</button>
//
// 言語の持ち方は LangContext にある。
// いま（i18n-extract の段階）は日本語で固定なので、t() は日本語をそのまま返す。
// 次のブランチ（i18n-en）で切り替えを足すと、同じコードのまま英語になる。

export function useT() {
  const lang = useLang();

  return useCallback(
    (text: string, vars?: Record<string, string | number>) =>
      translate(lang, text, vars),
    [lang]
  );
}
