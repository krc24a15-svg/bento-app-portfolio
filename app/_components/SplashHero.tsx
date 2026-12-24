import type { CSSProperties } from 'react';
import { ChalkDefs, ChalkDust, ChalkSparkle } from './ChalkDoodles';
import {
  ChalkBentoChicken,
  ChalkBentoFried,
  ChalkBentoHamburg,
  ChalkBentoKaraage,
  ChalkBentoKatsu,
  ChalkBentoSalmon,
  ChalkBentoTartar,
  ChalkBerries,
  ChalkCake,
  ChalkNapkin,
  ChalkPairRing,
  ChalkRays,
  ChalkSpoon,
  ChalkSwirls,
  ChalkUnderline,
  ChalkVeggies,
} from './ChalkPosterArt';


/** まとまりごとの k（上の「置き方」を参照） */
const K = {
  title: 0.2, // BENTO DIRECT・渦巻き・枠の上
  sub: 0.26, // TODAY'S SMALL HAPPINESS.・ハンバーグ弁当
  middle: 0.45, // GOOD LUNCH・真ん中のかつ丼・右の弁当2つ・Perfect PAIR
  lower: 0.62, // チキン弁当・ケーキ・スプーン・タルタル弁当
  bottom: 0.9, // 左下の弁当・校名
  end: 1, // BENTO BOARD
};

function at(x: number, y: number, k: number, w?: number, rotate?: number): CSSProperties {
  return {
    left: `calc(100cqw * ${x} / 483)`,
    top: `calc(var(--u) * ${y} + var(--extra) * ${k})`,
    ...(w !== undefined ? { width: `calc(var(--u) * ${w})` } : {}),
    ...(rotate ? { transform: `rotate(${rotate}deg)` } : {}),
  };
}

function text(x: number, y: number, k: number, size: number, delay: number, rotate?: number): CSSProperties {
  return {
    ...at(x, y, k, undefined, rotate),
    fontSize: `calc(var(--u) * ${size})`,
    animationDelay: `${delay}s`,
  };
}

export function SplashHero() {
  return (
    <div className="tp-poster">
      {/* チョークの質感を作るフィルタ。画面に1つだけ */}
      <ChalkDefs />

      <div
        className="tp-frame"
        style={{
          ...at(40, 40, K.title),
          width: 'calc(100cqw * 400 / 483)',
          height: `calc(var(--u) * 628 + var(--extra) * ${0.93 - K.title})`,
        }}
      />

      <ChalkSwirls style={at(20, 10, K.title, 440)} delay={0.1} />

      {/* 絵。後に書いたものほど上に重なる */}
      <ChalkNapkin style={at(14, 196, K.sub, 150, -16)} delay={0.1} />
      <ChalkBentoHamburg style={at(46, 168, K.sub, 122, -22)} delay={0.2} />
      <ChalkVeggies style={at(46, 306, K.middle, 56, -8)} delay={0.55} />

      <ChalkRays style={at(152, 354, K.middle, 156)} delay={0.6} />
      <ChalkBentoKatsu style={at(184, 382, K.middle, 94)} delay={0.15} />

      <ChalkBentoKaraage style={at(370, 294, K.middle, 94, -4)} delay={0.3} />
      <ChalkBerries style={at(318, 334, K.middle, 42)} delay={0.6} />
      <ChalkBentoSalmon style={at(348, 366, K.middle, 108, 16)} delay={0.35} />
      <ChalkPairRing style={at(326, 420, K.middle, 98, -6)} delay={0.8} />

      <ChalkBentoChicken style={at(-6, 404, K.lower, 130, -10)} delay={0.4} />
      <ChalkCake style={at(122, 516, K.lower, 46)} delay={0.65} />
      <ChalkSpoon style={at(176, 524, K.lower, 106)} delay={0.7} />
      <ChalkBentoTartar style={at(290, 506, K.lower, 162, 2)} delay={0.45} />
      <ChalkBentoFried style={at(-8, 552, K.bottom, 118, 8)} delay={0.5} />

      <ChalkUnderline style={at(136, 344, K.middle, 116, -2)} delay={0.6} />

      <ChalkSparkle className="tp-sp c-y" style={at(300, 316, K.middle, 12)} delay={1.0} />
      <ChalkSparkle className="tp-sp c-p" style={at(120, 470, K.lower, 10)} delay={1.05} />
      <ChalkDust className="" style={at(400, 470, K.middle, 50)} delay={1.0} />
      <ChalkDust className="" style={at(96, 290, K.sub, 44)} delay={1.05} />

      <h1 className="tp-alg tp-big" style={text(70, 50, K.title, 66, 0.1)}>
        BENTO
      </h1>
      <p className="tp-alg tp-big" style={text(164, 126, K.title, 66, 0.25)}>
        DIRECT
      </p>
      <p className="tp-alg tp-sub" style={text(214, 236, K.sub, 19, 0.4)}>
        TODAY&apos;S SMALL
      </p>
      <p className="tp-alg tp-sub" style={text(276, 264, K.sub, 19, 0.45)}>
        HAPPINESS.
      </p>
      <p className="tp-alg tp-lunch" style={text(140, 318, K.middle, 20, 0.55, -12)}>
        <span className="cap">G</span>OOD <span className="cap">L</span>UNCH !
      </p>
      <p className="tp-hand-sm" style={text(342, 424, K.middle, 22, 0.85, -22)}>
        Perfect
      </p>
      <p className="tp-alg tp-pair" style={text(368, 458, K.middle, 12, 0.9, -12)}>
        P A I R
      </p>
      <p className="tp-alg tp-school" style={text(116, 630, K.bottom, 22, 0.7)}>
        KOKUSAI RIKO COLLEGE
      </p>
      <p className="tp-alg tp-board" style={text(180, 684, K.end, 20, 0.8)}>
        BENTO BOARD
      </p>
    </div>
  );
}
