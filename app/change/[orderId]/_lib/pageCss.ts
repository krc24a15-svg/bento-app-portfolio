// 予約の変更画面だけのCSS。
// 日付・お品書きのカード・サムネイルは、お品書き（app/menu/[date]/_lib/pageCss.ts）の
// md- のクラスをそのまま使う。見た目をそろえるため、ここで上書きしないこと。
export const CHANGE_CSS = `
.ch-tint{position:absolute;inset:0;z-index:0;pointer-events:none;
  background:
    radial-gradient(90% 55% at 50% 0%,rgba(255,150,60,.16),transparent 70%),
    linear-gradient(180deg,rgba(255,132,40,.13),rgba(255,120,30,.09) 55%,rgba(255,132,40,.14))}

.board{--board:#1a1f18;--board2:#12150f;--board-outer:#0b0d0a}
/* 隅の花も前の濃さのまま（共通側はグレーの黒板に合わせて .85 に上げた） */
.board .fk{opacity:.62}

.board-back,
.board-lang,
.board-help{background:#3b2a1c;border-color:rgba(245,181,110,.45);color:#f6e7d3}
.board-back:active,
.board-lang:active,
.board-help:active{background:#4a3524}

/* 「予約の変更」の小さな見出し。いま何をしている画面か */
.ch-mode{position:relative;z-index:10;text-align:center;font-family:var(--gothic);
  font-size:22px;font-weight:900;letter-spacing:.16em;color:#f5b56e;margin:6px 0 4px}

/* いま予約しているお弁当に付ける札 */
.ch-slide{position:relative}
.ch-now{position:absolute;top:22px;left:22px;z-index:3;
  font-family:var(--gothic);font-size:14px;font-weight:900;letter-spacing:.06em;line-height:1.4;
  color:#2b1a0c;background:#f5b56e;border-radius:100px;padding:5px 13px;
  box-shadow:0 3px 10px rgba(0,0,0,.45);text-shadow:none}
.md-thumb .ch-nowmark{position:absolute;left:0;right:0;bottom:0;
  font-family:var(--gothic);font-size:10px;font-weight:900;line-height:1.55;letter-spacing:.04em;
  color:#2b1a0c;background:#f5b56e;text-align:center;text-shadow:none}

/* 受け取る号館。確認画面（.cf-block / .cf-hall）と同じ見た目 */
.ch-block{border:1.6px solid var(--chalk-faint);border-radius:6px;padding:16px;
  background:rgba(255,255,255,.028);margin-top:18px}
.ch-block .lb{font-family:var(--hand);font-size:19px;color:var(--accent);
  font-weight:700;line-height:1;margin-bottom:10px}
.ch-block .sub{font-family:var(--gothic);font-size:16.5px;font-weight:700;color:var(--chalk)}
.ch-halls{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}
.ch-hall{font-family:var(--gothic);font-weight:700;font-size:17.5px;padding:14px 4px;cursor:pointer;
  border:1.4px solid var(--chalk-faint);border-radius:4px;background:transparent;
  color:var(--chalk-dim);transition:.25s var(--ease)}
.ch-hall.on{background:var(--chalk);color:#20241d;border-color:var(--chalk);
  transform:rotate(-.8deg);box-shadow:0 5px 16px rgba(0,0,0,.5)}
.ch-hall:active{transform:scale(.95)}
.ch-hall.on:active{transform:rotate(-.8deg) scale(.95)}
/* その日は受け取りが無い号館（金曜の5号館）。押せないことが見て分かるように */
.ch-hall:disabled{opacity:.35;cursor:not-allowed;transform:none}
.ch-hall .off{display:block;font-size:12px;margin-top:3px}

/* 保存できなかった理由 */
.ch-err{font-family:var(--gothic);font-size:15px;font-weight:700;line-height:1.8;
  color:var(--warn);border:1px solid rgba(224,138,122,.5);border-radius:6px;
  background:rgba(224,138,122,.08);padding:11px 14px;margin-top:16px}

/* 変更できないときの案内 */
.ch-guard{position:relative;z-index:10;padding:60px 22px 0;text-align:center}
.ch-guard .box{border:1.6px solid var(--chalk-faint);border-radius:6px;padding:22px 18px;
  background:rgba(255,255,255,.03)}
.ch-guard b{display:block;font-family:var(--gothic);font-size:17px;font-weight:700}
.ch-guard p{font-family:var(--gothic);font-size:15px;font-weight:700;color:var(--chalk-dim);
  margin-top:10px;line-height:1.9}
`;
