'use client';

import { createContext, useCallback, useContext } from 'react';
import { useIsClient, useStoredString, writeStored } from '../browserStore';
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
  // **サーバーで描くとき（と、その直後の合わせ込み）は必ず 'ja'。**
  // サーバーが描いたものと食い違うと、画面がちらついたり警告が出る。
  // ブラウザでは、保存した言語があればそれ、無ければ端末の言語にする。
  const saved = useStoredString('local', STORAGE_KEY);
  const isClient = useIsClient();
  const lang: Lang = !isClient ? 'ja' : saved === 'ja' || saved === 'en' ? saved : detectLang();

  // 覚えられない環境（プライベートモードなど）でも、開いているあいだは切り替わる（browserStore）
  const setLang = useCallback((next: Lang) => {
    writeStored('local', STORAGE_KEY, next);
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
