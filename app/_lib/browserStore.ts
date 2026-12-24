'use client';

import { useMemo, useSyncExternalStore } from 'react';

/**
 * 端末に保存した値（localStorage / sessionStorage）を、画面から安全に読み書きする。
 *
 * 【なぜ useEffect + setState で読まないのか】
 * 画面を開いたあとに effect で読んで state に入れると、描画がもう1回余分に走る
 * （React の react-hooks/set-state-in-effect が指摘する形）。
 * useSyncExternalStore なら、サーバーで描くときは「まだ分からない（null）」、
 * ブラウザでは保存した値、と食い違いなく読める。
 *
 * 【書き込みは必ず writeStored を通す】
 * 通すと、同じ値を読んでいる画面に「変わった」と知らせられる。
 * localStorage に直接書くと、画面は古い値のままになる。
 */

type Kind = 'local' | 'session';

const listeners = new Set<() => void>();
// 保存できない環境（プライベートモードなど）では、開いているあいだだけメモリに覚えておく
const memory = new Map<string, string | null>();

function storageOf(kind: Kind): Storage | null {
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export function readStored(kind: Kind, key: string): string | null {
  const memKey = `${kind}:${key}`;
  if (memory.has(memKey)) return memory.get(memKey) ?? null;
  try {
    return storageOf(kind)?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function writeStored(kind: Kind, key: string, value: string | null): void {
  const memKey = `${kind}:${key}`;
  try {
    const storage = storageOf(kind);
    if (!storage) throw new Error('storage unavailable');
    if (value === null) storage.removeItem(key);
    else storage.setItem(key, value);
    memory.delete(memKey);
  } catch {
    memory.set(memKey, value);
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  // ほかのタブで書き換えられたときも知らせる
  window.addEventListener('storage', notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener('storage', notify);
  };
}

/** 保存した文字列。サーバーで描くとき・保存が無いときは null */
export function useStoredString(kind: Kind, key: string): string | null {
  return useSyncExternalStore(
    subscribe,
    () => readStored(kind, key),
    () => null
  );
}

/** 保存した JSON。読めないとき・サーバーで描くときは null */
export function useStoredJson<T>(kind: Kind, key: string): T | null {
  const raw = useStoredString(kind, key);
  return useMemo(() => {
    if (raw === null) return null;
    try {
      return JSON.parse(raw) as T;
    } catch (e) {
      console.error(`保存した値（${key}）を読めませんでした`, e);
      return null;
    }
  }, [raw, key]);
}

const noSubscribe = () => () => {};

/** ブラウザで描いているなら true、サーバーで描いているあいだ（と、その直後の合わせ込み）は false */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false
  );
}
