// 受取口のはじめかた（/setup/pickup）だけのCSS。
//
// 手順の並びは HOWTO_CSS（app/_lib/howtoCss.ts）を使う。
// ここに置くのは、この画面にしか無いもの（宛名・ボタン・アドレスの控え）だけ。
export const PAGE_CSS = `
/* 誰に向けた紙かを最初に言う。先生は自分宛かどうかで読むかを決める */
.su-eyebrow{font-family:var(--gothic);font-size:13px;font-weight:700;letter-spacing:.18em;
color:var(--accent)}

/* 「最初の1回だけ」は見出しに添える言葉。同じ大きさで続けると2行に割れる */
.su-sub{display:block;margin-top:4px;font-family:var(--gothic);font-size:14px;
font-weight:700;color:var(--chalk-dim);letter-spacing:.06em}

/* 木の札のボタン。ここが「押すところ」だと分かる見た目にする */
.su-cta{display:block;width:100%;margin-top:30px;
border-radius:8px;padding:16px;text-align:center;text-decoration:none;
font-family:var(--gothic);font-size:17px;font-weight:900;letter-spacing:.1em;
color:#3b2311;
background:
  linear-gradient(180deg,rgba(255,244,222,.26) 0%,rgba(255,244,222,.06) 42%,rgba(40,20,6,.2) 100%),
  linear-gradient(0deg,rgba(58,32,12,.12),rgba(58,32,12,.12)),
  url('/images/wood-plank-h.jpg') center / auto 180% repeat-x;
text-shadow:0 -1px 0 rgba(30,14,2,.55),0 1px 0 rgba(255,236,205,.6);
box-shadow:0 6px 16px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,240,214,.35)}
.su-cta:active{transform:translateY(1px)}

/* ボタンが使えないとき（紙で見ているとき）のために、文字でも出す。
   折り返しても読めるよう、途中で切らない */
.su-url{margin-top:12px;font-family:var(--gothic);font-size:12.5px;line-height:1.7;
color:var(--chalk-faint);word-break:break-all;text-align:center}
`;
