
import type { CSSProperties, ReactNode } from 'react';

type Art = {
  /** 置き場所と大きさ（SplashHero.tsx の at() で作る） */
  style: CSSProperties;
  /** チョークで描き始めるまでの待ち時間（秒） */
  delay: number;
};

/** 絵の外側。質感のフィルタと待ち時間をまとめて付ける */
function ChalkSvg({ style, delay, viewBox, children }: Art & { viewBox: string; children: ReactNode }) {
  return (
    <svg className="tp-d" style={style} viewBox={viewBox} aria-hidden>
      <g style={{ ['--d' as string]: `${delay}s` }} filter="url(#tp-chalk)">
        {children}
      </g>
    </svg>
  );
}

/** 弁当の黒い容器。角の丸い二重線と、右下の影のハッチング */
function Tray({ w, h, tone = 'c-w' }: { w: number; h: number; tone?: string }) {
  const r = 8;
  return (
    <>
      <path
        className={tone}
        pathLength="1"
        d={`M${4 + r},4 H${w - 4 - r} Q${w - 4},4 ${w - 4},${4 + r} V${h - 4 - r} Q${w - 4},${h - 4} ${w - 4 - r},${h - 4} H${4 + r} Q4,${h - 4} 4,${h - 4 - r} V${4 + r} Q4,4 ${4 + r},4 Z`}
      />
      <path
        className={`${tone} dim`}
        pathLength="1"
        d={`M${10 + r},10 H${w - 10 - r} Q${w - 10},10 ${w - 10},${10 + r} V${h - 10 - r} Q${w - 10},${h - 10} ${w - 10 - r},${h - 10} H${10 + r} Q10,${h - 10} 10,${h - 10 - r} V${10 + r} Q10,10 ${10 + r},10 Z`}
      />
      <path
        className={`${tone} dim`}
        pathLength="1"
        d={`M${w - 2},${h - 26} l4,4 M${w - 2},${h - 14} l4,4 M${w - 20},${h} l4,4 M${w - 36},${h} l4,4 M${w - 52},${h} l4,4`}
      />
    </>
  );
}

/**
 * ごはん。四角く塗ると灰色の板に見えるので（最初の版で起きた）、
 * ふちを小さな山でふくらませて、ごはん粒のかたまりに見せる。
 * 塗りも他より白く（splashPageCss.ts の .rice）。
 */
function Rice({ x, y, w, h, sesame }: { x: number; y: number; w: number; h: number; sesame: string }) {
  const bump = 5;
  const edge = (from: [number, number], to: [number, number], out: [number, number]) => {
    const n = Math.max(2, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 9));
    let d = '';
    for (let i = 1; i <= n; i++) {
      const px = from[0] + ((to[0] - from[0]) * i) / n;
      const py = from[1] + ((to[1] - from[1]) * i) / n;
      const mx = from[0] + ((to[0] - from[0]) * (i - 0.5)) / n + out[0] * bump;
      const my = from[1] + ((to[1] - from[1]) * (i - 0.5)) / n + out[1] * bump;
      d += ` Q${mx.toFixed(1)},${my.toFixed(1)} ${px.toFixed(1)},${py.toFixed(1)}`;
    }
    return d;
  };
  const i = 3;
  const d =
    `M${x + i},${y + i}` +
    edge([x + i, y + i], [x + w - i, y + i], [0, -1]) +
    edge([x + w - i, y + i], [x + w - i, y + h - i], [1, 0]) +
    edge([x + w - i, y + h - i], [x + i, y + h - i], [0, 1]) +
    edge([x + i, y + h - i], [x + i, y + i], [-1, 0]) +
    ' Z';
  return (
    <>
      <path className="c-w fill rice" pathLength="1" d={d} />
      <path className="c-w dim" pathLength="1" d={sesame} />
    </>
  );
}

