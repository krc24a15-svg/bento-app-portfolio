export const PAGE_CSS = `
.ad-wrap{max-width:1180px;margin:0 auto;padding:34px 28px 80px}

/* 受取日の選択 */
.ad-days{display:flex;gap:10px;overflow-x:auto;padding:20px 0 4px}
.ad-day{flex:0 0 auto;min-width:132px;text-align:left;cursor:pointer;
background:#fff;border:1px solid var(--line);border-radius:2px;padding:12px 16px;
transition:.4s var(--ease);font-family:var(--gothic)}
.ad-day:hover{border-color:var(--leaf)}
.ad-day .d{font-family:var(--gothic);font-variant-numeric:lining-nums tabular-nums;font-size:19px;font-weight:500;line-height:1;color:var(--ink)}
.ad-day .c{font-size:12px;color:var(--dim);margin-top:5px}
/* 見出しと、その右に置く脇役のボタン（印刷など） */
.ad-head-row{display:flex;align-items:center;justify-content:space-between;gap:16px}
.ad-days-none{font-size:14px;color:var(--ink);background:#fff;border:1px solid var(--line);border-left:4px solid var(--leaf);border-radius:6px;padding:14px 16px;margin:0}
.ad-day.on{background:var(--ink);border-color:var(--ink)}
.ad-day.on .d,.ad-day.on .c{color:var(--bg)}

/* お知らせの状態 */
.ad-notice{display:flex;align-items:center;gap:14px;padding:14px 18px;margin-top:18px;
background:var(--leaf-l);border-radius:2px;font-size:13px}
.ad-notice.off{background:var(--bg2);color:var(--dim)}
.ad-notice .lk{margin-left:auto;font-size:12px;color:var(--leaf);
background:none;border:0;cursor:pointer;text-decoration:underline;letter-spacing:.1em}

/* 集計カード */
.ad-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px}
.ad-sum{display:flex;align-items:center;justify-content:space-between;gap:16px}
.ad-sum .nm{font-size:15px;font-weight:500;line-height:1.6}
.ad-sum .ct{font-family:var(--gothic);font-variant-numeric:lining-nums tabular-nums;font-size:34px;font-weight:500;line-height:1;white-space:nowrap}
.ad-sum .ct small{font-family:var(--gothic);font-size:12px;color:var(--dim);margin-left:5px}

.ad-empty{background:#fff;border:1px solid var(--line);border-radius:2px;
padding:60px 20px;text-align:center;color:var(--dim);font-size:13px}

/* 反映のタイミングの断り書き。
   「クリックで即反映」なのか「保存ボタンが要る」のかは画面ごとに違うので、
   どちらなのかを必ず書いておく。 */
.ad-instant{font-size:12.5px;color:var(--dim);margin-top:8px;line-height:1.8}
.ad-instant b{color:var(--ink)}
/* 未保存。押し忘れると配信されないので、色を変えて目を引かせる */
.ad-unsaved{color:#c0392b;font-weight:700}
.nt-btn-fill.is-unsaved{background:#c0392b;border-color:#c0392b}

/* 事務からの取り消し。2回押させるので、確認中は2つ並ぶ */
.ad-cancel-ask{display:inline-flex;gap:6px;white-space:nowrap}
.nt-btn-danger{background:#c0392b;border-color:#c0392b;color:#fff}

/* 印刷まわりの案内 */
.ad-bar{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-bottom:18px}
.ad-bar p{font-size:12px;color:var(--dim)}

.ad-fax{background:#fff;border:1px solid var(--line);border-radius:2px;
padding:48px;max-width:900px;margin:0 auto}
.ad-fax .to{line-height:1.8;margin-bottom:30px}
.ad-fax .to b{display:block;font-size:19px;font-weight:500}
.ad-fax .to span{font-size:12px;color:var(--dim)}
.ad-fax .ttl{font-size:20px;font-weight:500;text-align:center;line-height:1.6;
margin-bottom:18px}

/* 表そのもの。紙は全部のマスに罫線が引いてあるので、それに合わせる。
   弁当名が長いので、狭い画面では横スクロールさせる（紙では折り返らない）。 */
.ad-faxwrap{overflow-x:auto}
.ad-faxtbl{border-collapse:collapse;width:100%;min-width:520px}
.ad-faxtbl th,.ad-faxtbl td{border:1px solid var(--ink);padding:10px 12px;
vertical-align:middle}
.ad-faxtbl thead th{font-size:12px;font-weight:500;line-height:1.5;text-align:center}
.ad-faxtbl th.hd{width:88px;font-size:13px;font-weight:500;text-align:center;
white-space:nowrap}
.ad-faxtbl thead th.hd{border-top-color:transparent;border-left-color:transparent}
.ad-faxtbl tbody td{font-family:var(--gothic);
font-variant-numeric:lining-nums tabular-nums;
font-size:24px;font-weight:500;text-align:right}
.ad-faxtbl .sum{background:#f7f6f2}
.ad-faxtbl tbody td.sum{font-size:28px}

/* 発注元。紙では右下に寄せてある */
.ad-fax .from{margin-top:44px;text-align:right;line-height:1.9;
display:flex;flex-direction:column;align-items:flex-end}
.ad-fax .from b{font-size:17px;font-weight:500}
.ad-fax .from span{font-family:var(--gothic);
font-variant-numeric:lining-nums tabular-nums;font-size:14px}
.ad-tbl{width:100%;border-collapse:collapse;font-size:14px}
.ad-tbl th{text-align:left;font-size:12px;letter-spacing:.24em;color:var(--dim);
font-weight:500;padding:0 0 10px;border-bottom:1px solid var(--ink)}
.ad-tbl th.r,.ad-tbl td.r{text-align:right}
.ad-tbl td{padding:14px 0;border-bottom:1px solid var(--line-soft)}
.ad-tbl td.nm{font-weight:500}
.ad-tbl td.q{font-family:var(--gothic);font-variant-numeric:lining-nums tabular-nums;font-size:19px;font-weight:500;white-space:nowrap}
.ad-tbl tr.sum td{border-bottom:0;border-top:1.5px solid var(--ink);padding-top:16px}
.ad-tbl tr.sum td.q{font-size:30px}

/* 印刷専用の見出し（予約者一覧で使う）。画面には出さない */
.ad-printhd{display:none}

/* 予約者一覧 */
.ad-filter{display:flex;align-items:flex-end;gap:14px;flex-wrap:wrap;margin:24px 0 18px}
.ad-empty-gap{margin-top:24px}
.ad-qty{margin-left:8px;font-size:15px;font-weight:700;color:var(--ink);white-space:nowrap}
/* 状態の札と操作のボタンは折り返さない（「未受／取」「取り消／す」になっていた） */
.ad-list td.st,.ad-list td.no-print,.ad-list .nt-tag,.ad-list .nt-btn{white-space:nowrap}
.ad-filter .f{min-width:260px}
/* 予約者一覧の「お弁当でしぼる」ボタン列（お知らせの絞り込みと同じ見た目で、少し大きく） */
.ad-bento-chips{display:flex;gap:8px;flex-wrap:wrap}
.ad-bento-chips .ad-notice-fil{font-size:13px;padding:8px 14px}
.ad-filter .cnt{font-size:12px;color:var(--dim);margin-left:auto;white-space:nowrap}
.ad-filter .cnt b{font-family:var(--gothic);font-variant-numeric:lining-nums tabular-nums;font-size:20px;font-weight:500;color:var(--ink);
margin:0 4px}

.ad-list{background:#fff;border:1px solid var(--line);border-radius:2px;overflow:hidden}
.ad-list table{width:100%;border-collapse:collapse;font-size:13px}
.ad-list th{text-align:left;font-size:12px;letter-spacing:.2em;color:var(--dim);font-weight:500;
padding:14px 16px;border-bottom:1px solid var(--line);white-space:nowrap;
background:var(--bg2)}
.ad-list td{padding:14px 16px;border-bottom:1px solid var(--line-soft);vertical-align:middle}
.ad-list tr:last-child td{border-bottom:0}
.ad-list tr.is-done td{background:#f3f2ec}
/* お弁当名・数量のように td に文字を直接入れている欄は、下の opacity が当たらないので色で薄くする */
.ad-list tr.is-done td:not(.st),.ad-list tr.is-done .q{color:#b3b1a8}
.ad-list tr.is-done td>*{opacity:.45}
.ad-list tr.is-done td.st>*{opacity:1}
.ad-list tr:hover td{background:#fcfcf9}
.ad-list .nm{font-weight:500;font-size:14px}
.ad-list .sub{font-size:12px;color:var(--dim);margin-top:2px}
.ad-list .tel{font-family:var(--gothic);font-variant-numeric:lining-nums tabular-nums;font-size:15px;color:var(--ink);
text-decoration:none;white-space:nowrap;border-bottom:1px solid var(--line)}
.ad-list .tel:hover{border-bottom-color:var(--leaf);color:var(--leaf)}
.ad-list .q{font-family:var(--gothic);font-variant-numeric:lining-nums tabular-nums;font-size:17px;font-weight:500;white-space:nowrap}
.ad-list .none{color:var(--dim);font-size:12px}
.ad-list .code{font-family:var(--gothic);font-size:19px;font-weight:700;letter-spacing:.2em;
font-variant-numeric:lining-nums tabular-nums;color:var(--clay);white-space:nowrap}

/* お知らせ・カレンダー設定 */
.ad-form{max-width:640px}
.ad-form.ad-notice-page{max-width:1180px}
.ad-notice-cols{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:28px;align-items:start}
.ad-notice-col-h{font-size:13px;font-weight:500;letter-spacing:.12em;color:var(--dim);margin:0 0 12px}
.ad-notice-right{position:sticky;top:16px}
.ad-notice-right .ad-notice-newbody{padding:18px}
.ad-notice-right .ad-three{grid-template-columns:minmax(0,1fr)}
@media (max-width:980px){
  .ad-notice-cols{grid-template-columns:minmax(0,1fr)}
  .ad-notice-right{position:static;order:-1}
}
.ad-toggle{display:flex;align-items:center;justify-content:space-between;gap:20px;
padding:16px 18px;background:var(--bg2);border-radius:2px;margin-bottom:20px}
.ad-toggle .t{font-size:13px;font-weight:500}
.ad-toggle .s{font-size:12px;color:var(--dim);margin-top:2px}
.ad-toggle input{width:22px;height:22px;accent-color:#6f8f5f;cursor:pointer}
.ad-field{margin-bottom:18px}
.ad-two{display:grid;grid-template-columns:1fr 1fr;gap:16px}

/* カレンダーUI */
/* いちばん左は「この週」の列。日〜土の7列の前に1列足してある。
   セルは行ごとに [週ボタン, 日, 月, …, 土] の順で並べること。 */
.ad-cal-grid{display:grid;grid-template-columns:74px repeat(7,1fr);gap:6px;
text-align:center;margin-top:12px}

/* 週ごとの休業ボタン。日付のボタンより弱く見せる（主役は日付なので） */
.ad-cal-week{display:flex;flex-direction:column;align-items:center;justify-content:center;
gap:2px;padding:6px 2px;border-radius:6px;border:1px solid var(--line);
background:#fff;cursor:pointer;font-family:var(--gothic);
color:var(--dim);transition:.2s var(--ease);line-height:1.3}
.ad-cal-week:hover:not(:disabled){border-color:var(--ink);color:var(--ink)}
.ad-cal-week:disabled{opacity:.35;cursor:default}
.ad-cal-week{font-size:12px}
/* その週の平日がすべて休みになっている状態。押すと販売日に戻す */
.ad-cal-week.on{background:#fff5f5;border-style:solid;border-color:#feb2b2;color:#c53030}
.ad-cal-head{font-size:12px;font-weight:600;padding:8px 0;color:var(--dim)}
.ad-cal-head.sun{color:#c53030}
.ad-cal-head.sat{color:#3182ce}
.ad-cal-btn{padding:10px 0;border-radius:2px;border:1px solid var(--line);background:#fff;
cursor:pointer;transition:.2s var(--ease);font-family:var(--gothic)}
.ad-cal-btn:hover{border-color:var(--ink)}
.ad-cal-btn.off-month{color:#cbd5e0;background:#fafafa;border-color:transparent;cursor:default}
/* 販売を停止した日（closed_dates）。担当者がクリックで切り替えるもの */
.ad-cal-btn.closed{background:#fff5f5;border-color:#feb2b2;color:#c53030;font-weight:600}
/* 定休日（土日）。もともと販売しない日なので、切り替えるものではない。
   「停止中」と同じ赤にすると操作できるように見えるので、
   灰色に沈めて「そもそも対象外」だと分かるようにする。 */
.ad-cal-btn.weekend{background:#eceef0;border-color:#dfe3e6;color:#8b9084}
.ad-cal-btn.weekend .lbl{color:#8b9084}
.ad-cal-btn.today{border:1.5px solid var(--ink)}
.ad-cal-btn .num{font-size:14px}
.ad-cal-btn .lbl{font-size:12px;margin-top:3px;height:18px;line-height:18px}
/* 献立（A〜E）。マスの主役なので大きめに */
.ad-cal-btn .g{font-size:16px;font-weight:600;margin-top:3px;height:18px;line-height:18px;
font-variant-numeric:lining-nums}
.ad-cal-btn .pin{margin-left:4px;font-size:12px;font-weight:500;padding:1px 4px;border-radius:3px;
background:var(--ink);color:var(--bg);vertical-align:2px}
.ad-cal-btn:disabled{cursor:default}
.ad-cal-btn.weekend:hover,.ad-cal-btn.past:hover{border-color:var(--line)}
/* 過ぎた日。押せない（過ぎた日を休みにすると献立がずれるため） */
.ad-cal-btn.past{opacity:.45;background:#fafafa}
/* ほかの日の変更で献立が変わる日 */
.ad-cal-btn.shifted .g{color:#b8692f}
/* 祝日。祝日なのに販売する日は枠を橙にして、休みにし忘れていないか目に留まるようにする */
.ad-cal-btn .hol{margin-left:4px;font-size:11px;font-weight:600;color:#c53030;vertical-align:1px}
.ad-cal-btn.holiday-open{border-color:#e0a46b;background:#fffaf3}
.ad-cal-holiday{font-size:13px;line-height:1.8;color:#7a4a17;background:#fffaf3;
border:1px solid #e0a46b;border-radius:6px;padding:10px 14px;margin:14px 0}
.ad-cal-holiday b{display:block;font-size:13.5px;margin-bottom:2px}
.ad-cal-holiday span{display:block;font-size:12.5px;color:#8a6a45}
.ad-cal-btn.picking{border:1.5px solid var(--ink);box-shadow:0 0 0 3px rgba(0,0,0,.06)}
.ad-cal-wrap{position:relative}

/* 日付を押したときの選択肢 */
.ad-pick{position:absolute;z-index:20;width:280px;background:#fff;border:1px solid var(--line);
border-radius:8px;padding:12px;box-shadow:0 10px 30px rgba(0,0,0,.14);font-family:var(--gothic)}
.ad-pick .h{font-size:14px;font-weight:600;margin-bottom:10px;display:flex;align-items:center;gap:8px}
.ad-pick .h .o{font-size:12px;font-weight:500;color:#9a5a2e;background:#fdf3ea;padding:2px 7px;border-radius:9px}
.ad-pick .lb{font-size:12px;color:var(--dim);margin:12px 0 6px}
.ad-pick-opt{display:block;width:100%;padding:9px 10px;border:1px solid var(--line);border-radius:5px;
background:#fff;cursor:pointer;font-family:var(--gothic);font-size:13px;color:var(--ink);text-align:center}
.ad-pick-opt:hover{border-color:var(--ink)}
.ad-pick-opt.on{background:var(--ink);border-color:var(--ink);color:var(--bg);font-weight:600}
/* 休み。ほかの選択肢と分けるため、ふだんから赤い字にしておく */
.ad-pick-opt.closed{color:#c53030;border-color:rgba(197,48,48,.4)}
.ad-pick-opt.closed:hover{border-color:#c53030;background:rgba(197,48,48,.05)}
.ad-pick-opt.closed.on{color:#fff;background:#c53030;border-color:#c53030}
.ad-pick-row{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:6px}
.ad-pick-opt.g{text-align:center;font-size:15px;font-weight:600;padding:8px 0}

/* 見方 */
.ad-cal-legend{display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px;margin-top:12px;
font-size:12px;color:var(--dim)}
.ad-cal-legend .s{display:inline-flex;align-items:center;justify-content:center;
min-width:16px;height:16px;border-radius:3px;margin-left:10px;font-size:12px}
.ad-cal-legend .s:first-child{margin-left:0}
.ad-cal-legend .s.changed{border:2px dashed var(--clay);background:#fdf3ea}
.ad-cal-legend .s.shifted{color:#b8692f;font-weight:700;font-size:13px}
.ad-cal-legend .s.pin{background:var(--ink);color:var(--bg);padding:0 4px;font-size:12px}
.ad-cal-legend .s.hol{color:#c53030;font-weight:600;font-size:12px;border-color:#e0a46b;background:#fffaf3}

/* 確認モーダルの、予約への影響と、ずれる献立 */
.ad-modal-warn{font-size:12.5px;line-height:1.7;color:#8e2f24;background:#fff5f5;
border:1px solid #feb2b2;border-radius:6px;padding:10px 12px;margin-bottom:16px}
.ad-modal-warn b{display:block;font-size:13.5px;margin-bottom:4px}
.ad-modal-warn ul{margin:0 0 6px;padding-left:18px}
.ad-modal-group .h.shift{color:#b8692f}
.ad-modal-group li.more{border-style:dashed;color:var(--dim)}
.ad-modal-group p.note{margin:0 0 8px;font-size:13px;line-height:1.7;color:var(--dim)}
/* 変更予定（まだ保存していない日）。保存済みの「休み」の赤と見分けるため、
   点線の枠と別の色にする */
.ad-cal-btn.changed{border:2px dashed var(--clay);background:#fdf3ea;color:#9a5a2e;font-weight:600}
.ad-cal-btn.changed .lbl{color:#9a5a2e}
.ad-cal-month{display:flex;align-items:center;gap:14px;margin-top:20px;flex-wrap:wrap}
/* 月まるごとのボタン。主役（日付のマスと［保存する］）より目立たせない */
.ad-cal-monthbulk{margin-left:auto}
.ad-cal-month h3{min-width:120px;text-align:center;font-size:18px;margin:0;font-weight:500;font-family:var(--gothic);
font-variant-numeric:lining-nums tabular-nums}

/* 保存バー。画面の下に貼りつける */
.ad-cal-savebar{position:sticky;bottom:0;z-index:5;display:flex;align-items:center;gap:10px;
margin-top:22px;padding:14px 16px;background:var(--bg);border:1px solid var(--line);
border-radius:6px;font-size:13px;color:var(--dim)}
.ad-cal-savebar .msg{flex:1}
.ad-cal-savebar.on{border-color:var(--clay);background:#fdf3ea;color:#9a5a2e}
.ad-cal-savebar.on b{color:#7a4420}

/* 確認モーダル */
.ad-modal-bg{position:fixed;inset:0;z-index:50;background:rgba(30,30,30,.4);
display:flex;align-items:center;justify-content:center;padding:20px}
.ad-modal{background:#fff;border-radius:8px;padding:24px 26px;width:min(460px,100%);
max-height:85vh;overflow-y:auto;box-shadow:0 12px 40px rgba(0,0,0,.18);font-family:var(--gothic)}
.ad-modal h3{font-size:17px;margin:0 0 6px;font-weight:600}
.ad-modal-note{font-size:12.5px;color:var(--dim);margin:0 0 16px}
.ad-modal-group{margin-bottom:14px}
.ad-modal-group .h{font-size:13px;font-weight:600;margin-bottom:6px}
.ad-modal-group .h.close{color:#c53030}
.ad-modal-group .h.open{color:var(--leaf)}
.ad-modal-group ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
.ad-modal-group li{font-size:13px;padding:3px 8px;border:1px solid var(--line);border-radius:4px}
.ad-modal-err{font-size:12.5px;color:#b04a3a;background:#fff5f5;padding:8px 12px;border-radius:4px}
.ad-modal-btns{display:flex;justify-content:flex-end;gap:10px;margin-top:18px}

@media print{
.ad-wrap{max-width:none;padding:0}
.ad-fax{padding:0;border:0;max-width:none}
.ad-faxwrap{overflow-x:visible}
.ad-faxtbl{min-width:0}
.ad-faxtbl th,.ad-faxtbl td{border-color:#000}
.ad-faxtbl .sum{background:transparent}
.ad-printhd{display:block;border-bottom:1.5px solid #000;padding-bottom:10px;margin-bottom:16px}
.ad-printhd h2{font-family:var(--serif);font-size:26px;font-weight:400}
.ad-printhd p{font-size:12px}
/* 改善アンケートの印刷。ご意見が1件の途中でページをまたがないようにする。
   件数が多くても、ブラウザが自動で次のページへ送る */
.ad-svc,.ad-sv,.ad-two{break-inside:avoid}
.ad-sv .bar,.ad-sv .bar span{-webkit-print-color-adjust:exact;print-color-adjust:exact}
}

@media (max-width:900px){
.ad-wrap{padding:24px 16px 60px}
.ad-two{grid-template-columns:1fr}
.ad-three{grid-template-columns:1fr}
.ad-fax{padding:26px}
}


/* 上の帯に出す、いちばん新しい1件の文面。長いと帯が崩れるので1行で切る */
.ad-notice-top{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

.ad-msg{font-size:12.5px;line-height:1.8;color:var(--leaf);
background:var(--leaf-l);border-radius:2px;padding:10px 14px;margin-bottom:18px}

/* 追加フォーム。ふだんは閉じておく。
   開きっぱなしにすると、一覧を見るのに毎回そのぶん下へスクロールすることになる。 */
.ad-notice-new{border:1px solid var(--line-soft);border-radius:2px;
background:var(--bg2);margin-bottom:24px}
.ad-notice-newhd{display:flex;align-items:center;gap:10px;width:100%;
padding:14px 18px;background:none;border:0;cursor:pointer;
font-family:var(--gothic);font-size:12.5px;letter-spacing:.08em;color:var(--ink);text-align:left}
.ad-notice-newhd .mk{font-size:14px;color:var(--dim);width:14px;text-align:center}
.ad-notice-newbody{padding:0 18px 18px}

.ad-notice-empty{font-size:12.5px;color:var(--dim);line-height:1.9;padding:8px 0}

/* 絞り込み。件数が増えたときに探しやすくする */
.ad-notice-bar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}
.ad-notice-fil{font-family:var(--gothic);font-size:12.5px;letter-spacing:.06em;
padding:7px 14px;border-radius:6px;border:1px solid var(--line);
background:transparent;color:var(--dim);cursor:pointer}
.ad-notice-fil:hover{border-color:var(--ink);color:var(--ink)}
.ad-notice-fil.on{background:var(--ink);border-color:var(--ink);color:var(--bg)}

.ad-notice-list{display:flex;flex-direction:column;gap:8px}

/* 掲載中のものは左に緑の線を出す。一覧の中で見分けが付くように */
.ad-notice-card{border:1px solid var(--line-soft);border-left:3px solid var(--line-soft);
border-radius:2px;overflow:hidden}
.ad-notice-card.is-live{border-left-color:var(--leaf)}
/* 重要。掲載中かどうかより先に目に入ってほしいので、線を赤にする */
.ad-notice-card.is-high{border-left-color:var(--clay)}
.ad-notice-card.is-open{background:var(--bg2)}

/* たたんだときの1行 */
.ad-notice-row{display:flex;align-items:center;gap:10px;width:100%;
padding:12px 16px;background:none;border:0;cursor:pointer;text-align:left;
font-family:var(--gothic)}
.ad-notice-row:hover{background:var(--bg2)}
.ad-notice-row .mk{flex:0 0 auto;font-size:12px;color:var(--dim);width:12px}
/* 本文は1行で切る。折り返すとたたんだ意味が無くなる */
.ad-notice-row .tx{flex:1;min-width:0;font-size:12.5px;color:var(--ink);
overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ad-notice-row .rg{flex:0 0 auto;font-size:12px;color:var(--dim);
font-variant-numeric:lining-nums tabular-nums;white-space:nowrap}

.ad-notice-card{display:flex;align-items:center;background:#fff}
.ad-notice-card.is-open{background:var(--bg2);border-color:var(--ink)}
.ad-notice-row{flex:1;min-width:0}
.ad-notice-row .tx{font-size:13.5px;font-weight:500}

/* ［＋新しいお知らせ］は絞り込みの右端に置く */
.ad-notice-add{margin-left:auto;padding:7px 16px;font-size:12.5px}
.ad-notice-add.on{background:var(--ink);border-color:var(--ink);color:var(--bg)}

/* 公開スイッチ。input は見えなくして、つまみ（.tr）を描く */
.ad-notice-sw{flex:0 0 auto;display:flex;align-items:center;gap:8px;
padding:0 14px;cursor:pointer;font-size:12.5px;color:var(--dim);white-space:nowrap}
.ad-notice-sw input{position:absolute;opacity:0;width:1px;height:1px}
.ad-notice-sw .tr{position:relative;width:34px;height:20px;border-radius:6px;
background:var(--line);transition:.2s var(--ease)}
.ad-notice-sw .tr::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;
border-radius:50%;background:#fff;transition:.2s var(--ease)}
.ad-notice-sw input:checked + .tr{background:var(--leaf)}
.ad-notice-sw input:checked + .tr::after{transform:translateX(14px)}
.ad-notice-sw input:checked ~ .lb{color:var(--ink)}
.ad-notice-sw input:focus-visible + .tr{outline:2px solid var(--ink);outline-offset:2px}
.ad-notice-sw input:disabled + .tr{opacity:.5}
.ad-notice-sw .lb{min-width:3em}

/* 書く欄の見出しに「未保存」を並べる */
.ad-notice-col-h{display:flex;align-items:center;gap:10px}
.ad-notice-switch{margin-bottom:16px;padding:12px;background:rgba(176,74,58,.06);border-radius:2px}

.ad-notice-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}

/* 重要度・掲載開始・掲載終了を横に3つ。
   縦に積むと、開いたときの高さがそのぶん増える */
.ad-three{display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px}

.ad-notice-ask{flex:1;min-width:0;font-size:12.5px;line-height:1.6;color:#b04a3a}

/* 削除。押し間違いが起きやすいので、保存より弱く見せる */
.ad-del{border-color:rgba(176,74,58,.5);color:#b04a3a}
.ad-del:hover:not(:disabled){border-color:#b04a3a;background:rgba(176,74,58,.07)}
.ad-del-go{border-color:#b04a3a;background:#b04a3a;color:#fff}
.ad-del-go:hover:not(:disabled){background:#9a3f31;border-color:#9a3f31}



/* 1〜5の分布。目盛りはいちばん多い評価を基準にしている */
.ad-sv{background:#fff;border:1px solid var(--line);border-radius:2px;
padding:18px 20px;margin-top:18px}
.ad-sv .row{display:flex;align-items:center;gap:14px;padding:7px 0}
.ad-sv .lb{display:flex;align-items:baseline;gap:6px;width:74px;flex:0 0 auto}
.ad-sv .lb b{font-family:var(--gothic);font-variant-numeric:lining-nums tabular-nums;
font-size:18px;font-weight:500}
.ad-sv .lb span{font-size:12px;color:var(--dim)}
.ad-sv .bar{flex:1;height:14px;background:var(--bg2);border-radius:2px;overflow:hidden}
.ad-sv .bar span{display:block;height:100%;background:var(--leaf);
transition:width .5s var(--ease)}
.ad-sv .n{width:40px;flex:0 0 auto;text-align:right;font-family:var(--gothic);
font-variant-numeric:lining-nums tabular-nums;font-size:16px;font-weight:500}

/* 書いてもらったご意見の1件 */
.ad-svc{background:#fff;border:1px solid var(--line);border-radius:2px;
padding:14px 18px;margin-bottom:10px}
.ad-svc .hd{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;
padding-bottom:9px;border-bottom:1px solid var(--line-soft)}
.ad-svc .hd .r{font-family:var(--gothic);font-variant-numeric:lining-nums tabular-nums;
font-size:12px;font-weight:500;color:var(--rose)}
.ad-svc .hd .w{flex:1;min-width:0;font-size:12px;color:var(--dim)}
.ad-svc .hd .d{font-family:var(--gothic);font-variant-numeric:lining-nums tabular-nums;
font-size:12px;color:var(--dim)}
.ad-svc p{font-size:13.5px;line-height:1.9;margin-top:10px;white-space:pre-wrap}

.ad-list tbody tr.is-noshow{background:rgba(180,103,90,.08)}
.ad-list tbody tr.is-noshow .nm{color:#8e4638}

.ad-layout{display:grid;grid-template-columns:232px minmax(0,1fr);min-height:100vh}
.ad-layout .ad-wrap{max-width:1120px;width:100%;margin:0;padding:30px 36px 80px}

.ad-side{position:sticky;top:0;height:100vh;overflow-y:auto;
  display:flex;flex-direction:column;gap:22px;
  background:#fff;border-right:1px solid var(--line);padding:26px 14px 20px}
.ad-side-head{padding:0 10px 18px;border-bottom:1px solid var(--line)}
.ad-side-head .n{font-family:var(--gothic);font-size:20px;font-weight:500;letter-spacing:.08em;line-height:1.2}

.ad-side-group{display:flex;flex-direction:column;gap:2px}
.ad-side-item{display:block;width:100%;text-align:left;cursor:pointer;
  background:none;border:0;border-radius:6px;padding:10px 12px;
  font-family:var(--gothic);font-size:14px;color:var(--ink);transition:.2s var(--ease)}
.ad-side-item:hover{background:var(--bg2)}
.ad-side-item.on{background:var(--ink);color:var(--bg);font-weight:500}
/* 保存していない変更があるタブの印 */
.ad-side-unsaved{margin-left:8px;font-size:12px;padding:1px 6px;border-radius:9px;
background:var(--clay);color:#fff;vertical-align:1px}

.ad-side-manual{margin-top:auto;display:block;text-align:center;
  font-family:var(--gothic);font-size:13px;color:var(--ink);text-decoration:none;
  border:1px solid var(--line);border-radius:6px;padding:9px 14px;transition:.3s var(--ease)}
.ad-side-manual:hover{border-color:var(--leaf);color:var(--leaf)}

/* 幅が狭い画面では、メニューを上に横並びで出す */
@media (max-width:900px){
.ad-layout{display:block}
.ad-layout .ad-wrap{padding:22px 16px 60px}
.ad-side{position:static;height:auto;flex-direction:row;flex-wrap:wrap;align-items:flex-start;
  gap:14px 22px;border-right:0;border-bottom:1px solid var(--line);padding:16px}
.ad-side-head{width:100%;padding:0 0 10px}
.ad-side-manual{margin-top:0}
}

/* 印刷ではメニューを出さず、中身だけを紙いっぱいに */
@media print{
.ad-layout{display:block}
.ad-layout .ad-wrap{max-width:none;padding:0}
}
`;
