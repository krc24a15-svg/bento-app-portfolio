import { WOOD_FRAME } from './board';

export const SPLASH_CSS = `
.tp-root{
  --board:#1c1d1f; --board2:#131415; --chalk:#f2efe6;
  --chalk-dim:rgba(242,239,230,.7); --chalk-faint:rgba(242,239,230,.24);
  --accent:#e8c86a; --accent2:#8fbf7a;
  /* 色チョークの色。
     黒板の上なので、絵の具のような濃い色にしないこと。
     チョークは粉なので、明度が高くて彩度の低い色になる。
     ここを鮮やかにすると、とたんにベクター図形に見える。 */
  --ck-w:#f2efe6;  /* 白 */
  --ck-y:#e8c86a;  /* 黄（玉子焼き・きらめき） */
  --ck-g:#8fbf7a;  /* 緑（ブロッコリー） */
  --ck-r:#e08a7a;  /* 朱（梅干し・ミニトマト・えびのしっぽ） */
  --ck-o:#dfa063;  /* 橙（からあげ・えびフライ・はし） */
  --ck-b:#8fb6c4;  /* 空色（湯気・海苔） */
  --ck-p:#dda6b6;  /* 桃（きらめき） */
  --frame:480px; --ease:cubic-bezier(.22,.9,.28,1);
  --wood:18px;
  position:fixed; inset:0; overflow:hidden;
  background:#0a0b0b; color:var(--chalk);
  display:flex; justify-content:center;
  font-size:15px; line-height:1.75;
}
.tp-root *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}

.tp-app{
  width:100%;max-width:var(--frame);height:100%;position:relative;
  ${WOOD_FRAME}
  display:flex;flex-direction:column;
  /* 消えぎわ。ぷつっと切り替わらないよう、次の画面へ移る前に静かに引く。
     背景（.tp-root の #0a0b0b）は残すので、同じ暗さの次の画面へ地続きになる。 */
  transition:opacity var(--fade) cubic-bezier(.4,0,.6,1),
             transform var(--fade) cubic-bezier(.4,0,.6,1);
}
.tp-leaving .tp-app{opacity:0;transform:scale(1.015)}
.tp-app::before{
  content:"";position:absolute;inset:0;pointer-events:none;z-index:60;
  opacity:.30;mix-blend-mode:overlay;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='4'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E");
}
.tp-app::after{
  content:"";position:absolute;inset:0;pointer-events:none;z-index:0;opacity:.5;
  background:
    radial-gradient(60% 12% at 30% 22%,rgba(255,255,255,.05),transparent 70%),
    radial-gradient(50% 10% at 70% 58%,rgba(255,255,255,.045),transparent 70%),
    radial-gradient(70% 9% at 40% 88%,rgba(255,255,255,.04),transparent 70%);
}

.tp-poster{position:absolute;z-index:10;overflow:hidden;
  top:env(safe-area-inset-top);bottom:env(safe-area-inset-bottom);left:0;right:0;
  container-type:size;
  --u:min(calc(100cqw / 483), calc(100cqh / 722));
  --extra:calc(100cqh - var(--u) * 722)}

/* 細い枠。線を伸ばす演出は入れない（下の .tp-frame の教訓を参照）。ふわっと出すだけ */
.tp-frame{position:absolute;border:1.2px solid rgba(242,239,230,.8);
  box-shadow:0 0 1px rgba(242,239,230,.5),inset 0 0 1px rgba(242,239,230,.5);
  opacity:0;animation:tp-fade .8s .05s var(--ease) forwards}

.tp-alg{position:absolute;margin:0;white-space:nowrap;line-height:1;
  font-family:"Algerian",var(--font-alg),serif;font-weight:700;color:#fff;
  opacity:0;animation:tp-fade .7s var(--ease) forwards}
/* 回転を inline の transform で付けているので、出し方は透明度だけにする。
   transform を動かすと、描き終わったところで回転が消える */
@keyframes tp-fade{to{opacity:1}}

.tp-big{letter-spacing:.02em;
  text-shadow:0 0 1px rgba(255,255,255,.7),1.5px 1.5px 0 rgba(0,0,0,.35),0 0 18px rgba(242,239,230,.14)}
.tp-sub{letter-spacing:.02em;text-shadow:0 0 1px rgba(255,255,255,.6),1px 1px 0 rgba(0,0,0,.35)}
.tp-lunch{letter-spacing:.04em;transform-origin:left center;text-shadow:0 0 1px rgba(255,255,255,.6)}
.tp-lunch .cap{font-size:1.3em}
.tp-pair{letter-spacing:.1em;text-shadow:0 0 1px rgba(255,255,255,.6)}
.tp-school{letter-spacing:.01em;text-shadow:0 0 1px rgba(255,255,255,.6),1px 1px 0 rgba(0,0,0,.35)}
.tp-board{letter-spacing:.04em;text-shadow:0 0 1px rgba(255,255,255,.6)}
.tp-hand-sm{position:absolute;margin:0;white-space:nowrap;line-height:1;
  font-family:var(--font-hand),cursive;font-weight:700;color:var(--chalk);
  text-shadow:0 0 1px currentColor;opacity:0;animation:tp-fade .7s var(--ease) forwards}

/* チョークの質感を作るフィルタの置き場。
   中身は見せないが、display:none にすると参照できなくなる環境がある。
   幅0の絶対配置にして、場所だけ取らせない。 */
.tp-defs{position:absolute;width:0;height:0;overflow:hidden;pointer-events:none}


@keyframes tp-draw{to{stroke-dashoffset:0}}
@keyframes tp-fill{to{fill-opacity:.24}}
@keyframes tp-up{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}


.tp-d{position:absolute;height:auto;pointer-events:none;color:var(--ck-w);overflow:visible}
.tp-d path{
  fill:none;stroke:currentColor;stroke-width:2;
  stroke-linecap:round;stroke-linejoin:round;
  stroke-dasharray:1;stroke-dashoffset:1;
}

/* 補助線。主線より薄くして、描き込みの奥行きを出す */
.tp-d .dim{stroke-opacity:.7;stroke-width:1.5}

/* 面。チョークで塗りつぶさず、うっすら乗せる程度にする。
   線が引かれてから遅れて現れる（先に出ると輪郭の無い色の塊になる）。 */
.tp-d .fill{fill:currentColor;fill-opacity:0}

/* 描き始めるのは .tp-drawn が付いてから。
   待ち時間は絵ごとに違う。SVG側の <g> に --d（例 1.7s）を入れてあり、
   カスタムプロパティは子へ継承されるので path からそのまま拾える。
   animation-delay:inherit ではなく var(--d) を使うこと。
   inherit は g 自身に animation が無いと分かりにくい挙動になる。 */
.tp-drawn .tp-d path{animation:tp-draw 1.15s var(--ease) forwards;
  animation-delay:var(--d,0s)}
/* 塗りのあるものは2つ動かす。animation はまとめ書きなので、
   片方だけ書くと線を引く指定が消える。必ず両方並べること。 */
.tp-drawn .tp-d .fill{
  animation:tp-draw 1.15s var(--ease) forwards, tp-fill .7s var(--ease) forwards;
  animation-delay:var(--d,0s), calc(var(--d,0s) + .55s);
}

/* ごはんは白く、ナプキンは薄く（ChalkPosterArt.tsx）。
   animation はまとめ書きなので、線を引く指定も一緒に書き直す */
.tp-drawn .tp-d .fill.rice{
  animation:tp-draw 1.15s var(--ease) forwards, tp-rice .7s var(--ease) forwards;
  animation-delay:var(--d,0s), calc(var(--d,0s) + .55s)}
@keyframes tp-rice{to{fill-opacity:.62}}
.tp-drawn .tp-d .fill.napkin{
  animation:tp-draw 1.15s var(--ease) forwards, tp-napkin .7s var(--ease) forwards;
  animation-delay:var(--d,0s), calc(var(--d,0s) + .55s)}
@keyframes tp-napkin{to{fill-opacity:.16}}

/* 矢印ときらめきは細く。主役の絵より目立たせない */
.tp-arrow path{stroke-width:1.6}
.tp-arrow{opacity:.8}
.tp-sp path{stroke-width:1.4}
.tp-sp{opacity:.9}
/* チョークの粉。1単位の水平線を丸い線端で描くと点になる */
.tp-dust{opacity:.6}
.tp-dust path{stroke-width:2.6}

/* 色チョーク。
   path に付けても <svg> に付けても、文字（.tp-lb）に付けても効くよう、
   stroke ではなく color を変える。線は stroke:currentColor なので色がそのまま乗る。

   **この段落は、色を上書きされたくないもの全部より後ろに置くこと。**
   .tp-d も .tp-lb も color を持っていて強さが同じなので、
   前に書くと後ろのほうが勝ってしまう。
   （実際、.tp-lb より前に置いていたときはラベルの色が効かなかった） */
.c-w{color:var(--ck-w)}
.c-y{color:var(--ck-y)}
.c-g{color:var(--ck-g)}
.c-r{color:var(--ck-r)}
.c-o{color:var(--ck-o)}
.c-b{color:var(--ck-b)}
.c-p{color:var(--ck-p)}

@media (prefers-reduced-motion:reduce){
  .tp-root *{animation:none!important}
  .tp-frame,.tp-alg,.tp-hand-sm{opacity:1}
  /* 枠線（.tp-frame）はもう dasharray を使っていないので対象外。
     動きを止めたときに線が消えないよう、残りは描き切った状態にする */
  .tp-d path{stroke-dashoffset:0}
  .tp-d .fill{fill-opacity:.24}
  .tp-d .fill.rice{fill-opacity:.62}
  .tp-d .fill.napkin{fill-opacity:.16}
  /* 動きは止めても、切り替わりの唐突さは残したくないのでフェードだけは残す */
  .tp-app{transition:opacity var(--fade) linear}
  .tp-leaving .tp-app{transform:none}
}
`;
