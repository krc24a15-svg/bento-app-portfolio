// 黒板デザインの共通CSS。
//
// bento-design/template/p1.html を土台にしたもので、
// 黒板の下地・チョークの質感・見出し・区切り線・ボタンをまとめてある。
//
// 使い方：
//   <div className={`board ${caveat.variable} ${yomogi.variable} ${zenKaku.variable}`}>
//     <style dangerouslySetInnerHTML={{ __html: BOARD_CSS + PAGE_CSS }} />
//     <div className="board-app"> ... </div>
//   </div>
//
// 画面ごとの差分は各ページ側のCSSで足す。

export const WOOD_FRAME = `
  border:var(--wood,13px) solid transparent;
  border-radius:5px;
  background:
    /* --- 黒板（padding-box。枠より内側だけ） --- */
    radial-gradient(120% 60% at 20% 0%,rgba(255,255,255,.055),transparent 60%) padding-box,
    radial-gradient(90% 50% at 85% 40%,rgba(255,255,255,.04),transparent 60%) padding-box,
    linear-gradient(170deg,var(--board),var(--board2)) padding-box,
    /* --- 枠（border-box。上の層に隠れて枠の部分にだけ出る） --- */
    linear-gradient(150deg,
      rgba(255,255,255,.26) 0%,
      rgba(255,255,255,.07) 30%,
      rgba(0,0,0,.16) 64%,
      rgba(0,0,0,.42) 100%) border-box,
    /* 板の色そのものを濃くする層。
       元の写真は明るい蜂蜜色で、枠を太くしたら面積が増えて白っぽく浮いた。
       上の明暗（光の当たり方）だけで暗くすると灰色に寄って木に見えなくなるので、
       焦茶を薄く重ねて「濃い木」に寄せる。
       色を変えたいのはここ1行。濃さは透明度で決める。 */
    linear-gradient(0deg,rgba(58,32,12,.24),rgba(58,32,12,.24)) border-box,
    /* 上下は横板、左右は縦板。角では横板が上に来る */
    url('/images/wood-plank-h.jpg') top left / auto 96px repeat-x border-box,
    url('/images/wood-plank-h.jpg') bottom left / auto 96px repeat-x border-box,
    url('/images/wood-plank.jpg') left top / 96px auto repeat-y border-box,
    url('/images/wood-plank.jpg') right top / 96px auto repeat-y border-box;
  box-shadow:
    /* 枠と黒板の境目。ここをはっきりさせると枠が手前に出る */
    inset 0 0 0 2px rgba(0,0,0,.85),
    /* 枠が黒板へ落とす影。上を濃くして、枠がせり出しているように見せる */
    inset 0 12px 24px rgba(0,0,0,.85),
    inset 0 -7px 18px rgba(0,0,0,.6),
    inset 9px 0 20px rgba(0,0,0,.5),
    inset -9px 0 20px rgba(0,0,0,.5),
    /* 枠そのものの厚みの影（外側） */
    0 8px 26px rgba(0,0,0,.6);
`;

