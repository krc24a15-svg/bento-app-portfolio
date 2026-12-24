// 手順を並べる画面のCSS。黒板の上に、番号つきの手順を置く形。
//
// 使っているところ
//   /soon/add     … 生徒がホーム画面に追加するしかた
//   /setup/pickup … 受取口の先生の初期設定
//
// どちらも BOARD_CSS のあとに読み込む。色や書体は黒板のものをそのまま使う。
export const HOWTO_CSS = `
/* 黒板の上に、番号つきの手順を並べる。読む量を増やさないこと。 */
.sn-app-add{align-items:flex-start}
/* 上の余白は、左上のチョークの飾りを避けるため。
   見出しを飾りの下から始めないと、花と文字が重なって読めない */
.sn-body-add{padding:150px 24px 44px;text-align:left}
.sn-h{font-family:var(--hand);font-weight:700;font-size:clamp(26px,7.4vw,32px);
line-height:1.4;text-shadow:0 0 20px rgba(255,255,255,.12)}
.sn-lead-add{margin-top:14px;font-size:15px;line-height:1.9}

.sn-steps{list-style:none;margin-top:26px;display:grid;gap:22px}
.sn-steps li{display:flex;gap:14px;align-items:flex-start}
/* 番号はチョークで丸を描いた見え方にする。塗りつぶすと黒板から浮く */
.sn-steps .n{flex:0 0 auto;width:30px;height:30px;border-radius:50%;
border:1.5px solid var(--accent);color:var(--accent);
font-family:var(--hand);font-size:17px;font-weight:700;
display:flex;align-items:center;justify-content:center;margin-top:1px}
.sn-steps .t{min-width:0}
/* 「>」で直下の <b> だけに当てる。
   これが無いと、説明文の中の <b>iPhone</b> まで block になって
   「iPhone」と「：画面の下にある共有マーク」が別の行に割れる */
.sn-steps .t > b{display:block;font-family:var(--gothic);font-size:17px;font-weight:700;line-height:1.5}
.sn-steps .t p b{color:var(--chalk);font-weight:700}
.sn-steps .t p{font-family:var(--gothic);font-size:14.5px;line-height:1.9;
color:var(--chalk-dim);margin-top:5px}

.sn-note{margin-top:28px;padding:13px 15px;border-radius:0 6px 6px 0;
border-left:3px solid var(--accent);background:rgba(232,200,106,.08);
font-family:var(--gothic);font-size:14px;line-height:1.85;color:var(--chalk-dim)}
.sn-note b{color:var(--chalk);font-weight:700}

.sn-back{display:inline-block;margin-top:30px;padding:12px 20px 12px 16px;
border:1px solid var(--chalk-faint);border-radius:100px;
font-family:var(--gothic);font-size:15px;font-weight:700;
color:var(--chalk);text-decoration:none}
.sn-back:active{background:rgba(242,239,230,.08)}
`;
