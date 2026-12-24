
export const CHALK_FLOWER_CSS = `
.fk{
  --fk-blue:#6f9fd8;
  --fk-blue2:#a9caea;
  --fk-green:#79ad63;
  --fk-green2:#a6cd92;
  --fk-w:#f2efe6;
  --fk-peach:#dfa882;
  --fk-yellow:#e8c86a;
  --fk-dark:#5b7fae;

  position:absolute;z-index:1;pointer-events:none;
  width:46%;max-width:200px;height:auto;
  /* 本文より控えめに。主役は予約の一覧なので、飾りが勝たないようにする */
  opacity:.85;
}
/* 右上。中心に花、左と下へ葉が伸びる */
.fk-tr{top:4px;right:2px}
/* 左下。同じ絵を180度回すと、右と上へ葉が伸びる形になる */
.fk-bl{bottom:4px;left:2px;transform:rotate(180deg)}
/* 左上。左右を反転させると、左へ伸びていた枝が右へ向く。
   下向きの枝は position="tl" のとき描かない（お品書きの指定）。 */
.fk-tl{top:4px;left:2px;transform:scaleX(-1)}
.fk-br{bottom:4px;right:2px}

.fk-bq{position:relative;flex:0 0 auto;height:auto;opacity:.9;pointer-events:none}
.fk-bq.is-mirror{transform:scaleX(-1)}
.fk-bq-wide{width:clamp(126px,38vw,176px);aspect-ratio:168 / 92}
.fk-bq-wide.is-mirror{margin-right:-22px}
.fk-bq-wide:not(.is-mirror){margin-left:-22px}
/* 小鳥の左に置く花束 */
.fk-bq-compact{width:clamp(118px,34vw,150px);aspect-ratio:150 / 108}

.fk-rowwrap{display:flex;align-items:flex-end;justify-content:space-between;
  gap:10px;margin:6px 18px 0;pointer-events:none}
.fk-row{position:relative;flex:0 0 auto;width:132px;height:115px;pointer-events:none}
.fk-rowflower{position:relative;flex:1 1 auto;min-width:0;
  width:auto;max-width:none;height:auto;aspect-ratio:300 / 180;
  align-self:center;opacity:.85;pointer-events:none;
  transform:scaleX(-1)}

/* 区切り線（.board-divwrap）の上に置くとき。
   線の左に花、右に鳥。木と小鳥の絵（ChalkScenery）の置き換え。

   **絵の高さぶん、線の上に余白が要る。**
   .board-divwrap の margin-top は木のために 74px 取ってあるが、
   この飾りは 110px ほどあるので、置いた画面側で広げること
   （/confirm と /register の pageCss.ts でやっている）。 */
/* 左の花は横長。枝を線の真ん中まで伸ばすため、
     viewBox を 180→300 に広げたぶん、幅も同じ割合で広げてある
     （34% × 300/180 ≒ 57%）。**花の大きさは変わらない。**
     ここだけ幅を変えると花まで大きくなるので、必ず viewBox と一緒に見ること。 */
.fk-dl{bottom:2px;left:0;width:57%;max-width:220px;transform:scaleX(-1)}
.fk-dr{bottom:2px;right:0;width:32%;max-width:126px}

.fk path{
  fill:none;stroke:currentColor;stroke-width:1.9;
  stroke-linecap:round;stroke-linejoin:round;
  stroke-dasharray:1;stroke-dashoffset:1;
  animation:board-draw 1.3s var(--ease) forwards;
  animation-delay:var(--d,0s);
}
/* 面。チョークで塗りつぶさず、うっすら乗せる。
   線が引かれてから遅れて現れる（先に出ると輪郭の無い色の塊になる）。 */
.fk .fill{
  fill:currentColor;fill-opacity:0;
  animation:board-draw 1.3s var(--ease) forwards, fk-fill .8s var(--ease) forwards;
  animation-delay:var(--d,0s), calc(var(--d,0s) + .6s);
}
@keyframes fk-fill{to{fill-opacity:.32}}

/* 補助線。葉脈や花びらの筋。主線より薄く細く */
.fk .dim{stroke-opacity:.65;stroke-width:1.3}

.fk .c-bl{color:var(--fk-blue)}
.fk .c-bl2{color:var(--fk-blue2)}
.fk .c-gr{color:var(--fk-green)}
.fk .c-gr2{color:var(--fk-green2)}
.fk .c-wh{color:var(--fk-w)}
.fk .c-pk{color:var(--fk-peach)}
.fk .c-ye{color:var(--fk-yellow)}
.fk .c-dk{color:var(--fk-dark)}

@media (prefers-reduced-motion:reduce){
  .fk path{animation:none;stroke-dashoffset:0}
  .fk .fill{animation:none;stroke-dashoffset:0;fill-opacity:.26}
}
`;