export function ChalkSwirls(props: Art) {
  return (
    <ChalkSvg {...props} viewBox="0 0 440 230">
      {/* 左上の小さな巻き */}
      <path className="c-w" pathLength="1" d="M92,12 q-16,-8 -24,2 q-6,12 8,14 q12,0 8,-10" />
      {/* 左の大きな輪。BENTO の左をまわる */}
      <path className="c-w" pathLength="1" d="M76,34 q-44,6 -56,32 q-8,22 12,24 q20,0 16,-18 q-4,-12 -18,-6" />
      {/* BENTO の下を右へ抜ける線と、右端の巻き */}
      <path
        className="c-w"
        pathLength="1"
        d="M40,104 q70,14 150,6 q96,-10 190,0 q30,4 34,-16 q2,-18 -16,-17 q-13,2 -9,15"
      />
      {/* 右上の波 */}
      <path className="c-w dim" pathLength="1" d="M300,30 q30,-14 60,-4 q22,8 44,-2" />
      {/* DIRECT の下の長い飾り。左の輪 → 中ほどの輪 → 右へ */}
      <path
        className="c-w"
        pathLength="1"
        d="M40,156 q-16,-14 -2,-26 q18,-8 22,10 q6,32 62,42 q44,8 66,-6 q9,-9 0,-15 q-11,-4 -13,9 q2,22 44,20 q104,-4 196,-24"
      />
      <path className="c-w" pathLength="1" d="M392,204 q26,-6 30,11 q2,15 -15,13 q-11,-4 -5,-13" />
      <path className="c-w dim" pathLength="1" d="M150,196 q110,12 236,-10" />
    </ChalkSvg>
  );
}

/** ハンバーグ弁当の下に敷いた緑のナプキン */
export function ChalkNapkin(props: Art) {
  return (
    <ChalkSvg {...props} viewBox="0 0 160 110">
      <path className="c-g fill napkin" pathLength="1" d="M10,22 L148,8 L154,94 L16,106 Z" />
      <path className="c-g dim" pathLength="1" d="M14,56 L150,44" />
    </ChalkSvg>
  );
}

/** ハンバーグ弁当（左上） */
export function ChalkBentoHamburg(props: Art) {
  return (
    <ChalkSvg {...props} viewBox="0 0 120 84">
      <Tray w={120} h={84} />
      <path className="c-w" pathLength="1" d="M64,12 V72" />
      {/* レタス */}
      <path className="c-g fill" pathLength="1" d="M16,24 q4,-10 12,-6 q6,-8 12,-2 q8,-2 6,6 q-10,6 -30,2 Z" />
      {/* ハンバーグとソース */}
      <path className="c-o fill" pathLength="1" d="M18,40 q2,-14 18,-14 q18,0 20,14 q0,16 -20,16 q-18,0 -18,-16 Z" />
      <path className="c-r dim" pathLength="1" d="M24,36 q8,-6 20,-2 M22,44 q12,4 26,-2" />
      {/* ポテト */}
      <path className="c-y fill" pathLength="1" d="M34,60 l18,-6 l4,6 l-18,10 Z" />
      <path className="c-y fill" pathLength="1" d="M46,66 l12,-10 l4,4 l-10,12 Z" />
      {/* ポテトサラダ */}
      <path className="c-w fill" pathLength="1" d="M52,18 q4,-6 10,-2 q4,6 -2,8 q-8,2 -8,-6 Z" />
      <Rice x={68} y={14} w={40} h={58} sesame="M76,26 h1 M92,22 h1 M84,38 h1 M100,34 h1 M78,54 h1 M96,50 h1 M88,62 h1" />
    </ChalkSvg>
  );
}

/** 野菜スティックとミニトマト（ナプキンの下） */
export function ChalkVeggies(props: Art) {
  return (
    <ChalkSvg {...props} viewBox="0 0 60 70">
      <path className="c-g fill" pathLength="1" d="M8,6 l6,-2 l10,40 l-6,2 Z" />
      <path className="c-o fill" pathLength="1" d="M34,8 l6,1 l-4,38 l-6,-1 Z" />
      <path className="c-o fill" pathLength="1" d="M44,16 l6,2 l-10,32 l-5,-2 Z" />
      <path className="c-r fill" pathLength="1" d="M28,40 m-8,0 a8,8 0 1,0 16,0 a8,8 0 1,0 -16,0" />
      <path className="c-g" pathLength="1" d="M28,32 l-3,-3 M28,32 l3,-3" />
      <path className="c-g fill" pathLength="1" d="M20,60 m-6,0 a6,5 0 1,0 12,0 a6,5 0 1,0 -12,0" />
      <path className="c-g fill" pathLength="1" d="M40,62 m-6,0 a6,5 0 1,0 12,0 a6,5 0 1,0 -12,0" />
    </ChalkSvg>
  );
}

