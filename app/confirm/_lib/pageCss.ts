import { WOOD_FRAME } from '@/app/_lib/board';

export const PAGE_CSS = `
.cf-sec{position:relative;z-index:10;padding:18px 20px 0}
/* 区切り線の飾りを花と小鳥に替えたぶん、線の上の余白を広げる。
   共通CSSの 74px は木の高さに合わせた値で、いまの飾りには足りない。 */
.cf-sec .board-divwrap{margin-top:118px}
.cf-lead{font-size:17px;font-weight:700;color:var(--chalk);margin-top:4px;max-width:22em;line-height:1.85}

.cf-block{border:1.6px solid var(--chalk-faint);border-radius:6px;padding:16px;
  background:rgba(255,255,255,.028);margin-bottom:16px}
.cf-block .lb{font-family:var(--hand);font-size:19px;color:var(--accent);
  font-weight:700;line-height:1;margin-bottom:10px}

.cf-who .nm-row{display:flex;align-items:center;justify-content:space-between;gap:10px}
.cf-who .nm{font-family:var(--gothic);font-size:20px;font-weight:700;line-height:1.4}
.cf-who .sub{font-size:16.5px;font-weight:700;color:var(--chalk);margin-top:6px}
.cf-editname{flex:0 0 auto;font-family:var(--gothic);font-weight:700;background:#303134;
  color:var(--chalk);border:1.6px solid rgba(242,239,230,.5);border-radius:100px;
  min-height:46px;padding:0 20px;font-size:15.5px;letter-spacing:.06em;cursor:pointer}
.cf-editname:active{transform:scale(.94)}

/* 受取号館 */
.cf-halls{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:4px}
/* 号館の選択。品名と同じゴシックにそろえる（読んで選ぶ文字なので） */
.cf-hall{font-family:var(--gothic);font-weight:700;font-size:17.5px;padding:14px 4px;cursor:pointer;
  border:1.4px solid var(--chalk-faint);border-radius:4px;background:transparent;
  color:var(--chalk-dim);transition:.25s var(--ease)}
.cf-hall.on{background:var(--chalk);color:#232427;border-color:var(--chalk);
  transform:rotate(-.8deg);box-shadow:0 5px 16px rgba(0,0,0,.5)}
.cf-hall:active{transform:scale(.95)}
.cf-hall.on:active{transform:rotate(-.8deg) scale(.95)}
/* その日は受け取りが無い号館（金曜の5号館）。押せないことが見て分かるように */
.cf-hall:disabled{opacity:.35;cursor:not-allowed;transform:none}
.cf-hall .off{display:block;font-size:12px;margin-top:3px}

/* 明細。受取日を見出しにする */
.cf-day{border:1.4px solid var(--chalk-faint);border-radius:5px;overflow:hidden;margin-bottom:12px}
.cf-day .hd{display:flex;align-items:baseline;justify-content:space-between;gap:10px;
  padding:10px 13px;background:rgba(255,255,255,.05)}
.cf-day .hd .d{font-family:var(--hand);font-size:26px;font-weight:700;
  color:var(--accent);line-height:1}
.cf-line{display:flex;align-items:center;justify-content:space-between;gap:12px;
  padding:13px 13px}
.cf-line .nm{font-family:var(--gothic);font-size:17.5px;font-weight:700;line-height:1.5}
.cf-line .ct{font-size:13px;font-weight:700;color:var(--chalk-dim);margin-top:3px}
.cf-line .pr{font-family:var(--hand);font-size:24px;font-weight:700;
  color:var(--accent);line-height:1;white-space:nowrap}


.cf-empty{border:1.6px dashed var(--chalk-faint);border-radius:5px;padding:26px 16px;
  text-align:center;font-size:14px}
.cf-foot{height:8px}

/* 予約の変更中であることの断り書き。
   確定した時点で前の予約が消えるので、押す前に知らせておく。 */
.cf-replacing{border:1.4px solid rgba(232,200,106,.45);border-radius:5px;
  background:rgba(232,200,106,.08);padding:12px 14px;margin-bottom:16px;
  font-size:14px;color:var(--chalk);line-height:1.85}
.cf-replacing b{color:var(--accent);font-weight:700}

/* 確定後、2.5秒だけ重ねるスプラッシュ。
   入口のスプラッシュ（/）と同じ木枠を入れて、
   予約の始まりと終わりで見た目をそろえる。 */
.cf-splash{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;
  align-items:center;justify-content:center;text-align:center;padding:40px 24px;
  ${WOOD_FRAME}}
/* 消えぎわ。中身だけを引かせ、暗い下地は残したまま次の画面へ渡す。
   （ダッシュボードも同じ暗さなので、切り替わりが目立たない） */
.cf-splash-in{display:flex;flex-direction:column;align-items:center;
  transition:opacity var(--fade) cubic-bezier(.4,0,.6,1),
             transform var(--fade) cubic-bezier(.4,0,.6,1)}
.cf-splash.is-leaving .cf-splash-in{opacity:0;transform:translateY(-6px)}
.cf-splash .mark{width:110px;height:110px;margin-bottom:24px}
.cf-splash .mark path{fill:none;stroke:var(--accent);stroke-width:2.6;
  stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1;
  animation:board-draw .9s var(--ease) forwards;vector-effect:non-scaling-stroke}
.cf-splash .mark .tick{animation-delay:.5s}
.cf-splash .title{font-family:var(--hand);font-weight:700;line-height:.95;
  font-size:clamp(38px,12vw,54px);text-shadow:0 0 22px rgba(255,255,255,.12);
  opacity:0;animation:cf-up .8s .7s var(--ease) forwards}
@keyframes cf-up{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.cf-splash .msg{font-size:17px;font-weight:700;color:var(--chalk);margin-top:16px;
  text-shadow:0 0 .9px currentColor;
  opacity:0;animation:cf-up .8s .92s var(--ease) forwards}
@media (prefers-reduced-motion:reduce){
  .cf-splash .mark path{stroke-dashoffset:0}
  .cf-splash .title,.cf-splash .msg{opacity:1;animation:none}
  /* 動きは止めても、切り替わりの唐突さは残したくないのでフェードだけは残す */
  .cf-splash-in{transition:opacity var(--fade) linear}
  .cf-splash.is-leaving .cf-splash-in{transform:none}
}

.cf-hallname{font-family:var(--gothic);font-size:21px;font-weight:700;color:var(--chalk);
  line-height:1.4;margin-top:2px}

.cf-pickup{margin-top:10px;padding-top:2px}
.cf-pickup .pl{font-family:var(--gothic);font-size:17px;font-weight:700;
  color:var(--chalk);white-space:nowrap}
`;