export const BOARD_CSS = `
.board{
  --board:#1c1d1f; --board2:#131415; --board-outer:#0a0b0b; --chalk:#f2efe6;
  --chalk-dim:rgba(242,239,230,.74); --chalk-faint:rgba(242,239,230,.24);
  --accent:#e8c86a; --accent2:#8fbf7a; --warn:#e08a7a;
  --frame:480px; --ease:cubic-bezier(.22,.9,.28,1);
  --wood:18px;
  /* 書体の組み合わせ。
     --hand は欧文の手書き（Caveat）。日本語の字を持たないので、
     「8/5 (水)」のような混じった文字が化けないよう和文の手書きを後ろに足す。
     --gothic は品名など読ませる日本語。書体名も直接書いて取りこぼしを防ぐ。 */
  --hand:var(--font-hand),"Caveat",var(--font-jp),"Yomogi",cursive;
  --gothic:var(--font-gothic),"Zen Kaku Gothic New","Hiragino Kaku Gothic ProN",sans-serif;
  /* 手書きの和文（Yomogi）。飾りとして使う場所にだけ明示的に指定する。
     本文には使わないこと——下の font-family の項を参照。 */
  --jp-hand:var(--font-jp),"Yomogi",cursive;
  position:fixed; inset:0; overflow-y:auto; overflow-x:hidden;
  background:var(--board-outer); color:var(--chalk);
  /* align-items を stretch のままにすると .board-app の高さが画面の高さに固定され、
     中身がそれより長いときに黒板の下地が途中で切れる。
     flex-start にして、高さは中身なりに伸ばす（最低でも画面の高さ）。 */
  display:flex; justify-content:center; align-items:flex-start;
  font-family:var(--hand);
  font-size:16px; line-height:1.8;
  /* 太字の代わり。0.4px より濃くすると小さい字がつぶれる */
  text-shadow:0 0 .65px currentColor;
}
.board *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
.board-hand{font-family:var(--hand)}
/* 品名など「読ませる日本語」用のゴシック（Zen Kaku Gothic New）。
   端末まかせにすると Windows で Yu Gothic になり字面が変わるので、書体を固定する。 */
.board-gothic{font-family:var(--gothic)}

/* 黒板の木枠。実体は WOOD_FRAME（このファイル上部）にまとめてある。
   スプラッシュ（/）と注文完了の画面でも同じものを使う。 */
.board-app{
  width:100%;max-width:var(--frame);min-height:100%;position:relative;
  ${WOOD_FRAME}
}
/* チョーク粉のざらつき */
.board-app::before{
  content:"";position:absolute;inset:0;pointer-events:none;z-index:60;
  opacity:.30;mix-blend-mode:overlay;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='4'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E");
}
/* 拭き跡 */
.board-app::after{
  content:"";position:absolute;inset:0;pointer-events:none;z-index:0;opacity:.5;
  background:
    radial-gradient(60% 12% at 30% 22%,rgba(255,255,255,.05),transparent 70%),
    radial-gradient(50% 10% at 70% 58%,rgba(255,255,255,.045),transparent 70%),
    radial-gradient(70% 9% at 40% 88%,rgba(255,255,255,.04),transparent 70%);
}

@keyframes board-draw{to{stroke-dashoffset:0}}

/* ヘッダー */
/* 上の余白はノッチぶんを足すこと。
   viewport-fit=cover にしたので、画面のいちばん上＝ノッチの中になる。 */
.board-head{position:relative;z-index:20;display:flex;align-items:center;gap:10px;
  padding:calc(16px + env(safe-area-inset-top)) 20px 4px}
.board-logo{flex:1;line-height:1}
.board-logo .n{font-family:var(--hand);font-size:27px;font-weight:700;letter-spacing:.5px}
.board-logo .s{display:block;font-size:10px;letter-spacing:.3em;color:var(--chalk-dim)}
/* 戻るボタンを右端へ。
   以前は .board-logo{flex:1} が押していたが、そのロゴを消したのでボタン側で寄せる。
   ロゴが有っても無くても右に付く。 */
.board-ic{margin-left:auto;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;flex:0 0 40px;
  border:1.5px solid var(--chalk-faint);background:transparent;color:var(--chalk-dim);
  cursor:pointer;font-size:18px;line-height:1;transition:.3s var(--ease)}
.board-ic:active{transform:scale(.9);background:rgba(242,239,230,.08);color:var(--chalk)}
.board-back{display:inline-flex;align-items:center;gap:6px;flex:0 0 auto;
  min-height:46px;padding:0 18px 0 14px;border-radius:100px;
  border:1.6px solid rgba(242,239,230,.5);background:#303134;color:var(--chalk);
  font-family:var(--gothic);font-size:15.5px;font-weight:700;letter-spacing:.04em;
  cursor:pointer;white-space:nowrap;transition:.3s var(--ease)}
.board-back .ar{font-size:22px;line-height:1;margin-top:-2px}
.board-help{margin-left:auto;display:inline-flex;align-items:center;justify-content:center;
  flex:0 0 auto;width:46px;height:46px;border-radius:50%;
  border:1.6px solid rgba(242,239,230,.5);background:#303134;color:var(--chalk);
  font-family:var(--gothic);font-size:20px;font-weight:700;text-decoration:none;
  transition:.3s var(--ease)}
.board-help:active{transform:scale(.94);background:#3a3b3f}
.board-back ~ .board-help,
.board-back ~ .board-lang{margin-left:auto}
/* 「？」と言語の切り替えが並ぶときは、2つ目は右端寄せを打ち消して間隔だけ空ける */
.board-back ~ .board-help ~ .board-lang,
.board-back ~ .board-lang ~ .board-help{margin-left:8px}
.board-back:active{transform:scale(.94);background:#3a3b3f}

.board-lang{display:inline-flex;align-items:center;justify-content:center;
  flex:0 0 auto;height:46px;padding:0 15px;border-radius:100px;
  border:1.6px solid rgba(242,239,230,.5);background:#303134;color:var(--chalk);
  font-family:var(--gothic);font-size:14px;font-weight:700;letter-spacing:.02em;
  cursor:pointer;white-space:nowrap;transition:.3s var(--ease)}
.board-lang:active{transform:scale(.94);background:#3a3b3f}


/* 見出しと区切り線 */
.board-sech{display:flex;align-items:baseline;gap:10px}
.board-sech h2{font-family:var(--hand);font-size:34px;font-weight:700;line-height:1}
/* 「おしながき」など、大見出しの横に小さく添える字。
   手書き（Yomogi）だとこの大きさでは字がつぶれて読めないため、
   ここだけゴシックに固定する（大見出し h2 は手書きのまま）。 */
.board-sech span{font-family:var(--gothic);
  font-size:11px;letter-spacing:.26em;color:var(--chalk-dim)}
.board-divwrap{position:relative;margin-top:26px}
.board-div{display:block;width:100%;height:10px;margin:0 0 14px}
.board-div path{fill:none;stroke:var(--chalk-faint);stroke-width:1.6;stroke-linecap:round;
  stroke-dasharray:500;stroke-dashoffset:500;animation:board-draw 1.2s .2s var(--ease) forwards}

/* 下端に固定するボタン */
/* 後ろの写真が透けると枠線が読み取れなくなるので、下側はほぼ不透明にする */
/* 左右の木枠を覆わないこと。
   position:fixed の幅は「画面の幅」であって黒板の幅ではないので、
   left:0;right:0;width:100% と書くと、画面が --frame より狭い端末
   （＝スマホのほぼ全部）で木枠の左右まで帯が乗ってしまう。
   max-width も画面幅より広ければ効かないので歯止めにならない。

   そこで枠の太さぶんを「透明なボーダー」として持たせ、
   background-clip:padding-box で下地をその内側だけに塗る。
   こうすると画面幅がいくつでも木枠が出たままになる。
   ※ background-clip は background より後ろに書くこと。
     まとめ書きの background は background-clip を初期値に戻すため。

   下端は bottom:0。--wood ぶん浮かせていた時期があったが、
   黒板は画面より縦に長くて枠の下辺は画面外にあるため、
   浮かせても木枠は出てこず、ただの黒い帯が残るだけだった。 */
/* z-index は .board-app::before（チョーク粉の膜。z-index:60）より上にすること。
   45 のままだと、画面に固定したボタンの上に膜が乗る。 */
.board-ctawrap{position:relative;z-index:70;
  width:100%;max-width:var(--frame);margin:0 auto;
  /* 下は指を置く余白。42px は空きすぎで「謎の空間」に見えていた */
  padding:16px calc(20px + var(--wood)) calc(20px + env(safe-area-inset-bottom));
  background:none;box-shadow:none}

/* 画面の下に貼り付ける版。モーダルの中と、じぶんの予約で使う */
.board-ctawrap.is-fixed{position:fixed;left:50%;transform:translateX(-50%);bottom:0;
  /* 箱の余白部分は押せないようにし、後ろの画面（お品書きのサムネイルなど）を触れるようにする */
  pointer-events:none}
.board-ctawrap.is-fixed>*{pointer-events:auto}
.board-ctawrap .board-cta{
  border-radius:8px;padding:16px;
  font-family:var(--gothic);font-size:19px;font-weight:900;letter-spacing:.14em;
  color:#3b2311;
  background:
    /* 光の当たり方。上を明るく下を暗くして、板の厚みを出す */
    linear-gradient(180deg,rgba(255,244,222,.26) 0%,rgba(255,244,222,.06) 42%,rgba(40,20,6,.2) 100%),
    /* 板の色を少しだけ濃くする（木枠と同じ考え方。WOOD_FRAME の焦茶の層） */
    linear-gradient(0deg,rgba(58,32,12,.12),rgba(58,32,12,.12)),
    url('/images/wood-plank-h.jpg') center / auto 180% repeat-x;
  text-shadow:
    0 -1px 0 rgba(30,14,2,.55),
    0 1px 0 rgba(255,236,205,.6);
  box-shadow:
    inset 0 1px 0 rgba(255,246,228,.45),
    inset 0 -2px 0 rgba(40,20,6,.28),
    /* 板の側面。押すと沈んで見えるように、下にだけ厚みを付ける */
    0 4px 0 #5b3a1d,
    0 9px 20px rgba(0,0,0,.55)}
.board-ctawrap .board-cta .box{display:none}
.board-ctawrap .board-cta:active{transform:translateY(3px);
  box-shadow:inset 0 1px 0 rgba(255,246,228,.35),inset 0 -2px 0 rgba(40,20,6,.28),
    0 1px 0 #5b3a1d,0 4px 10px rgba(0,0,0,.5)}
/* 押せないとき。板の色を沈め、彫った文字も薄くする */
.board-ctawrap .board-cta.is-off{filter:saturate(.45) brightness(.62);color:#3b2311}
.board-cta{display:block;width:100%;padding:15px;background:transparent;color:var(--chalk);
  font-family:var(--hand);font-size:19px;font-weight:700;letter-spacing:.1em;text-align:center;
  border:0;cursor:pointer;position:relative;z-index:0;line-height:1.35;
  /* 1つ目は太さの補い、2つ目は写真の上でも読めるようにする影 */
  text-shadow:0 0 .5px currentColor,0 2px 10px rgba(0,0,0,.65)}
.board-cta .box{position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}
.board-cta .box rect{fill:rgba(27,28,30,.62);stroke:var(--chalk);stroke-width:1.8;
  stroke-dasharray:760;stroke-dashoffset:760;rx:4;animation:board-draw 1.4s .5s var(--ease) forwards}
.board-cta:active{transform:scale(.97)}
.board-cta .lb{display:block;font-size:10.5px;letter-spacing:.3em;color:var(--chalk-dim);
  margin-bottom:3px;text-shadow:none}
/* 押せないとき。全体を薄くすると枠まで消えてしまうので、文字と線の色だけ落とす */
.board-cta.is-off{pointer-events:none;color:var(--chalk-dim)}
.board-cta.is-off .box rect{stroke:var(--chalk-faint)}
/* 副ボタン。左右を 4px（約1mm）狭く、枠線を細くして主従を付ける。
   文字はチョークの白のまま。色を変えると押せないもののように見えるため。 */
.board-cta-sub{width:calc(100% - 8px);margin:8px auto 0;padding:14px;font-size:17px;
  font-weight:700;color:var(--chalk)}
.board-cta-sub .box rect{stroke:var(--chalk);stroke-width:1.2;stroke-opacity:.55;
  fill:rgba(27,28,30,.45);animation-delay:.75s}
.board-cta-sub:active .box rect{stroke-opacity:.9}

/* 一覧の1行（p1 の .item と同じ作り） */
.board-item{display:flex;gap:14px;align-items:center;padding:15px 0;width:100%;
  border-bottom:1px dashed var(--chalk-faint);background:transparent;border-left:0;border-right:0;
  border-top:0;color:inherit;font-family:inherit;text-align:left;cursor:pointer;
  transition:.3s var(--ease)}
.board-item:last-of-type{border-bottom:0}
.board-item:active{transform:translateX(4px)}
.board-item .ph{flex:0 0 84px;width:84px;height:84px;border-radius:50%;overflow:hidden;
  position:relative;background:#fff;box-shadow:0 0 0 1.4px rgba(242,239,230,.25)}
.board-item .ph img{width:100%;height:100%;object-fit:cover;transition:transform .9s var(--ease)}
.board-item:active .ph img{transform:scale(1.1)}
.board-item .body{flex:1;min-width:0}

@media (prefers-reduced-motion:reduce){
  .board *{animation:none!important;transition-duration:.01ms!important}
  .board-div path,.board-bird path,.board-tree path,.board-leaf path,
  .board-cta .box rect{stroke-dashoffset:0}
}
`;