/** GOOD LUNCH ! の下の斜めの線 */
export function ChalkUnderline(props: Art) {
  return (
    <ChalkSvg {...props} viewBox="0 0 120 30">
      <path className="c-w" pathLength="1" d="M4,24 q54,-6 112,-18" />
    </ChalkSvg>
  );
}

/** 真ん中の弁当のまわりの放射線 */
export function ChalkRays(props: Art) {
  const angles = [-150, -125, -100, -80, -55, -30, 0, 180, 150, 125, 55, 30];
  const d = angles
    .map((a) => {
      const t = (a * Math.PI) / 180;
      const r1 = 62;
      const r2 = a % 50 === 0 ? 72 : 78;
      return `M${(80 + Math.cos(t) * r1).toFixed(1)},${(80 + Math.sin(t) * r1).toFixed(1)} L${(80 + Math.cos(t) * r2).toFixed(1)},${(80 + Math.sin(t) * r2).toFixed(1)}`;
    })
    .join(' ');
  return (
    <ChalkSvg {...props} viewBox="0 0 160 160">
      <path className="c-w" pathLength="1" d={d} />
    </ChalkSvg>
  );
}

/** かつ丼（真ん中の四角い容器） */
export function ChalkBentoKatsu(props: Art) {
  return (
    <ChalkSvg {...props} viewBox="0 0 100 100">
      <path className="c-w" pathLength="1" d="M6,6 H94 V94 H6 Z" />
      <path className="c-w dim" pathLength="1" d="M13,13 H87 V87 H13 Z" />
      <path className="c-w dim" pathLength="1" d="M6,6 L13,13 M94,6 L87,13 M94,94 L87,87 M6,94 L13,87" />
      {/* 玉子 */}
      <path className="c-y fill" pathLength="1" d="M18,34 q10,-18 34,-16 q30,0 32,20 q4,30 -20,40 q-30,8 -44,-10 q-8,-16 -2,-34 Z" />
      {/* かつ。切れ目を入れる */}
      <path className="c-o fill" pathLength="1" d="M22,38 q26,-14 56,-6 q6,20 -4,36 q-28,10 -50,0 q-8,-14 -2,-30 Z" />
      <path className="c-o dim" pathLength="1" d="M38,32 l-6,40 M52,30 l-4,42 M66,31 l-2,40" />
      {/* 三つ葉とたくあん */}
      <path className="c-g" pathLength="1" d="M58,76 q6,-6 12,-2 M62,72 q2,6 8,8" />
      <path className="c-y" pathLength="1" d="M28,78 l10,6 M32,74 l10,6" />
    </ChalkSvg>
  );
}

/** からあげ弁当（右上） */
export function ChalkBentoKaraage(props: Art) {
  return (
    <ChalkSvg {...props} viewBox="0 0 100 70">
      <Tray w={100} h={70} />
      <path className="c-w" pathLength="1" d="M54,10 V60" />
      <path className="c-o fill" pathLength="1" d="M16,22 q6,-8 14,-2 q8,0 6,8 q-2,8 -12,6 q-10,-2 -8,-12 Z" />
      <path className="c-o fill" pathLength="1" d="M34,26 q8,-6 14,2 q4,8 -4,12 q-10,2 -12,-6 q-2,-4 2,-8 Z" />
      <path className="c-o fill" pathLength="1" d="M18,42 q8,-6 16,0 q4,10 -6,12 q-12,0 -10,-12 Z" />
      <path className="c-o dim" pathLength="1" d="M36,50 q4,-4 8,0 q4,4 8,0" />
      <path className="c-w fill" pathLength="1" d="M42,14 q4,-5 9,-1 q3,5 -2,7 q-7,1 -7,-6 Z" />
      <Rice x={58} y={14} w={30} h={44} sesame="M64,24 h1 M78,22 h1 M70,34 h1 M84,36 h1 M66,48 h1 M80,50 h1" />
      <path className="c-y" pathLength="1" d="M76,44 l8,6 M72,48 l8,6" />
    </ChalkSvg>
  );
}

/** いちごとブルーベリー */
export function ChalkBerries(props: Art) {
  return (
    <ChalkSvg {...props} viewBox="0 0 44 44">
      <path className="c-r fill" pathLength="1" d="M14,8 q10,-4 14,4 q-2,12 -8,18 q-8,-8 -6,-22 Z" />
      <path className="c-g" pathLength="1" d="M16,8 l4,-5 l4,5" />
      <path className="c-r dim" pathLength="1" d="M18,14 h1 M23,17 h1 M20,22 h1" />
      <path className="c-b fill" pathLength="1" d="M8,32 m-5,0 a5,5 0 1,0 10,0 a5,5 0 1,0 -10,0" />
      <path className="c-p fill" pathLength="1" d="M32,34 m-6,0 a6,6 0 1,0 12,0 a6,6 0 1,0 -12,0" />
      <path className="c-g" pathLength="1" d="M36,20 q4,-4 6,0 q-2,4 -6,0" />
    </ChalkSvg>
  );
}

