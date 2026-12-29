export const PAGE_CSS = `
.db-app{padding-bottom:calc(202px + env(safe-area-inset-bottom))}
/* 上は木枠のすぐ内側。以前はヘッダーと名前の行が空けてくれていた。 */
.db-sec{position:relative;z-index:10;padding:26px 20px 0}
/* 線の下は少し空けて Notice へつなぐ。線の上（飾りの居場所）は共通CSSに任せる。 */
.db-sec .board-div{margin-bottom:22px}

/* 重要なお知らせの帯。黒板に貼った紙のメモ。
   通常・参考は、下の「流れるお知らせ」に1本でまとめる。 */
.db-notice{position:relative;border:1.6px solid var(--chalk-faint);border-radius:6px;
  padding:14px 60px 16px 16px;background:rgba(13,12,12,.72);margin-bottom:14px}
.db-notice .hd{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.db-notice .lb{font-family:var(--hand);font-size:20px;font-weight:700;color:var(--accent);line-height:1}
.db-notice .dt{font-family:var(--gothic);font-size:13.5px;font-weight:700;color:var(--chalk-dim);
  font-variant-numeric:lining-nums tabular-nums;letter-spacing:.04em}
.db-notice p{font-family:var(--gothic);font-size:17.5px;font-weight:700;color:var(--chalk);
  margin-top:8px;white-space:pre-wrap;line-height:1.8}
.db-notice .x{position:absolute;top:8px;right:8px;width:44px;height:44px;border-radius:50%;
  border:1px solid rgba(242,239,230,.28);background:#2c2d30;color:var(--chalk);
  font-size:17px;font-weight:700;cursor:pointer;display:grid;place-items:center}
.db-notice .x:active{transform:scale(.9)}
/* 参考は一段控えめに。縁を点線、見出しを淡く */
.db-notice.is-low{border-style:dashed}
.db-notice.is-low .lb{color:var(--chalk-dim)}

/* 予約1件 */
.db-item{display:flex;gap:12px;align-items:center;padding:16px 0;
  border-bottom:1px dashed var(--chalk-faint)}
.db-item:last-child{border-bottom:0}
.db-item .body{flex:1;min-width:0}
.db-item .d{font-family:var(--hand);font-size:31px;font-weight:700;
  color:var(--accent);line-height:1}
.db-item .meta{font-size:13px;font-weight:500;color:var(--chalk-dim);letter-spacing:.06em;margin-top:4px}
.db-item h3{font-family:var(--gothic);
  font-size:17px;font-weight:700;line-height:1.5;margin-top:8px}
/* 受取場所（〇号館）の札。
   数字と漢字が並ぶので手書き（Yomogi）だと読みにくい。ここはゴシックにする。 */
.db-item .st{display:inline-block;font-family:var(--gothic);
  margin-top:8px;font-size:13.5px;font-weight:700;letter-spacing:.1em;
  border:1px solid var(--chalk-faint);color:var(--chalk);padding:4px 11px;border-radius:100px}
/* 予約番号。受渡担当に口頭で伝えるための保険 */
.db-item .code{display:inline-block;margin-top:8px;margin-left:6px;font-size:13.5px;font-weight:700;
  color:var(--chalk-dim);font-family:var(--gothic);letter-spacing:.14em;
  font-variant-numeric:lining-nums tabular-nums}
.db-item.is-done .body{opacity:.4}
.db-ops{display:flex;flex-direction:column;gap:8px;flex:0 0 auto}
.db-editbtn{font-family:var(--gothic);font-weight:700;background:#303134;color:var(--chalk);
  border:1px solid rgba(242,239,230,.3);border-radius:6px;min-height:46px;padding:0 18px;
  font-size:15.5px;letter-spacing:.04em;cursor:pointer;white-space:nowrap}
.db-editbtn:active{transform:scale(.94)}
/* キャンセルは取り消せない操作なので、変更と同じ見た目にはしない。
   赤みの塗りと輪郭にして、押す前に別のボタンだと分かるようにする。 */
.db-cancelbtn{background:#3b2723;border-color:rgba(224,138,122,.5);color:#f2aa9a}
.db-cancelbtn:active{color:#f2aa9a}
.db-state{flex:0 0 auto;font-family:var(--gothic);font-size:14.5px;font-weight:700;
  color:var(--chalk-dim);border:1px solid var(--chalk-faint);border-radius:6px;
  padding:11px 14px;white-space:nowrap;letter-spacing:.04em}
/* 受付終了は押せない。［変更］［キャンセル］と同じ四角に入れるとボタンに見えるので、文字だけにする */
.db-state.is-closed{border-color:transparent;padding-left:4px;padding-right:4px;font-weight:500}
.db-state.is-done{color:var(--accent2);border-color:rgba(143,191,122,.55)}
.db-state.is-noshow{color:var(--warn);border-color:rgba(224,138,122,.6);
  background:rgba(224,138,122,.12)}
.db-item.is-noshow{border:1.4px solid rgba(224,138,122,.5);border-radius:6px;
  background:rgba(224,138,122,.08);padding-left:12px;padding-right:12px}
.db-item.is-noshow .d{color:var(--warn)}

/* 電話番号での照会欄。端末に保存が無いとき（別のブラウザ・アプリで開いた場合）だけ出す */
.db-lookup{border:1.6px solid var(--chalk-faint);border-radius:5px;padding:16px;
  background:rgba(255,255,255,.028);margin-bottom:14px}
.db-lookup p{font-size:14.5px;color:var(--chalk-dim);line-height:1.85}
.db-lookup .row{display:flex;gap:8px;margin-top:12px}
.db-lookup input{flex:1;min-width:0;background:rgba(255,255,255,.035);color:var(--chalk);
  font-family:var(--gothic);font-size:16px;border:0;border-bottom:1.6px solid var(--chalk-faint);
  border-radius:3px 3px 0 0;padding:12px;transition:.25s var(--ease)}
.db-lookup input::placeholder{color:rgba(242,239,230,.32)}
.db-lookup input:focus{outline:none;border-bottom-color:var(--accent);background:rgba(255,255,255,.06)}
.db-lookup button{flex:0 0 auto;font-family:var(--hand);font-weight:700;background:var(--chalk);color:#232427;
  border:0;border-radius:3px;padding:0 18px;font-size:13.5px;cursor:pointer}
.db-lookup button:active{transform:scale(.95)}
/* キャンセルの控え（直近1日）。予約の一覧より控えめに、でも読めるように */
.db-canceled{border:1.4px dashed var(--chalk-faint);border-radius:5px;padding:14px 16px;margin-top:18px}
.db-canceled .lb{font-family:var(--gothic);font-size:12px;font-weight:700;letter-spacing:.1em;
  color:var(--warn)}
.db-canceled .row{display:flex;align-items:baseline;gap:10px;margin-top:8px}
.db-canceled .row .d{font-family:var(--hand);font-size:18px;font-weight:700;color:var(--chalk-dim)}
.db-canceled .row .nm{font-family:var(--gothic);font-size:14.5px;color:var(--chalk-dim)}
.db-canceled .note{font-size:11.5px;color:var(--chalk-faint);margin-top:10px}


.db-retry{display:block;background:none;border:0;color:var(--chalk-dim);font-size:11.5px;
  text-decoration:underline;letter-spacing:.06em;padding:0;cursor:pointer;margin:4px 0 14px}

.db-empty{border:1.6px dashed var(--chalk-faint);border-radius:5px;padding:26px 16px;text-align:center}
.db-empty b{display:block;font-size:15px;font-weight:500}
.db-empty span{display:block;font-size:12.5px;color:var(--chalk-dim);margin-top:5px}
.db-loading{text-align:center;padding:26px 0;font-size:13px;color:var(--chalk-dim)}
.db-loaderr{position:relative;z-index:2;background:#1c1e1f;border:1.4px solid rgba(224,138,122,.5);border-radius:6px;padding:14px 16px;margin-bottom:14px;line-height:1.7}
.db-loaderr b{display:block;font-size:14px;font-weight:600;color:var(--warn)}
.db-loaderr span{display:block;font-size:12.5px;color:var(--chalk-dim);margin-top:4px}

/* ポップアップ */
.db-modal{position:fixed;inset:0;z-index:70;background:rgba(15,16,17,.88);
  display:flex;align-items:center;justify-content:center;padding:20px}
.db-card{width:100%;max-width:320px;border:1.6px solid var(--chalk-faint);border-radius:6px;
  background:linear-gradient(170deg,var(--board),var(--board2));padding:20px;text-align:center;
  box-shadow:0 24px 60px rgba(0,0,0,.7)}
.db-card h3{font-family:var(--hand);font-size:28px;font-weight:700;line-height:1}
.db-card .sub{font-size:14px;font-weight:700;color:var(--chalk-dim);letter-spacing:.16em;margin-top:4px}
.db-detail{border-top:1px dashed var(--chalk-faint);margin-top:14px;padding-top:12px;
  font-size:15px;font-weight:700;text-align:left;display:grid;gap:8px}
.db-detail div{display:flex;justify-content:space-between;gap:10px}
.db-detail dt{color:var(--chalk-dim);font-size:15px;font-weight:700}
.db-detail dd{font-weight:700;text-align:right}
.db-note{border:1px solid var(--chalk-faint);border-radius:4px;padding:12px;margin-top:14px;
  font-size:15.5px;font-weight:700;color:var(--chalk);text-align:left;line-height:1.8}
.db-note.is-thin{font-weight:500}
.db-modal-actions{display:grid;gap:8px;margin-top:16px}
.db-b{font-family:var(--gothic);font-weight:700;border:0;border-radius:6px;padding:15px;font-size:16.5px;
  cursor:pointer;letter-spacing:.08em}
.db-b-main{background:var(--chalk);color:#232427;transform:rotate(-.6deg)}
.db-b-main:active{transform:rotate(-.6deg) scale(.95)}
.db-b-warn{background:transparent;color:var(--warn);border:1.4px solid rgba(224,138,122,.45)}
.db-b-ghost{background:transparent;color:var(--chalk-dim);border:1.4px solid var(--chalk-faint)}
.db-b-warn:active,.db-b-ghost:active{transform:scale(.95)}
.db-b:disabled{opacity:.5;cursor:default;transform:none}

/* 操作の結果。下端の注文ボタンより上に、画面幅いっぱいで出す */
.db-flash{position:fixed;left:0;right:0;z-index:75;
  bottom:calc(126px + env(safe-area-inset-bottom));
  width:100%;max-width:var(--frame);margin:0 auto;padding:0 20px;
  display:flex;align-items:center;gap:10px;
  animation:db-flash-in .28s var(--ease)}
.db-flash span{flex:1;border:1.4px solid var(--chalk-faint);border-radius:5px;
  background:var(--board2);color:var(--chalk);padding:13px 15px;font-size:14px;
  box-shadow:0 12px 30px rgba(0,0,0,.6)}
.db-flash button{flex:0 0 auto;width:38px;height:38px;border-radius:50%;
  border:1.4px solid var(--chalk-faint);background:var(--board2);color:var(--chalk-dim);
  font-size:13px;cursor:pointer;display:grid;place-items:center}
.db-flash button:active{transform:scale(.9)}
@keyframes db-flash-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}

/* 重要なお知らせ。並んだときに軽重が伝わるよう、縁と見出しの色を変える。
   赤で塗りつぶすと黒板から浮くので、縁と文字だけ。 */
.db-notice.is-high{border-color:rgba(224,138,122,.65);
  background:rgba(224,138,122,.10)}
.db-notice.is-high .lb{color:var(--warn)}
.db-notice.is-high{background:#3a211c}
.db-notice.is-high .x{background:#8f3a2e;border-color:rgba(255,196,184,.45);color:#fff3ef}


.db-ticker{position:relative;border:1.4px solid var(--chalk-faint);border-radius:6px;
  background:rgba(13,12,12,.72);padding:13px 60px 13px 16px;margin-bottom:14px;
  overflow:hidden}

/* 1行目：見出し。流さない */
.db-ticker-lb{font-family:var(--hand);font-size:20px;font-weight:700;
  color:var(--accent);line-height:1}

/* 2行目：流れる文字が見える窓。ここからはみ出したぶんは隠す。
   左右の端をぼかして、文字が急に現れたり消えたりしないようにする。 */
.db-ticker-win{margin-top:9px;min-width:0;overflow:hidden;
  -webkit-mask-image:linear-gradient(90deg,transparent,#000 14px,#000 calc(100% - 14px),transparent);
  mask-image:linear-gradient(90deg,transparent,#000 14px,#000 calc(100% - 14px),transparent)}

/* 同じ文を2つ並べて -50% まで動かすと、切れ目なくつながる。
   1つだけだと、末尾が抜けたあと先頭が来るまで空白が出る。
   速さ（--dur）は文字数から出して、部品側で渡している。 */
.db-ticker-track{display:flex;width:max-content;
  animation:db-ticker var(--dur,24s) linear infinite}
.db-ticker-track .run{flex:0 0 auto;white-space:nowrap;
  font-family:var(--gothic);font-size:17px;font-weight:700;color:var(--chalk);letter-spacing:.02em}
@keyframes db-ticker{to{transform:translateX(-50%)}}

/* 押している間は止める。読みたい人が読めるように */
.db-ticker:active .db-ticker-track{animation-play-state:paused}
.db-ticker:hover .db-ticker-track{animation-play-state:paused}

/* 閉じるボタン。重要の帯と同じ大きさ・同じ見た目 */
.db-ticker .x{position:absolute;top:8px;right:8px;width:44px;height:44px;border-radius:50%;
  border:1px solid rgba(242,239,230,.28);background:#2c2d30;color:var(--chalk);
  font-size:17px;font-weight:700;cursor:pointer;display:grid;place-items:center}
.db-ticker .x:active{transform:scale(.9)}

/* 動きを減らす設定のときは流さない。
   止まらない文字は、読めないだけでなく苦痛になる人がいる。
   代わりに横スクロールできる普通の帯にする（内容は読める）。 */
@media (prefers-reduced-motion:reduce){
  .db-ticker-win{overflow-x:auto;-webkit-mask-image:none;mask-image:none}
  .db-ticker-track{animation:none;width:auto}
  .db-ticker-track .run:nth-child(2){display:none}
}


/* 満足度の1〜5。指で押すので、狭くても44pxは確保する */
.db-rate{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:14px}
.db-rate-b{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;
  min-height:56px;padding:8px 2px;cursor:pointer;
  border:1.4px solid var(--chalk-faint);border-radius:4px;background:transparent;
  color:var(--chalk-dim);transition:.2s var(--ease)}
.db-rate-b .n{font-family:var(--hand);font-size:22px;font-weight:700;line-height:1}
.db-rate-b .l{font-size:9.5px;letter-spacing:.02em;line-height:1;min-height:10px}
.db-rate-b:active{transform:scale(.94)}
.db-rate-b.on{background:var(--chalk);border-color:var(--chalk);color:#232427}

/* 不満だった人の記入欄 */
.db-rate-why{margin-top:14px;text-align:left}
.db-rate-why label{display:block;font-size:13px;color:var(--chalk-dim);margin-bottom:6px}
.db-rate-why textarea{width:100%;box-sizing:border-box;resize:vertical;
  border:1.4px solid var(--chalk-faint);border-radius:4px;background:rgba(13,12,12,.5);
  color:var(--chalk);padding:10px;font-family:var(--gothic);font-size:14px;line-height:1.8}
.db-rate-why textarea::placeholder{color:var(--chalk-faint)}
.db-rate-why textarea:focus{outline:none;border-color:var(--chalk-dim)}

.db-rate-err{margin-top:10px;font-size:13px;color:var(--warn);text-align:left}
`;
