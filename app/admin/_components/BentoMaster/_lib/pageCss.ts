export const CSS = `
/* ページ切り替え（.nt-pages）は natural.ts にある。
   「注文管理」でも同じものを使うので、ここには書かない。 */

.bm-note{font-size:12.5px;color:var(--dim);line-height:1.95;max-width:52em}
.bm-note b{color:var(--ink);font-weight:500}
.bm-msg{background:var(--leaf-l);color:#405734;border-radius:2px;
padding:13px 16px;font-size:12.5px;margin:18px 0}

/* 同じ献立の中で弁当が重複しているときの注意。
   すでに入っている重複は選び直すまで残るので、気づけるように出す。 */
.bm-warn{background:rgba(192,57,43,.08);border-left:3px solid #c0392b;
border-radius:2px;padding:12px 15px;font-size:12.5px;color:var(--ink);
line-height:1.9;margin-bottom:16px}
.bm-warn b{color:#c0392b;font-weight:700}

/* ------------------------------------------------------------
   献立の表（2026-12-23）。行が A〜E、列が 1〜N 枠目
   ------------------------------------------------------------ */
.bm-table-wrap{overflow-x:auto;margin-top:8px}
.bm-table{border-collapse:separate;border-spacing:0;width:100%;min-width:760px;
background:#fff;border:1px solid var(--line);border-radius:6px;table-layout:fixed}
.bm-table th,.bm-table td{border-bottom:1px solid var(--line-soft);border-right:1px solid var(--line-soft);
vertical-align:top;text-align:left}
.bm-table tr>*:last-child{border-right:0}
.bm-table tbody tr:last-child>*{border-bottom:0}
.bm-table thead th{font-size:12px;font-weight:500;color:var(--dim);padding:9px 12px;background:var(--bg2)}
.bm-table thead th:first-child{border-top-left-radius:6px}
.bm-table thead th:last-child{border-top-right-radius:6px}
.bm-th-group{width:64px}
.bm-table tbody .bm-th-group{font-size:22px;font-weight:700;color:var(--ink);text-align:center;
vertical-align:middle;background:var(--bg2)}

.bm-cell{padding:10px}
.bm-cell-in{display:flex;align-items:center;gap:8px}
.bm-select{flex:1;min-width:0;width:100%;padding:8px 6px;border:1px solid var(--line);
border-radius:6px;background:#fff;color:var(--ink);font-size:13px;cursor:pointer;text-overflow:ellipsis}
.bm-select:focus{outline:none;border-color:var(--leaf)}

.bm-cell-ft{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;min-height:28px}
.bm-cell-note{font-size:12px;color:var(--dim)}
.bm-dirty{font-size:12px;color:#fff;background:var(--clay);padding:2px 8px;border-radius:4px}
.ad-layout .bm-cell-save{padding:5px 14px;font-size:12px}

/* 状態ごとの色。
   空き … 破線ではなく灰色の地。**生徒のお品書きには出ない**ので、
          「まだ何も無い」と分かるようにする（2026-09-10 の誤解の対策）
   変更 … 未保存のマスだけ薄く色を付け、どこを保存し忘れているか分かるように
   重複 … 赤 */
.bm-cell.empty{background:var(--bg2)}
.bm-cell.empty .bm-select{color:var(--dim)}
.bm-cell.off{background:var(--bg2)}
.bm-cell.dirty{background:rgba(196,140,90,.1)}
.bm-cell.dup .bm-select{border-color:#c0392b;color:#c0392b}
.bm-table-note{font-size:12.5px;color:var(--dim);margin-top:10px}

/* 価格。数字なので明朝にしない（オールドスタイル数字が落ち着かない） */
.bm-price{
font-family:var(--gothic);
font-variant-numeric:lining-nums tabular-nums;
font-size:16px;
color:var(--dim);
}

.bm-serve{
display:flex;
align-items:center;
gap:6px;
font-size:12.5px;
color:var(--dim);
}

.bm-serve input{
width:16px;
height:16px;
accent-color:#6f8f5f;
}

/* ============================================================
   登録済み弁当
   ============================================================ */

/* 以前は献立設定の下に続けて置いていたので、区切りの罫線と
   大きな上余白を付けていた。いまは独立したページなので不要。 */
.bm-master{
margin-top:0;
}

.bm-master-add{
background:#fff;
border:1px solid var(--line);
padding:18px;
margin-bottom:20px;
}

.bm-add-title{
font-size:13px;
font-weight:500;
margin-bottom:12px;
}

.bm-add-form{
display:flex;
gap:18px;
align-items:flex-start;
flex-wrap:wrap;
}

.bm-add-fields{
flex:1;
min-width:260px;
display:flex;
gap:14px;
align-items:flex-end;
flex-wrap:wrap;
}

.bm-add-field{
display:flex;
flex-direction:column;
gap:6px;
}

.bm-add-fields .bm-add-field:first-child{
flex:1;
min-width:220px;
}

.bm-add-lb,.bm-master-lb{
display:block;
font-size:12px;
color:var(--dim);
}

.bm-add-input{
width:100%;
padding:10px 12px;
border:1px solid var(--line);
border-radius:2px;
background:#fff;
color:var(--ink);
font-size:14px;
}

.bm-add-price{
display:flex;
align-items:center;
gap:6px;
font-size:13px;
}

.bm-add-price .bm-add-input{
width:110px;
}

/* 写真の枠。押すとファイル選択が開く（label で包んでいる）。
   label は既定が inline なので display:block を必ず書く（カードの写真と同じ） */
.bm-add-photo{
display:block;
position:relative;
width:120px;
height:120px;
background:var(--bg2);
border:1px dashed var(--line);
border-radius:2px;
overflow:hidden;
cursor:pointer;
}

.bm-add-photo:hover{
border-color:var(--leaf);
}

.bm-add-photo.busy{
opacity:.5;
cursor:progress;
}

.bm-add-photo input{
display:none;
}

.bm-add-photo img{
display:block;
width:100%;
height:100%;
object-fit:cover;
}

.bm-add-photo .ph{
position:absolute;
inset:0;
display:flex;
align-items:center;
justify-content:center;
font-size:12px;
color:var(--dim);
}

.bm-add-clear{
background:none;
border:0;
padding:0;
font-size:12px;
color:var(--dim);
text-decoration:underline;
cursor:pointer;
}

.bm-add-go{
white-space:nowrap;
}

/* 登録済みの弁当。1弁当＝1行の一覧。
   名前の欄を広く取り、めったに使わない［廃止＆削除］は目立たせない。 */
.bm-master-title{font-size:15px;font-weight:700;margin:28px 0 10px;display:flex;align-items:baseline;gap:8px}
.bm-master-title .cnt{font-size:12px;font-weight:400;color:var(--dim)}
.bm-master-list{background:#fff;border:1px solid var(--line);border-radius:6px}
.bm-master-hd,.bm-master-card{display:grid;grid-template-columns:72px minmax(0,1fr) 140px 220px;
align-items:center;gap:14px;padding:10px 14px}
.bm-master-hd{font-size:12px;font-weight:500;color:var(--dim);background:var(--bg2);
border-bottom:1px solid var(--line-soft);padding-top:8px;padding-bottom:8px;border-radius:6px 6px 0 0}
.bm-master-card{border-bottom:1px solid var(--line-soft)}
.bm-master-card:last-child{border-bottom:0}
.bm-master-card.asking{background:rgba(176,74,58,.04)}

/* 押すと写真を選べる（label で file input を包んでいる）。
   ただの画像だと思われると押してもらえないので、
   下端に「写真を追加 / 変える」の帯を重ねてある。

   **display:block を必ず書くこと。**
   label は既定が inline で、width / height / aspect-ratio が効かない。
   これを忘れると中の img が元画像の大きさのまま表示され、
   帯も幅を持てずに縦書きになる（実際そうなった）。 */
.bm-master-thumb{
display:block;
position:relative;
width:72px;
height:72px;
flex:none;
background:var(--bg2);
overflow:hidden;
cursor:pointer;
border:1px solid var(--line-soft);
border-radius:4px;
}

.bm-master-thumb:hover{
border-color:var(--leaf);
}

.bm-master-thumb img{
display:block;
width:100%;
height:100%;
object-fit:cover;
}

.bm-master-name-input{
width:100%;
padding:9px 10px;
border:1px solid var(--line);
border-radius:6px;
background:#fff;
color:var(--ink);
font-size:14px;
}

.bm-master-edit{
display:flex;
align-items:center;
gap:6px;
}

.bm-master-price-input{
width:100px;
padding:9px 10px;
border:1px solid var(--line);
border-radius:6px;
background:#fff;
color:var(--ink);
font-size:14px;
}

.bm-master-actions{
display:flex;
gap:8px;
align-items:center;
justify-content:flex-end;
}

.bm-master-save{
flex:0 0 auto;
}

.bm-master-save.is-dirty{
background:#b04a3a;
border-color:#b04a3a;
color:#fff;
}

.bm-master-save.is-dirty:hover:not(:disabled){
background:#9a3f31;
border-color:#9a3f31;
}

.bm-master-available{
display:flex;
align-items:center;
gap:6px;
font-size:12px;
color:var(--dim);
}

.bm-master-available input{
width:15px;
height:15px;
accent-color:#6f8f5f;
}

.bm-master-thumb input{
display:none;
}

.bm-master-thumb .cap{
position:absolute;
left:0;
right:0;
bottom:0;
background:rgba(47,51,44,.78);
color:#fff;
font-size:12px;
letter-spacing:.06em;
text-align:center;
padding:4px 0;
white-space:nowrap;
}

.bm-master-thumb.busy{
opacity:.5;
cursor:progress;
}

/* 削除。めったに使わず、押し間違いも困るので、いちばん弱く見せる。
   ふだんは灰色の小さな文字。マウスを乗せたときだけ赤くする。 */
.ad-layout .bm-master-del{
flex:0 0 auto;
border-color:transparent;
background:none;
color:var(--dim);
font-size:12px;
padding:6px 8px;
}

.ad-layout .bm-master-del:hover:not(:disabled){
border-color:transparent;
color:#b04a3a;
background:rgba(176,74,58,.07);
}

/* 廃止にする。削除ほど強い操作ではないので、赤にはしない。 */
.bm-master-retire{
flex:0 0 auto;
}

/* 「本当に消しますか？」の行。
   カードの中身が置き換わるので、消そうとしている弁当を取り違えにくい。
   ブラウザの confirm() は使わない（出ないまま false が返る環境がある）。 */
.bm-master-card.asking .bm-master-actions{grid-column:1/-1}
.bm-master-confirm{
display:flex;
align-items:center;
gap:8px;
flex-wrap:wrap;
width:100%;
}

.bm-master-ask{
flex:1;
min-width:0;
font-size:12.5px;
line-height:1.6;
color:#b04a3a;
}

.bm-master-del-go{
flex:0 0 auto;
border-color:#b04a3a;
background:#b04a3a;
color:#fff;
}

.bm-master-del-go:hover:not(:disabled){
background:#9a3f31;
border-color:#9a3f31;
}

/* ------------------------------------------------------------
   廃止した弁当
   ------------------------------------------------------------ */

.bm-retired{
margin-top:40px;
border-top:1px solid var(--line-soft);
padding-top:22px;
}

.bm-retired-hd{
display:flex;
align-items:center;
gap:10px;
background:none;
border:0;
padding:0;
cursor:pointer;
color:var(--ink);
font-family:var(--gothic);
font-size:13px;
letter-spacing:.1em;
}

.bm-retired-hd .cnt{
font-size:12px;
color:var(--dim);
letter-spacing:.06em;
}

.bm-retired-hd .mk{
font-size:12px;
color:var(--dim);
}

.bm-retired-note{
font-size:12.5px;
line-height:1.9;
color:var(--dim);
margin-top:10px;
}

.bm-retired-list{
display:flex;
flex-direction:column;
gap:8px;
margin-top:14px;
}

.bm-retired-row{
display:flex;
align-items:center;
gap:10px;
flex-wrap:wrap;
padding:11px 13px;
border:1px solid var(--line-soft);
border-radius:2px;
background:var(--bg2);
}

.bm-retired-row .nm{
flex:1;
min-width:0;
font-size:13px;
color:var(--dim);
}

.bm-retired-row .pr{
font-family:var(--gothic);
font-variant-numeric:lining-nums tabular-nums;
font-size:14px;
color:var(--dim);
}

/* ------------------------------------------------------------
   1献立あたりの枚数
   ------------------------------------------------------------ */

.bm-count{
display:flex;
align-items:center;
gap:10px;
flex-wrap:wrap;
margin:18px 0 26px;
padding:14px 16px;
border:1px solid var(--line-soft);
border-radius:2px;
background:var(--bg2);
}

.bm-count-lb{
font-size:12px;
letter-spacing:.08em;
color:var(--ink);
}

.bm-count select{
font-family:var(--gothic);
font-size:14px;
padding:8px 10px;
border:1px solid var(--line);
border-radius:2px;
background:var(--bg);
color:var(--ink);
}

.bm-count-note{
flex:1 0 100%;
font-size:12.5px;
line-height:1.9;
color:var(--dim);
}

.bm-count-warn{
flex:1 0 100%;
font-size:12.5px;
line-height:1.8;
color:#b04a3a;
}

`;