/** 花びら1枚ぶん。原点から上へ伸びる形を、角度ぶん回して使う。 */
const PETAL = 'M0,0 C-13,-9 -15,-28 0,-30 C15,-28 13,-9 0,0 Z';

/** 花びらの中の筋 */
const PETAL_VEIN = 'M0,-4 C-2,-12 -2,-20 0,-25';

type FlowerProps = {
  /** 花の中心 */
  x: number;
  y: number;
  /** 1 で花びらの長さ30 */
  scale: number;
  /** 傾き（度）。全部同じ向きだと判子を押したように見える */
  tilt: number;
  /** 描き始めるまでの待ち時間（秒） */
  delay: number;
  /** 薄い水色にするか。手前の花を濃く、奥を薄くして重なりを出す */
  pale?: boolean;
};

/** 青い5弁の花。 */
function Flower({ x, y, scale, tilt, delay, pale }: FlowerProps) {
  const color = pale ? 'c-bl2' : 'c-bl';

  return (
    <g transform={`translate(${x},${y}) scale(${scale}) rotate(${tilt})`}>
      {[0, 72, 144, 216, 288].map((deg, i) => (
        <g key={deg} transform={`rotate(${deg})`}>
          <path
            className={`${color} fill`}
            pathLength="1"
            d={PETAL}
            style={{ ['--d' as string]: `${delay + i * 0.05}s` }}
          />
          <path
            className={`${color} dim`}
            pathLength="1"
            d={PETAL_VEIN}
            style={{ ['--d' as string]: `${delay + i * 0.05 + 0.25}s` }}
          />
        </g>
      ))}

      {/* 花の中心。白い丸と、まわりの小さな点 */}
      <path
        className="c-wh fill"
        pathLength="1"
        d="M0,0 m-6,0 a6,6 0 1,0 12,0 a6,6 0 1,0 -12,0"
        style={{ ['--d' as string]: `${delay + 0.35}s` }}
      />
      <path
        className="c-wh dim"
        pathLength="1"
        d="M-3,-2 h.5 M3,-1 h.5 M0,3 h.5 M-2,2 h.5 M2,3 h.5"
        style={{ ['--d' as string]: `${delay + 0.45}s` }}
      />
    </g>
  );
}

type LeafProps = {
  x: number;
  y: number;
  /** 向き（度）。0 で右向き */
  rot: number;
  /** 1 で長さ24 */
  scale: number;
  delay: number;
  pale?: boolean;
};

