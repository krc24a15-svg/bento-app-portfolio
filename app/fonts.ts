import { Caveat, Cinzel, Cormorant_Garamond, Yomogi, Zen_Kaku_Gothic_New } from 'next/font/google';

// 手書きの2書体を next/font で自己ホストする。
// ビルド時にフォントを取り込むので、Google への通信が発生せず、
// 表示のガタつき（レイアウトシフト）も起きない。

/** 欧文の手書き。Good Lunch / Today's small happiness. などの見出し */
export const caveat = Caveat({
  subsets: ['latin'],
  weight: ['500', '700'],
  display: 'swap',
  variable: '--font-hand',
});

/** 和文の手書き。受取日・締切・ボタンなどの日本語（始め1 と同じ書体） */
export const yomogi = Yomogi({
  // subsets は指定しない。
  // 和文フォントは Next の型に 'japanese' が無く、指定するとビルドが通らない。
  // 代わりに preload を切ると全範囲が取り込まれ、日本語がそのまま使える。
  // 実体は unicode-range で細かく分割されるので、
  // ブラウザは画面に出ている文字ぶんだけを取りに行く。
  weight: '400',
  display: 'swap',
  preload: false,
  variable: '--font-jp',
});

/**
 * 和文のゴシック。弁当名など「読ませる日本語」に使う。
 * 参考にした p1.html の本文書体と同じもので、
 * 端末まかせのゴシック（Windows は Yu Gothic）だと字面が変わってしまうため、
 * ここも自己ホストして見た目を固定する。
 */
/**
 * 欧文の明朝。管理画面（ナチュラル）の見出しと数字に使う。
 * 参考にした p4.html と同じ書体。Latin だけなので軽い。
 */
export const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400'],
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-serif',
});

export const zenKaku = Zen_Kaku_Gothic_New({
  weight: ['400', '500', '700'],
  display: 'swap',
  preload: false,
  variable: '--font-gothic',
});

export const cinzel = Cinzel({
  subsets: ['latin'],
  weight: ['700'],
  display: 'swap',
  variable: '--font-alg',
});