/** 鮭弁当（右なか） */
export function ChalkBentoSalmon(props: Art) {
  return (
    <ChalkSvg {...props} viewBox="0 0 110 80">
      <Tray w={110} h={80} />
      <path className="c-w" pathLength="1" d="M58,10 V70" />
      {/* 鮭の切り身 */}
      <path className="c-o fill" pathLength="1" d="M24,64 q-2,-30 24,-52 q6,2 6,8 q-10,24 -20,46 q-6,4 -10,-2 Z" />
      <path className="c-w dim" pathLength="1" d="M30,50 l10,-4 M36,38 l10,-4 M42,26 l8,-3" />
      {/* 柴漬けとからあげ */}
      <path className="c-p fill" pathLength="1" d="M14,18 q8,-6 14,2 q-2,8 -10,8 q-6,-2 -4,-10 Z" />
      <path className="c-y fill" pathLength="1" d="M12,46 q6,-6 12,0 q2,8 -6,8 q-8,0 -6,-8 Z" />
      <Rice x={62} y={14} w={36} h={52} sesame="M70,26 h1 M88,24 h1 M76,54 h1 M92,50 h1" />
      {/* 梅干し */}
      <path className="c-r fill" pathLength="1" d="M80,40 m-6,0 a6,6 0 1,0 12,0 a6,6 0 1,0 -12,0" />
    </ChalkSvg>
  );
}

/** Perfect PAIR を囲む手描きの輪 */
export function ChalkPairRing(props: Art) {
  return (
    <ChalkSvg {...props} viewBox="0 0 100 80">
      <path className="c-w" pathLength="1" d="M90,26 q0,-24 -42,-22 q-44,4 -44,32 q2,36 50,38 q32,0 42,-16" />
      <path className="c-w" pathLength="1" d="M96,58 l-4,-4 l-4,4" />
    </ChalkSvg>
  );
}

/** チキン弁当（左なか） */
export function ChalkBentoChicken(props: Art) {
  return (
    <ChalkSvg {...props} viewBox="0 0 125 90">
      <Tray w={125} h={90} />
      <path className="c-w" pathLength="1" d="M72,10 V80" />
      {/* 焼いた鶏。焼き目の線 */}
      <path className="c-o fill" pathLength="1" d="M14,48 q4,-16 22,-16 q18,0 20,14 q2,18 -20,22 q-20,0 -22,-20 Z" />
      <path className="c-o dim" pathLength="1" d="M22,42 l20,-6 M20,52 l26,-8 M26,60 l22,-6" />
      <path className="c-r fill" pathLength="1" d="M26,24 m-6,0 a6,6 0 1,0 12,0 a6,6 0 1,0 -12,0" />
      <path className="c-g fill" pathLength="1" d="M14,72 q6,-8 14,-4 q8,-4 12,4 q-12,6 -26,0 Z" />
      {/* 海苔 */}
      <path className="c-b fill" pathLength="1" d="M48,16 L66,20 L62,40 L44,36 Z" />
      <Rice x={76} y={14} w={38} h={62} sesame="M84,26 h1 M100,24 h1 M92,40 h1 M106,44 h1 M84,58 h1 M102,62 h1" />
      <path className="c-g" pathLength="1" d="M80,70 q8,-10 18,-8" />
      <path className="c-y" pathLength="1" d="M96,66 l10,6 M92,70 l10,6" />
    </ChalkSvg>
  );
}

/** ケーキ */
export function ChalkCake(props: Art) {
  return (
    <ChalkSvg {...props} viewBox="0 0 50 56">
      <path className="c-y fill" pathLength="1" d="M4,34 L40,20 L46,38 L10,52 Z" />
      <path className="c-w fill" pathLength="1" d="M4,34 L26,14 L40,20 Z" />
      <path className="c-y dim" pathLength="1" d="M8,42 L42,28" />
      <path className="c-o" pathLength="1" d="M24,14 l2,-8 M28,14 l4,-7 M20,16 l-1,-7" />
      <path className="c-w dim" pathLength="1" d="M14,54 h1 M30,50 h1" />
    </ChalkSvg>
  );
}

