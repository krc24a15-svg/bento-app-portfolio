export const PAGE_CSS = `
.md-sec{position:relative;z-index:10;padding:4px 14px 0}

.md-hero{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:4px;padding-inline:4px}
.md-hero-c{text-align:center;min-width:0}
.md-hero>.md-jump:first-child{justify-self:start}
.md-hero>.md-jump:last-child{justify-self:end}
.md-jump{position:relative;display:flex;align-items:center;gap:3px;cursor:pointer;
color:var(--chalk);font-family:var(--hand);flex:0 1 auto;min-width:0;
min-height:64px;padding:4px 2px;background:none;border:0;border-radius:12px}
.md-jump::before{content:"";position:absolute;inset:-18px -14px}
.md-jump .dt{font-family:var(--hand);font-size:clamp(34px,10.4vw,44px);font-weight:700;
line-height:1.1;white-space:nowrap}
/* 曜日は日にちに添えるもの。同じ大きさで並べると、どちらが日付か読めない。
   まん中の大きい日付（h1 の中の span）も同じ考え方で .45em にしてある。 */
.md-jump .dt .wd{font-size:.5em;margin-left:.04em}
/* 日付より目立たせないこと。矢印は「行き先を指す印」であって主役ではない。 */
.md-jump .ar{font-size:clamp(12px,3.2vw,15px);line-height:1;opacity:.75}
.md-jump:disabled{opacity:0;pointer-events:none}
.md-jump:not(:disabled):active{transform:scale(.9);color:var(--accent)}

.md-hero h1{font-family:var(--hand);font-weight:700;line-height:.95;
font-size:clamp(46px,14.6vw,68px);text-shadow:0 0 22px rgba(255,255,255,.12)}
.md-underline{display:block;width:0;min-width:calc(100% + 36px);height:11px;margin:5px 0 0 -18px}
.md-underline path{fill:none;stroke:var(--accent);stroke-width:2.5;stroke-linecap:round;
stroke-dasharray:300;stroke-dashoffset:300;animation:board-draw 1.1s .4s var(--ease) forwards}
.md-dl{font-size:16px;font-weight:700;color:var(--chalk);margin-top:10px;text-align:center}
.md-dl b{color:var(--accent);font-weight:700}

/* 日付と Menu の間。
   ここには以前、区切りの細い線と小鳥・木の絵（.board-divwrap）が入っていて、
   絵の居場所ぶんの余白と合わせて 120px ほど空いていた。
   絵も線も外したので、間隔だけをここで持つ。
   黒板アートを入れるときは、この余白を絵の高さに合わせて広げること。 */
.md-headrow{margin-top:26px}
/* 枝を板の端まで伸ばしたいので、この行だけ左右の余白を打ち消す */
.md-menuhead{justify-content:center;align-items:center;text-align:center;gap:0;
  margin-left:-14px;margin-right:-14px}
.md-menuhead h2{font-size:38px;letter-spacing:.02em}
.md-menuhead h2 b{font-weight:700;margin-left:.28em}

.board-sech .md-grp{margin-left:auto;flex:0 0 auto;
font-family:var(--hand);font-size:22px;font-weight:700;
line-height:1;letter-spacing:.04em;color:var(--chalk);white-space:nowrap}

.md-replacing{border:1.4px solid rgba(232,200,106,.45);border-radius:5px;
background:rgba(232,200,106,.08);padding:11px 13px;margin-top:16px;
font-size:12.5px;color:var(--chalk);line-height:1.8}
.md-replacing b{color:var(--accent);font-weight:700}


.md-swiper{margin-top:12px}

.md-thumbs{display:flex;gap:8px;justify-content:center;margin-top:10px;
overflow-x:auto;padding:3px 2px 4px;scrollbar-width:none}
.md-thumbs::-webkit-scrollbar{display:none}
.md-thumb{flex:0 0 auto;width:52px;height:52px;border-radius:4px;overflow:hidden;
position:relative;padding:0;cursor:pointer;background:#fff;
border:1.6px solid var(--chalk-faint);opacity:.5;transition:.25s var(--ease)}
.md-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.md-thumb.wood{background:#5b3d24 url('/images/wood.jpg') center/cover}
.md-thumb .q{position:absolute;inset:0;margin:auto;width:58%;height:auto;
mix-blend-mode:screen}
.md-thumb.on{opacity:1;border-color:var(--accent);
box-shadow:0 0 0 2px rgba(232,200,106,.3),0 4px 12px rgba(0,0,0,.5)}
.md-thumb:active{transform:scale(.94)}

.md-card{position:relative;border:1.6px solid var(--chalk-faint);border-radius:6px;
padding:13px;background:rgba(255,255,255,.028)}
.md-card .ph{width:100%;aspect-ratio:4/3;border-radius:4px;overflow:hidden;position:relative;
background:#fff}
.md-card .ph img{width:100%;height:100%;object-fit:cover;display:block}
.md-card .ph::after{content:"";position:absolute;inset:0;pointer-events:none;
background:linear-gradient(180deg,transparent 58%,rgba(27,28,30,.55))}

.md-card h3{font-family:var(--gothic);
font-size:18px;font-weight:700;line-height:1.5;letter-spacing:.01em;
min-width:0;margin-top:11px}
.md-namerow{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
.md-namerow h3{margin-top:11px}
.md-card .desc{font-family:var(--gothic);
font-size:13px;color:var(--chalk-dim);margin-top:8px;line-height:1.9}
.md-price{font-family:var(--hand);font-size:32px;font-weight:700;
color:var(--accent);line-height:1;flex:0 0 auto;white-space:nowrap}

.md-card .ph.wood{background:#5b3d24 url('/images/wood.jpg') center/cover}
.md-qmark{position:absolute;inset:0;margin:auto;width:44%;height:auto;
mix-blend-mode:screen;filter:drop-shadow(0 6px 18px rgba(0,0,0,.6))}

.md-empty{border:1.6px dashed var(--chalk-faint);border-radius:5px;padding:26px 16px;
text-align:center;font-size:14px;margin-top:18px}

.md-guard{position:relative;z-index:10;padding:120px 24px 0;text-align:center}
.md-guard .box{border:1.6px solid var(--chalk-faint);border-radius:6px;padding:22px 18px;
background:rgba(255,255,255,.03)}
.md-guard b{display:block;font-size:15px;font-weight:500}
.md-guard p{font-size:12px;color:var(--chalk-dim);margin-top:8px;line-height:1.9}

.md-pickup{position:relative;z-index:10;
  border:1.6px solid var(--chalk-faint);border-radius:6px;padding:16px;
  background:#26272a;margin:18px 20px 0}
.md-pickup .lb{font-family:var(--hand);font-size:19px;color:var(--accent);
  font-weight:700;line-height:1;margin-bottom:10px}
.md-pickup .sub{font-family:var(--gothic);font-size:16.5px;font-weight:700;color:var(--chalk)}
.md-halls{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}
.md-hall{font-family:var(--gothic);font-weight:700;font-size:17.5px;padding:14px 4px;cursor:pointer;
  border:1.4px solid var(--chalk-faint);border-radius:4px;background:transparent;
  color:var(--chalk-dim);transition:.25s var(--ease)}
.md-hall.on{background:var(--chalk);color:#20241d;border-color:var(--chalk);
  transform:rotate(-.8deg);box-shadow:0 5px 16px rgba(0,0,0,.5)}
.md-hall:active{transform:scale(.95)}
.md-hall.on:active{transform:rotate(-.8deg) scale(.95)}
/* その日は受け取りが無い号館（金曜の5号館）。押せないことが見て分かるように */
.md-hall:disabled{opacity:.35;cursor:not-allowed;transform:none}
.md-hall .off{display:block;font-size:12px;margin-top:3px}
`;