function Leaf({ x, y, rot, scale, delay, pale }: LeafProps) {
  const color = pale ? 'c-gr2' : 'c-gr';

  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${scale})`}>
      <path
        className={`${color} fill`}
        pathLength="1"
        d="M0,0 Q11,-9 24,-3 Q12,7 0,0 Z"
        style={{ ['--d' as string]: `${delay}s` }}
      />
      <path
        className={`${color} dim`}
        pathLength="1"
        d="M2,0 Q12,-2 21,-3"
        style={{ ['--d' as string]: `${delay + 0.2}s` }}
      />
    </g>
  );
}

/**
 * 隅に置く花の一かたまり。
 *
 * viewBox の中で「右上に置いたときの向き」で描いてある。
 * 左下は CSS で180度回す（.fk-bl）。
 *
 * 中心の花を (104,60) に置き、そこから左と下へ茎を伸ばして
 * 葉を付け、まわりに小さい花を散らしている。
 */
export function ChalkFlowerCorner({
  position,
}: {
  position: 'tr' | 'bl' | 'tl' | 'dl' | 'rowflower';
}) {
  const sideOnly = position === 'tl' || position === 'dl';

  const wide = position === 'dl' || position === 'rowflower';

  return (
    <svg
      className={`fk fk-${position}`}
      viewBox={wide ? '0 0 300 180' : '0 0 180 180'}
      aria-hidden
      role="presentation"
    >
      {/* 線の真ん中まで伸ばす枝。横長のときだけ。
          もとの枝が終わる x=136 あたりから、さらに左へ続ける。 */}
      {wide && (
        <>
          <path
            className="c-gr dim"
            pathLength="1"
            d="M138,106 Q80,114 18,106"
            style={{ ['--d' as string]: '0.86s' }}
          />
          <Leaf x={126} y={108} rot={196} scale={0.8} delay={0.88} />
          <Leaf x={112} y={111} rot={162} scale={0.7} delay={0.92} pale />
          <Leaf x={98} y={113} rot={200} scale={0.78} delay={0.96} />
          <Leaf x={84} y={114} rot={166} scale={0.68} delay={1.0} pale />
          <Leaf x={70} y={113} rot={198} scale={0.74} delay={1.04} />
          <Leaf x={56} y={112} rot={168} scale={0.64} delay={1.08} pale />
          <Leaf x={42} y={110} rot={202} scale={0.68} delay={1.12} />
          <Leaf x={28} y={108} rot={172} scale={0.56} delay={1.16} pale />
        </>
      )}

      {/* 絵の本体。横長のときは、足した枝ぶん右へずらす */}
      <g transform={wide ? 'translate(120,0)' : undefined}>
      {/* ------------------------------------------------------
          茎。葉はこの線の上に生やす
          ------------------------------------------------------ */}
      <path
        className="c-gr dim"
        pathLength="1"
        d="M96,86 Q60,100 20,104"
        style={{ ['--d' as string]: '0.5s' }}
      />
      {!sideOnly && (
        <>
          <path
            className="c-gr dim"
            pathLength="1"
            d="M110,92 Q116,128 104,166"
            style={{ ['--d' as string]: '0.55s' }}
          />
          <path
            className="c-gr dim"
            pathLength="1"
            d="M84,94 Q62,124 44,150"
            style={{ ['--d' as string]: '0.6s' }}
          />
        </>
      )}

      {/* ------------------------------------------------------
          葉。左へ伸びる枝
          ------------------------------------------------------ */}
      <Leaf x={82} y={90} rot={186} scale={0.95} delay={0.62} />
      <Leaf x={70} y={96} rot={150} scale={0.8} delay={0.66} pale />
      <Leaf x={56} y={99} rot={205} scale={0.9} delay={0.7} />
      <Leaf x={42} y={102} rot={162} scale={0.75} delay={0.74} pale />
      <Leaf x={28} y={104} rot={200} scale={0.85} delay={0.78} />
      <Leaf x={16} y={105} rot={172} scale={0.65} delay={0.82} pale />

      {/* 葉。下へ伸びる枝と、左下へ伸びる枝。
          左上に置くとき（sideOnly）は描かない */}
      {!sideOnly && (
        <>
          <Leaf x={110} y={100} rot={44} scale={0.9} delay={0.7} />
          <Leaf x={113} y={116} rot={118} scale={0.8} delay={0.75} pale />
          <Leaf x={114} y={132} rot={52} scale={0.85} delay={0.8} />
          <Leaf x={110} y={148} rot={124} scale={0.7} delay={0.85} pale />
          <Leaf x={106} y={162} rot={64} scale={0.7} delay={0.9} />

          <Leaf x={78} y={104} rot={116} scale={0.8} delay={0.78} pale />
          <Leaf x={66} y={122} rot={168} scale={0.75} delay={0.84} />
          <Leaf x={56} y={138} rot={112} scale={0.7} delay={0.9} pale />
          <Leaf x={46} y={152} rot={160} scale={0.6} delay={0.96} />
        </>
      )}

      {/* ------------------------------------------------------
          花。中心の大きいものから先に描く
          ------------------------------------------------------ */}
      <Flower x={104} y={60} scale={1} tilt={-8} delay={0.1} />
      <Flower x={54} y={44} scale={0.62} tilt={22} delay={0.3} pale />
      <Flower x={140} y={96} scale={0.55} tilt={-30} delay={0.38} pale />
      <Flower x={78} y={118} scale={0.48} tilt={14} delay={0.46} />
      <Flower x={148} y={38} scale={0.4} tilt={40} delay={0.52} pale />

      <path
        className="c-wh dim"
        pathLength="1"
        d="M34,64 h1 M22,80 h1 M50,26 h1 M92,14 h1 M126,20 h1 M162,66 h1
           M158,120 h1 M136,150 h1 M88,148 h1 M64,166 h1 M14,128 h1 M40,120 h1"
        style={{ ['--d' as string]: '1s', strokeWidth: 2.6 }}
      />
      </g>
    </svg>
  );
}
