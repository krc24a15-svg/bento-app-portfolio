'use client';

import { useLang, useSetLang } from '@/app/_lib/i18n/LangContext';


export function LangToggle() {
  const lang = useLang();
  const setLang = useSetLang();

  const next = lang === 'ja' ? 'en' : 'ja';

  return (
    <button
      type="button"
      className="board-lang"
      onClick={() => setLang(next)}
      aria-label={lang === 'ja' ? 'Switch to English' : '日本語に切り替える'}
    >
      {lang === 'ja' ? 'English' : '日本語'}
    </button>
  );
}
