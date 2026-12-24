export const PAGE_CSS = `
.mb{max-width:480px;margin:0 auto;min-height:100vh;background:var(--bg);
  padding-bottom:calc(28px + env(safe-area-inset-bottom))}

/* 号館の選択 */
.mb-pick{min-height:100vh;display:flex;flex-direction:column;justify-content:center;padding:32px 24px}
.mb-pick .nt-h{text-align:center}
.mb-hall{display:flex;align-items:center;justify-content:space-between;gap:16px;width:100%;
  background:#fff;border:1px solid var(--line);border-radius:2px;padding:22px 24px;
  margin-bottom:14px;cursor:pointer;transition:.45s var(--ease);font-family:var(--gothic);
  text-align:left}
.mb-hall:hover{border-color:var(--leaf)}
.mb-hall:active{transform:scale(.99)}
.mb-hall .lb{font-size:9.5px;letter-spacing:.36em;color:var(--leaf)}
.mb-hall .nm{font-family:var(--gothic);font-variant-numeric:lining-nums tabular-nums;font-size:25px;font-weight:500;line-height:1;margin-top:5px}
.mb-hall .go{font-size:11px;color:var(--dim)}
/* 号館仕分けのとき、ボタンの右に分ける個数を出す。
   中身を開く前に数が見えるほうが、数え間違いに気づきやすい */
.mb-hall .ct{font-family:var(--gothic);
  font-variant-numeric:lining-nums tabular-nums;font-size:30px;font-weight:700;
  line-height:1;color:var(--leaf);white-space:nowrap}
.mb-hall .ct small{font-size:12px;font-weight:400;color:var(--dim);margin-left:3px}

/* ヘッダー */
.mb-head{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:10px;
  padding:16px 18px;background:rgba(251,250,246,.94);backdrop-filter:blur(12px);
  border-bottom:1px solid var(--line)}
.mb-head .t{flex:1;text-align:right;font-family:var(--gothic);font-size:26px;font-weight:700;line-height:1.15;
  font-variant-numeric:lining-nums tabular-nums}
.mb-head .t .sub{display:block;font-size:12px;font-weight:400;color:var(--dim);margin-top:3px}
.mb-back{border:0;background:none;cursor:pointer;font-family:var(--gothic);flex:none;
  font-size:21px;font-weight:700;color:var(--ink);padding:10px 6px;margin-left:-6px}
/* 号館をえらぶ画面の戻る。中身は縦の中央に寄せてあるので、戻るだけ左上に固定する */
.mb-pick{position:relative}
.mb-back-top{position:absolute;top:10px;left:24px}
.mb-back:active{opacity:.6}

.mb-datebar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:10px}
.mb-datebar .lk{background:none;border:0;cursor:pointer;font-family:var(--gothic);
  font-size:13px;color:var(--dim);text-decoration:underline;letter-spacing:.04em;padding:4px 0}
.mb-datebar .lk:active{color:var(--ink)}
.mb-allday{margin-top:12px;border-radius:3px;padding:12px 14px;font-size:13px;line-height:1.7;
  background:rgba(180,103,90,.12);color:#8e4638;border:1.5px solid rgba(180,103,90,.5)}
.mb-allday b{display:block;font-size:14.5px;margin-bottom:2px}

/* 本日の受取と、催促の2つのボタン */
.mb-top{padding:18px 18px 16px;border-bottom:1px solid var(--line)}
.mb-day{font-family:var(--gothic);font-size:24px;font-weight:700;line-height:1.35;
  font-variant-numeric:lining-nums tabular-nums}
.mb-remain{font-size:13px;color:var(--dim);margin-top:6px}
.mb-remain b{font-family:var(--gothic);font-size:17px;font-weight:700;color:var(--ink);
  font-variant-numeric:lining-nums tabular-nums}
.mb-remain .sep{margin:0 8px;color:var(--line)}
/* 画面が消えないか（useKeepAwake）。作業の邪魔にならないよう小さく */
.mb-awake{font-size:12px;color:var(--dim);margin-top:10px;padding-left:16px;position:relative}
.mb-awake::before{content:"";position:absolute;left:0;top:6px;width:8px;height:8px;border-radius:50%;
  background:var(--line);border:1px solid var(--dim)}
.mb-awake.on::before{background:var(--leaf);border-color:var(--leaf)}

.mb-acts{display:flex;gap:10px;margin-top:12px}
.mb-act{flex:1;border:1px solid var(--ink);border-radius:100px;background:transparent;
  color:var(--ink);font-family:var(--gothic);font-size:13px;font-weight:500;letter-spacing:.06em;
  padding:13px 8px;cursor:pointer;transition:.3s var(--ease)}
.mb-act.fill{background:var(--ink);color:var(--bg)}
.mb-act:disabled{opacity:.35;cursor:default}
.mb-act:not(:disabled):active{transform:scale(.97)}

/* お弁当でしぼる。横に流す（弁当の種類は日によって増える） */
.mb-chips{margin-bottom:18px}
.mb-chips .lb{display:block;font-size:15px;font-weight:500;letter-spacing:.04em;color:var(--ink);
  margin-bottom:9px}
.mb-chips .row{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;
  scrollbar-width:none;-webkit-overflow-scrolling:touch}
.mb-chips .row::-webkit-scrollbar{display:none}
/* 横に流れていることを見せるバー（位置は BentoFilterChips.tsx が計算する） */
.mb-chips .track{position:relative;height:4px;border-radius:100px;background:var(--bg2);margin-top:8px}
.mb-chips .thumb{position:absolute;top:0;height:100%;border-radius:100px;background:var(--dim);
  transition:left .15s linear}
.mb-chips button{flex:0 0 auto;border:1px solid var(--line);border-radius:100px;background:#fff;
  font-family:var(--gothic);font-size:13px;color:var(--dim);padding:10px 16px;cursor:pointer;
  white-space:nowrap;transition:.3s var(--ease)}
.mb-chips button b{font-weight:700;color:var(--ink);margin-left:2px;
  font-variant-numeric:lining-nums tabular-nums}
.mb-chips button.on{background:var(--ink);border-color:var(--ink);color:var(--bg)}
.mb-chips button.on b{color:var(--bg)}

.mb-body{padding:18px}

/* 予約番号での照会 */
.mb-manual{background:var(--bg2);border-radius:2px;padding:16px;margin-bottom:18px}
.mb-manual p{font-size:15px;font-weight:500;color:var(--ink);margin-bottom:9px;letter-spacing:.04em}
.mb-manual .row{display:flex;gap:8px}
.mb-manual .nt-input{flex:1}
.mb-code-input{font-family:var(--gothic);font-size:26px;font-weight:700;letter-spacing:.3em;
  font-variant-numeric:lining-nums tabular-nums;text-align:center;padding:10px 12px}
.mb-code-input::placeholder{font-weight:400;font-size:13px;letter-spacing:.08em}

/* 予約番号。生徒に言ってもらう番号なので、いちばん大きく出す */
.mb-code{font-family:var(--gothic);font-size:22px;font-weight:700;letter-spacing:.14em;
  font-variant-numeric:lining-nums tabular-nums;color:var(--clay);line-height:1}

.mb-err{background:rgba(180,103,90,.1);color:var(--rose);border-radius:2px;
  padding:13px 16px;font-size:12.5px;margin-top:14px;line-height:1.8}

/* 一覧 */
.mb-card{background:#fff;border:1px solid var(--line);border-radius:2px;padding:16px;
  margin-bottom:10px;display:flex;align-items:center;gap:14px}
.mb-card.noshow{border-color:rgba(180,103,90,.55);background:rgba(180,103,90,.07)}
.mb-card .late{font-family:var(--gothic);font-size:12px;font-weight:700;color:var(--rose);
  margin-left:auto}

/* 受け取った人。渡す相手と見分けるため、地の色を変えて本文を薄くする。
   カードごと薄くすると「取消」が読めなくなるので、opacity は使わない */
.mb-card.done{background:var(--bg2);border-color:var(--line-soft)}
.mb-card.done .nm,.mb-card.done .it,.mb-card.done .cls,.mb-card.done .code .k{color:var(--dim)}
.mb-card.done .mb-code{opacity:.8}
.mb-card .body{flex:1;min-width:0}
/* 1行目：受取日と予約番号 */
.mb-card .top{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.mb-card .code{display:flex;align-items:baseline;gap:2px}
.mb-card .code .k{font-size:13px;font-weight:500}
.mb-card .at{font-size:11.5px;color:var(--leaf);font-weight:500;margin-left:auto}
/* 2行目：学年クラスと名前 */
.mb-card .who{display:flex;align-items:baseline;gap:12px;margin-top:5px}
.mb-card .cls{flex:0 0 auto;font-size:15px;font-weight:700}
.mb-card .nm{font-size:17px;font-weight:500;line-height:1.4;min-width:0}
/* 3行目：お弁当 */
.mb-card .it{font-size:15px;margin-top:3px}
.mb-card .it b{font-weight:700}
.mb-take{flex:0 0 auto;border:0;border-radius:100px;background:var(--ink);color:var(--bg);
  font-family:var(--gothic);font-size:13.5px;letter-spacing:.1em;padding:16px 20px;cursor:pointer;
  transition:.4s var(--ease)}
.mb-take:active{transform:scale(.95)}
.mb-undo{flex:0 0 auto;border:1.4px solid var(--dim);border-radius:100px;background:#fff;
  color:var(--ink);font-family:var(--gothic);font-size:14px;font-weight:500;letter-spacing:.06em;
  padding:14px 18px;cursor:pointer}
.mb-undo:active{transform:scale(.95);background:var(--bg2)}
.mb-none{text-align:center;color:var(--dim);font-size:12.5px;padding:44px 0}

/* ポップアップ */
.mb-modal{position:fixed;inset:0;z-index:60;background:rgba(47,51,44,.5);
  display:flex;align-items:center;justify-content:center;padding:20px}
.mb-sheet{width:100%;max-width:380px;max-height:86vh;display:flex;flex-direction:column;
  background:var(--bg);border-radius:3px;box-shadow:0 30px 70px rgba(47,51,44,.3)}
.mb-sheet .hd{padding:22px 22px 16px;border-bottom:1px solid var(--line);text-align:center}
.mb-sheet .hd .nm{font-family:var(--gothic);font-variant-numeric:lining-nums tabular-nums;font-size:24px;font-weight:500;line-height:1.2}
.mb-sheet .hd .sub{font-size:11.5px;color:var(--dim);margin-top:5px}
.mb-sheet .bd{padding:18px 22px;overflow-y:auto;flex:1}
.mb-sheet .ft{padding:16px 22px calc(16px + env(safe-area-inset-bottom));
  border-top:1px solid var(--line);display:grid;gap:9px}
.mb-line{display:flex;align-items:center;justify-content:space-between;gap:12px;
  padding:12px 0;border-bottom:1px solid var(--line-soft)}
.mb-line:last-child{border-bottom:0}
.mb-line .k{font-size:11px;letter-spacing:.16em;color:var(--dim)}
.mb-line .v{font-size:14px;font-weight:500;text-align:right}
.mb-line .v.q{font-family:var(--gothic);font-size:24px;font-weight:700;
  font-variant-numeric:lining-nums tabular-nums}
.mb-line .v.q small{font-size:12px;font-weight:400;color:var(--dim);margin-left:3px}
.mb-warn{color:var(--rose)}

.mb-alert{border-radius:3px;padding:14px 16px;margin-bottom:14px;
  font-size:13.5px;line-height:1.8;font-weight:500}
.mb-alert.danger{background:rgba(180,103,90,.12);color:#8e4638;
  border:1.5px solid rgba(180,103,90,.5)}
.mb-alert.done{background:var(--leaf-l);color:#3f5733;border:1.5px solid rgba(111,143,95,.5)}
.mb-alert b{display:block;font-size:16px;margin-bottom:3px}

.mb-btn-danger{background:transparent;color:#8e4638;border:1.5px solid rgba(180,103,90,.6)}
.mb-btn-danger:hover{background:rgba(180,103,90,.1);color:#8e4638}

.mb-person{background:#fff;border:1px solid var(--line);border-radius:2px;
  padding:14px;margin-bottom:10px}
.mb-person .nm{font-size:15px;font-weight:500}
.mb-person .cls{font-size:11px;color:var(--dim);margin-left:8px}
.mb-person .items{font-size:11.5px;color:var(--dim);margin-top:6px;line-height:1.9}
.mb-tel{display:block;text-align:center;margin-top:11px;padding:12px;border-radius:100px;
  background:var(--leaf);color:#fff;font-size:13px;letter-spacing:.08em;text-decoration:none}
.mb-tel.off{background:var(--bg2);color:var(--dim)}

.mb-sort{min-height:100vh}

/* 本日の納品総数。分ける前と分けたあとで数を突き合わせるための数字 */
.mb-sorttop{display:flex;align-items:baseline;justify-content:space-between;gap:12px;
  padding:14px 16px;margin-bottom:14px;background:var(--leaf-l);border-radius:2px}
.mb-sorttop .k{font-size:11px;letter-spacing:.16em;color:var(--leaf)}
.mb-sorttop .v{font-family:var(--gothic);
  font-variant-numeric:lining-nums tabular-nums;font-size:28px;font-weight:700;
  line-height:1;color:var(--leaf)}
.mb-sorttop .v small{font-size:12px;font-weight:400;margin-left:3px}

/* 号館ごとの1枚。2号館ぶんを数え終えてから次へ、と片付けていく */
.mb-sortcard{background:#fff;border:1px solid var(--line);border-radius:2px;
  margin-bottom:12px;overflow:hidden}
.mb-sortcard .hd{display:flex;align-items:baseline;justify-content:space-between;gap:12px;
  padding:13px 16px;border-bottom:1px solid var(--line);background:var(--bg2)}
.mb-sortcard .hd h3{font-family:var(--gothic);
  font-variant-numeric:lining-nums tabular-nums;font-size:20px;font-weight:500;line-height:1}
.mb-sortcard .hd .c{font-family:var(--gothic);
  font-variant-numeric:lining-nums tabular-nums;font-size:20px;font-weight:500;line-height:1}
.mb-sortcard .hd .c small{font-size:11px;font-weight:400;color:var(--dim);margin-left:3px}
.mb-sortcard .bd{padding:2px 16px 8px}
.mb-sortcard .bd .nm{font-size:13.5px;line-height:1.6}
.mb-sortcard .bd .qty{font-size:26px;white-space:nowrap}
.mb-sortcard .bd .qty small{font-size:11px;font-weight:400;color:var(--dim);margin-left:3px}

/* いちばん下の合計。分け終わったあとの答え合わせに使う */
.mb-sortcard.total{border-color:var(--ink)}
.mb-sortcard.total .hd{background:var(--ink)}
.mb-sortcard.total .hd h3,.mb-sortcard.total .hd .c{color:#fff}
.mb-sortcard.total .hd .c small{color:rgba(255,255,255,.7)}

/* 号館をえらぶ画面から、作業のえらびなおしへ戻る */
.mb-sheetlink{display:block;width:100%;background:none;border:0;cursor:pointer;text-align:center;text-decoration:none;
  font-family:var(--gothic);font-size:21px;font-weight:700;color:var(--ink);letter-spacing:.08em;
  padding:22px 0;margin-top:6px}
.mb-sheetlink:active{color:var(--ink)}
`;
