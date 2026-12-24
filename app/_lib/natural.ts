// 管理画面（ナチュラル）の共通CSS。
//
// bento-design/template/p4.html を土台にしている。
// 生徒側の黒板とは逆に、明るい生成りの紙面。
// 数字と表を長時間見る画面なので、白地・細い罫線・余白で読みやすさを優先する。
//
// 使い方：
//   <div className={`nt ${cormorant.variable} ${zenKaku.variable}`}>
//     <style dangerouslySetInnerHTML={{ __html: NATURAL_CSS + PAGE_CSS }} />
//     ...
//   </div>

export const NATURAL_CSS = `
.nt{
  --bg:#fbfaf6; --bg2:#f2f0e8; --ink:#2f332c; --dim:#8b9084;
  --leaf:#6f8f5f; --leaf-l:#e3ebdc; --clay:#c98b62; --rose:#b4675a;
  --line:rgba(47,51,44,.14); --line-soft:rgba(47,51,44,.08);
  --ease:cubic-bezier(.19,1,.22,1);
  /* 欧文は明朝のイタリック、和文はゴシック。p4 と同じ組み合わせ。 */
  --serif:var(--font-serif),"Cormorant Garamond",serif;
  --gothic:var(--font-gothic),"Zen Kaku Gothic New","Hiragino Kaku Gothic ProN",sans-serif;
  min-height:100vh;background:var(--bg);color:var(--ink);
  font-family:var(--gothic);font-size:14px;line-height:1.9;font-weight:400;
}
.nt *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
.nt-se{font-family:var(--serif)}

/* 見出し。英字を明朝のイタリックで置き、その下に和文を添える */
.nt-h{margin-bottom:18px}
.nt-h .e{display:block;font-size:9.5px;letter-spacing:.42em;color:var(--leaf);font-weight:500}
.nt-h h2{font-family:var(--serif);font-size:30px;font-weight:300;line-height:1.2;margin-top:6px}
.nt-h p{font-size:12px;color:var(--dim);margin-top:6px}

/* タブの中のページ切り替え。
   上のタブ（注文管理・予約者一覧…）と同じ形にすると、どちらの階層が
   いま選ばれているのか分からなくなるので、こちらは丸みのある
   ボタン型にして一段下だと分かるようにしてある。

   「注文管理」と「献立・弁当」の両方で使う。
   片方だけ書き換えると見た目がずれるので、必ずここを直すこと。 */
.nt-pages{display:flex;gap:8px;margin:18px 0 26px}
.nt-page-btn{background:#fff;border:1px solid var(--line);border-radius:100px;
padding:9px 20px;cursor:pointer;font-family:var(--gothic);text-align:center;
transition:.3s var(--ease)}
.nt-page-btn .e{display:block;font-family:var(--serif);font-size:13px;font-style:italic;
color:var(--dim);line-height:1.2}
.nt-page-btn .j{display:block;font-size:12px;letter-spacing:.08em;color:var(--dim);margin-top:1px}
.nt-page-btn:hover{border-color:var(--leaf)}
.nt-page-btn.on{background:var(--ink);border-color:var(--ink)}
.nt-page-btn.on .e,.nt-page-btn.on .j{color:var(--bg)}

/* 面。影を落とさず、細い罫線で区切る */
.nt-card{background:#fff;border:1px solid var(--line);border-radius:2px;padding:20px}
.nt-card.sub{background:var(--bg2);border-color:var(--line-soft)}

/* 見出し行 */
.nt-lb{font-size:9.5px;letter-spacing:.36em;color:var(--leaf);font-weight:500}

.nt-num{font-family:var(--gothic);font-variant-numeric:lining-nums tabular-nums;font-weight:500;line-height:1;letter-spacing:0}

/* ボタン。角を丸めた線のボタンが基本 */
.nt-btn{font-family:var(--gothic);font-size:12px;letter-spacing:.2em;
  padding:12px 22px;border-radius:100px;border:1px solid var(--ink);
  background:transparent;color:var(--ink);cursor:pointer;transition:.45s var(--ease)}
.nt-btn:hover{background:var(--ink);color:var(--bg)}
.nt-btn:active{transform:scale(.97)}
.nt-btn-fill{background:var(--ink);color:var(--bg)}
.nt-btn-fill:hover{filter:brightness(1.25)}
.nt-btn-quiet{border-color:var(--line);color:var(--dim);letter-spacing:.14em;padding:10px 16px}
.nt-btn-quiet:hover{background:var(--bg2);color:var(--ink);border-color:var(--line)}
.nt-btn:disabled{opacity:.35;cursor:default}
.nt-btn:disabled:hover{background:transparent;color:var(--ink)}

/* 小さな札 */
.nt-tag{display:inline-block;font-size:9.5px;letter-spacing:.1em;color:var(--leaf);
  background:var(--leaf-l);padding:4px 11px;border-radius:100px}
.nt-tag.clay{color:#fff;background:var(--clay)}
.nt-tag.quiet{color:var(--dim);background:var(--bg2)}
/* 見落とすと困るもの。灰色にせず赤で出す */
.nt-tag.warn{color:#8e4638;background:rgba(180,103,90,.14)}

/* 読み取って打ち込む数字。
   明朝のオールドスタイル数字は 1 が I に見えるので、必ずこちらを使う。 */
.nt-code{font-family:var(--gothic);font-weight:700;letter-spacing:.18em;
  font-variant-numeric:lining-nums tabular-nums}

/* 入力欄 */
.nt-input,.nt-select,.nt-textarea{
  width:100%;font-family:var(--gothic);font-size:14px;color:var(--ink);
  background:#fff;border:1px solid var(--line);border-radius:2px;padding:11px 13px;
  transition:.3s var(--ease);appearance:none}
.nt-textarea{line-height:1.9;resize:vertical}
.nt-input:focus,.nt-select:focus,.nt-textarea:focus{outline:none;border-color:var(--leaf)}
.nt-input::placeholder,.nt-textarea::placeholder{color:#b7bbb2}
.nt-label{display:block;font-size:10px;letter-spacing:.22em;color:var(--dim);margin-bottom:7px}

/* 一覧の行 */
.nt-row{display:flex;align-items:center;justify-content:space-between;gap:16px;
  padding:15px 0;border-bottom:1px solid var(--line-soft)}
.nt-row:last-child{border-bottom:0}

/* 流れる帯（p4 の marquee） */
.nt-band{background:var(--leaf-l);padding:16px 20px;overflow:hidden;white-space:nowrap}
.nt-band div{display:inline-block;animation:nt-mq 30s linear infinite;
  font-family:var(--serif);font-size:14px;letter-spacing:.2em;color:rgba(111,143,95,.6)}
@keyframes nt-mq{to{transform:translateX(-50%)}}

@media (prefers-reduced-motion:reduce){
  .nt *{animation:none!important;transition-duration:.01ms!important}
}

/* 印刷。画面用の装飾は落として、紙に必要なものだけ残す */
@media print{
  .nt{background:#fff}
  .no-print{display:none!important}
  .nt-card{border:0;padding:0}
}
`;
