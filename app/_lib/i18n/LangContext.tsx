'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Lang } from './types';


const STORAGE_KEY = 'bento_lang';

type Ctx = {
  lang: Lang;
  setLang: (lang: Lang) => void;
};

const LangContext = createContext<Ctx>({ lang: 'ja', setLang: () => {} });

/** 端末の言語。英語なら 'en'、それ以外は 'ja' */
function detectLang(): Lang {
  try {
    const list = navigator.languages ?? [navigator.language];
    for (const l of list) {
      if (!l) continue;
      if (l.toLowerCase().startsWith('ja')) return 'ja';
      if (l.toLowerCase().startsWith('en')) return 'en';
    }
  } catch {
    // 読めない環境では日本語のまま
  }

  return 'ja';
}

export function LangProvider({ children }: { children: React.ReactNode }) {
  // **最初は必ず 'ja' で描く。**
  // サーバーが描いたものと食い違うと、画面がちらついたり警告が出る。
  // 読み込んだあとに差し替える。
  const [lang, setLangState] = useState<Lang>('ja');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'ja' || saved === 'en') {
        setLangState(saved);
        return;
      }
    } catch {
      // localStorage が使えない環境（プライベートモードなど）
    }

    setLangState(detectLang());
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // 覚えられなくても、その場では切り替わる
    }
  }, []);

  return (
    <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>
  );
}

export function useLang(): Lang {
  return useContext(LangContext).lang;
}

export function useSetLang() {
  return useContext(LangContext).setLang;
}