/** スプーンと豆 */
export function ChalkSpoon(props: Art) {
  return (
    <ChalkSvg {...props} viewBox="0 0 110 90">
      <path className="c-w" pathLength="1" d="M8,84 Q38,62 62,42" />
      <path className="c-w fill" pathLength="1" d="M62,42 q-2,-18 18,-24 q18,-4 20,8 q0,14 -20,20 q-12,2 -18,-4 Z" />
      <path className="c-r fill" pathLength="1" d="M76,30 m-3,0 a3,2 0 1,0 6,0 a3,2 0 1,0 -6,0" />
      <path className="c-r fill" pathLength="1" d="M86,26 m-3,0 a3,2 0 1,0 6,0 a3,2 0 1,0 -6,0" />
      <path className="c-r fill" pathLength="1" d="M82,36 m-3,0 a3,2 0 1,0 6,0 a3,2 0 1,0 -6,0" />
      <path className="c-r" pathLength="1" d="M60,10 l3,-1 M72,4 l3,1 M92,8 l3,-1 M50,20 l2,2 M100,14 l2,2" />
    </ChalkSvg>
  );
}

/** タルタルチキン竜田弁当（右下の大きい茶色の容器） */
export function ChalkBentoTartar(props: Art) {
  return (
    <ChalkSvg {...props} viewBox="0 0 160 118">
      <Tray w={160} h={118} tone="c-o" />
      <path className="c-o" pathLength="1" d="M84,12 V106" />
      {/* 竜田揚げとタルタル */}
      <path className="c-o fill" pathLength="1" d="M18,70 q-4,-30 20,-44 q30,-10 40,12 q8,30 -10,50 q-30,14 -50,-18 Z" />
      <path className="c-w fill" pathLength="1" d="M26,50 q6,-22 26,-24 q20,2 20,20 q-4,20 -20,30 q-20,4 -26,-26 Z" />
      <path className="c-w dim" pathLength="1" d="M36,44 h1 M50,38 h1 M44,56 h1 M58,50 h1" />
      <path className="c-g fill" pathLength="1" d="M16,24 q8,-8 16,-2 q6,-6 12,0 q-12,8 -28,2 Z" />
      {/* ポテトサラダ */}
      <path className="c-w fill" pathLength="1" d="M70,18 q6,-8 14,-2 q4,8 -4,10 q-10,2 -10,-8 Z" />
      <Rice x={90} y={20} w={56} h={80} sesame="M100,32 h1 M120,28 h1 M136,36 h1 M108,50 h1 M130,56 h1 M100,72 h1 M116,78 h1 M138,74 h1" />
      <path className="c-y" pathLength="1" d="M112,88 l14,8 M108,92 l14,8" />
      <path className="c-g" pathLength="1" d="M100,94 q10,-12 22,-10" />
    </ChalkSvg>
  );
}

/** からあげとナポリタンの弁当（左下。画面の外へはみ出して置く） */
export function ChalkBentoFried(props: Art) {
  return (
    <ChalkSvg {...props} viewBox="0 0 115 130">
      <Tray w={115} h={130} />
      <path className="c-w" pathLength="1" d="M50,10 V120" />
      <path className="c-o fill" pathLength="1" d="M12,28 q8,-12 20,-4 q12,2 8,14 q-6,10 -18,6 q-12,-4 -10,-16 Z" />
      <path className="c-o fill" pathLength="1" d="M14,56 q10,-8 20,0 q6,12 -6,16 q-14,2 -14,-16 Z" />
      <path className="c-r dim" pathLength="1" d="M14,90 q6,-6 12,0 q6,6 12,0 M14,100 q6,-6 12,0 q6,6 12,0 M16,110 q6,-6 12,0" />
      <path className="c-w fill" pathLength="1" d="M58,18 q6,-8 14,-2 q4,8 -4,10 q-10,2 -10,-8 Z" />
      <Rice x={56} y={34} w={48} h={84} sesame="M64,46 h1 M84,50 h1 M96,62 h1 M70,76 h1 M90,86 h1 M66,102 h1" />
      <path className="c-y" pathLength="1" d="M64,94 l12,8 M60,98 l12,8" />
    </ChalkSvg>
  );
}
