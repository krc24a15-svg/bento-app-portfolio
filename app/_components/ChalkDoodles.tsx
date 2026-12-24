
import type React from 'react';

type Doodle = {
  /** 大きさを決めるクラス。CSSは splashPageCss.ts にある */
  className: string;
  /** 置き場所（SplashHero.tsx の at() で作る） */
  style?: React.CSSProperties;
  /** チョークで描き始めるまでの待ち時間（秒） */
  delay: number;
};

/**
 * チョークの質感を作るフィルタ。画面に1つだけ置く。
 *
 * scale はチョークの粗さ。上げるほど線が崩れる。
 * 2.4 を超えると細い線が途切れて見えるので、このくらいが上限。
 *
 * にじみは2枚。近い方（0.5）が線のふち、遠い方（1.8）が
 * まわりに散った粉。遠い方は薄くしないと、ぼんやりして見える。
 */
export function ChalkDefs() {
  return (
    <svg className="tp-defs" width="0" height="0" aria-hidden>
      <defs>
        <filter id="tp-chalk" x="-35%" y="-35%" width="170%" height="170%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.85"
            numOctaves="4"
            seed="9"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="2.1"
            xChannelSelector="R"
            yChannelSelector="G"
            result="rough"
          />
          {/* 近いにじみ。線のふちをやわらかくする */}
          <feGaussianBlur in="rough" stdDeviation="0.5" result="dust1" />
          {/* 遠いにじみ。まわりに散った粉。薄くすること */}
          <feGaussianBlur in="rough" stdDeviation="1.9" result="dust2raw" />
          <feComponentTransfer in="dust2raw" result="dust2">
            <feFuncA type="linear" slope="0.4" />
          </feComponentTransfer>
          <feMerge>
            <feMergeNode in="dust2" />
            <feMergeNode in="dust1" />
            <feMergeNode in="rough" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  );
}

/** きらめき。余白が寂しいところに散らす。色は使う側で c-y / c-p を選ぶ。 */
export function ChalkSparkle({ className, style, delay }: Doodle) {
  return (
    <svg className={`tp-d tp-sp ${className}`} style={style} viewBox="0 0 24 24" aria-hidden>
      <g style={{ ['--d' as string]: `${delay}s` }} filter="url(#tp-chalk)">
        <path pathLength="1" d="M12,1 q1.6,8.5 10.5,10.5 q-8.9,2 -10.5,10.5 q-1.6,-8.5 -10.5,-10.5 q8.9,-2 10.5,-10.5 Z" />
      </g>
    </svg>
  );
}

/** チョークの粉。余白に散らす小さな点。 */
export function ChalkDust({ className, style, delay }: Doodle) {
  return (
    <svg className={`tp-d tp-dust ${className}`} style={style} viewBox="0 0 60 40" aria-hidden>
      <g style={{ ['--d' as string]: `${delay}s` }} filter="url(#tp-chalk)">
        <path
          pathLength="1"
          d="M6,12 h1 M17,6 h1 M28,15 h1 M40,8 h1 M51,17 h1 M12,26 h1 M24,32 h1 M36,27 h1 M47,34 h1"
        />
      </g>
    </svg>
  );
}

