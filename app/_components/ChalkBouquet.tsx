
type Props = {
  variant: 'wide' | 'compact';
  /** 左側に置くときは左右を反転させる */
  mirrored?: boolean;
};

/** とがった葉。r は向き（度） */
function Leaf({
  x,
  y,
  r,
  s = 1,
  tone = 'c-gr',
  delay = 0,
}: {
  x: number;
  y: number;
  r: number;
  s?: number;
  tone?: string;
  delay?: number;
}) {
  return (
    <g transform={`translate(${x},${y}) rotate(${r}) scale(${s})`}>
      <path
        className={`${tone} fill`}
        pathLength="1"
        style={{ ['--d' as string]: `${delay}s` }}
        d="M0,0 C9,-7 24,-8 33,-1 C24,6 9,7 0,0 Z"
      />
      <path
        className="c-gr2 dim"
        pathLength="1"
        style={{ ['--d' as string]: `${delay + 0.04}s` }}
        d="M3,0 C12,0 24,-1 31,-1"
      />
    </g>
  );
}

/** バラ。外側を花びらの波で囲い、中心をうずで巻く。
    塗りつぶした円にすると灰色の円盤に見えるので、輪郭は波線だけにする。 */
function Rose({ x, y, s = 1, delay = 0 }: { x: number; y: number; s?: number; delay?: number }) {
  const d = (n: number) => ({ ['--d' as string]: `${delay + n}s` });

  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {/* 外周。6枚の花びらの波。塗らずに線だけ */}
      <path
        className="c-wh"
        pathLength="1"
        style={d(0)}
        d="M0,-18 C7,-20 14,-15 15,-8 C21,-6 21,3 16,8 C17,15 10,20 3,18
           C-2,22 -11,19 -13,12 C-20,11 -22,2 -17,-4 C-18,-12 -11,-19 -4,-17 Z"
      />
      {/* 内側の花びら。外から内へ3枚 */}
      <path className="c-wh" pathLength="1" style={d(0.06)} d="M-12,-5 C-7,-12 6,-13 11,-6" />
      <path className="c-wh" pathLength="1" style={d(0.1)} d="M-13,4 C-9,-3 9,-4 13,3" />
      <path className="c-wh" pathLength="1" style={d(0.14)} d="M-9,11 C-5,5 6,5 10,11" />
      {/* 中心のうず */}
      <path className="c-wh" pathLength="1" style={d(0.18)} d="M-7,2 C-8,-4 -1,-8 4,-5 C8,-2 6,4 1,5 C-2,5 -3,2 -1,0" />
      {/* 下側だけ薄い影。立体を出しすぎない */}
      <path className="c-dk dim" pathLength="1" style={d(0.2)} d="M-14,8 C-10,14 -4,17 2,17" />
    </g>
  );
}

/** 青い小花。花びら5枚と黄色い芯 */
function BlueFlower({
  x,
  y,
  s = 1,
  delay = 0,
}: {
  x: number;
  y: number;
  s?: number;
  delay?: number;
}) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {[0, 72, 144, 216, 288].map((a, i) => (
        <path
          key={a}
          className={i % 2 === 0 ? 'c-bl2 fill' : 'c-bl fill'}
          pathLength="1"
          style={{ ['--d' as string]: `${delay + i * 0.02}s` }}
          transform={`rotate(${a})`}
          d="M0,-2 C5,-10 11,-9 11,-3 C11,2 5,5 0,2 Z"
        />
      ))}
      <path
        className="c-ye fill"
        pathLength="1"
        style={{ ['--d' as string]: `${delay + 0.12}s` }}
        d="M0,0 m-3,0 a3,3 0 1,0 6,0 a3,3 0 1,0 -6,0"
      />
    </g>
  );
}

/** つぼみ */
function Bud({ x, y, r, s = 1, delay = 0 }: { x: number; y: number; r: number; s?: number; delay?: number }) {
  return (
    <g transform={`translate(${x},${y}) rotate(${r}) scale(${s})`}>
      <path
        className="c-wh fill"
        pathLength="1"
        style={{ ['--d' as string]: `${delay}s` }}
        d="M0,0 C-5,-4 -5,-13 0,-17 C5,-13 5,-4 0,0 Z"
      />
      <path
        className="c-gr fill"
        pathLength="1"
        style={{ ['--d' as string]: `${delay + 0.05}s` }}
        d="M0,0 C-4,-1 -6,-5 -5,-8 C-2,-6 0,-3 0,0 Z"
      />
      <path
        className="c-gr"
        pathLength="1"
        style={{ ['--d' as string]: `${delay + 0.08}s` }}
        d="M0,0 L0,9"
      />
    </g>
  );
}

export function ChalkBouquet({ variant, mirrored = false }: Props) {
  const wide = variant === 'wide';

  return (
    <svg
      className={`fk fk-bq fk-bq-${variant}${mirrored ? ' is-mirror' : ''}`}
      viewBox={wide ? '0 0 168 92' : '0 0 150 108'}
      aria-hidden
      role="presentation"
    >
      {wide ? (
        <>
          {/* 外側（画面の端寄り）に主役を置き、葉を内側（文字のほう）へ流す */}
          <Leaf x={120} y={30} r={-38} s={1.05} tone="c-gr" delay={0} />
          <Leaf x={126} y={46} r={-8} s={1.15} tone="c-gr2" delay={0.05} />
          <Leaf x={118} y={60} r={24} s={1} tone="c-gr" delay={0.1} />
          <Leaf x={96} y={22} r={-62} s={0.85} tone="c-gr2" delay={0.15} />
          <Leaf x={74} y={54} r={14} s={0.9} tone="c-gr" delay={0.2} />
          <Leaf x={52} y={44} r={-16} s={0.78} tone="c-gr2" delay={0.25} />

          <Rose x={132} y={44} s={1.15} delay={0.1} />
          <Bud x={104} y={70} r={-18} s={0.9} delay={0.3} />

          <BlueFlower x={96} y={52} s={1} delay={0.28} />
          <BlueFlower x={70} y={32} s={0.8} delay={0.34} />
          <BlueFlower x={40} y={56} s={0.62} delay={0.4} />

          {/* チョーク粉 */}
          <path
            className="c-wh dim"
            pathLength="1"
            style={{ ['--d' as string]: '0.46s' }}
            d="M24,40 l0,.1 M34,30 l0,.1 M56,24 l0,.1 M62,70 l0,.1 M86,74 l0,.1"
          />
        </>
      ) : (
        <>
          {/* 小鳥の左。縦に少し積む */}
          <Leaf x={48} y={34} r={-52} s={1} tone="c-gr" delay={0} />
          <Leaf x={40} y={52} r={-12} s={1.1} tone="c-gr2" delay={0.05} />
          <Leaf x={46} y={70} r={30} s={0.95} tone="c-gr" delay={0.1} />
          <Leaf x={82} y={40} r={-24} s={0.9} tone="c-gr2" delay={0.15} />
          <Leaf x={86} y={66} r={18} s={0.82} tone="c-gr" delay={0.2} />

          <Rose x={64} y={50} s={1.05} delay={0.1} />
          <Bud x={96} y={34} r={22} s={0.85} delay={0.3} />

          <BlueFlower x={96} y={58} s={0.95} delay={0.28} />
          <BlueFlower x={34} y={84} s={0.72} delay={0.34} />

          <path
            className="c-wh dim"
            pathLength="1"
            style={{ ['--d' as string]: '0.42s' }}
            d="M18,46 l0,.1 M26,66 l0,.1 M112,48 l0,.1 M108,80 l0,.1"
          />
        </>
      )}
    </svg>
  );
}
