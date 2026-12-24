// 開ける前の1枚（/soon）だけのCSS。
//
// 置くものは3つだけ。
//   ① いつから使えるか（ここがいちばん大きい）
//   ② いまは準備中であること
//   ③ ホーム画面への追加のしかた（マニュアルへ）
//
// 待たせる画面なので、読ませる量を増やさない。
// 黒板の下地・木枠・チョークの質感は BOARD_CSS のものをそのまま使う。
export const PAGE_CSS = `
.sn-app{display:flex;align-items:center;justify-content:center;min-height:100%}
.sn-body{position:relative;z-index:2;width:100%;padding:52px 26px 46px;text-align:center}

/* アプリの名前。ポスター・マニュアル・紹介ページと同じ書体でそろえる */
.sn-name{font-family:var(--font-alg),"Cinzel",serif;font-size:15px;font-weight:700;
letter-spacing:.34em;color:var(--chalk-dim);margin-left:.34em}

/* いつから使えるか。この画面の主役 */
.sn-when{font-family:var(--hand);font-weight:700;line-height:1.45;
font-size:clamp(28px,8.4vw,38px);margin-top:26px;text-shadow:0 0 22px rgba(255,255,255,.12)}
.sn-when .d{display:inline-block;font-size:1.32em;color:var(--accent);
text-shadow:0 0 26px rgba(232,200,106,.28)}

.sn-lead{font-family:var(--gothic);font-size:16px;line-height:2;color:var(--chalk-dim);margin-top:22px}
.sn-lead b{color:var(--chalk);font-weight:700}
/* 日付の途中で行が折れると「ら。」だけ次の行に残って読みにくい */
.sn-lead .nb{white-space:nowrap}

/* チョークで引いた細い線。板書の区切りと同じ見え方にする */
.sn-div{height:2px;margin:34px auto 0;max-width:230px;border-radius:2px;
background:linear-gradient(90deg,transparent,var(--chalk-faint) 18%,var(--chalk-faint) 82%,transparent)}

.sn-tip{font-family:var(--gothic);font-size:14.5px;line-height:1.95;color:var(--chalk-dim);margin-top:26px}
.sn-tip b{color:var(--chalk);font-weight:700}

/* 木の札のボタン（「注文を始める」と同じ見え方）。
   .board-ctawrap の中では無いので、ここで同じ見た目を作る */
.sn-cta{display:block;width:100%;max-width:330px;margin:20px auto 0;
border-radius:8px;padding:15px 16px;text-decoration:none;
font-family:var(--gothic);font-size:16.5px;font-weight:900;letter-spacing:.1em;
color:#3b2311;
background:
  linear-gradient(180deg,rgba(255,244,222,.26) 0%,rgba(255,244,222,.06) 42%,rgba(40,20,6,.2) 100%),
  linear-gradient(0deg,rgba(58,32,12,.12),rgba(58,32,12,.12)),
  url('/images/wood-plank-h.jpg') center / auto 180% repeat-x;
text-shadow:0 -1px 0 rgba(30,14,2,.55),0 1px 0 rgba(255,236,205,.6);
box-shadow:0 6px 16px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,240,214,.35);
transition:transform .18s var(--ease)}
.sn-cta:active{transform:translateY(1px)}

@media (max-height:640px){
  .sn-body{padding-block:34px}
  .sn-when{margin-top:18px}
  .sn-div{margin-top:24px}
}
`;
