
/** 花びら1枚。原点から上へ伸びる細い形を、角度ぶん回して使う。 */
const DAISY_PETAL = 'M0,0 C-4,-7 -5,-17 0,-21 C5,-17 4,-7 0,0 Z';

const DAISY_ANGLES = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324];

export function ChalkBirdCorner({
  position = 'br',
}: {
  position?: 'br' | 'dr' | 'row';
}) {
  return (
    <svg className={`fk fk-${position}`} viewBox="0 0 190 165" aria-hidden role="presentation">
      {/* ==================================================
          からだ。まず輪郭をひと筆で
          ================================================== */}
      <path
        className="c-wh"
        pathLength="1"
        d="M78,100 C74,74 92,54 118,52 C148,50 170,68 172,98
           C174,128 152,150 124,152 C94,154 82,128 78,100 Z"
        style={{ ['--d' as string]: '0.1s' }}
      />

      {/* 頭・背中・翼。青いところ */}
      <path
        className="c-bl fill"
        pathLength="1"
        d="M88,74 C98,56 120,48 142,52 C166,56 174,76 172,98
           C170,120 158,138 142,148 C144,116 130,88 106,76 C100,73 93,73 88,74 Z"
        style={{ ['--d' as string]: '0.35s' }}
      />
      {/* 翼の羽。3本 */}
      <path
        className="c-bl dim"
        pathLength="1"
        d="M132,86 C146,96 154,112 154,130"
        style={{ ['--d' as string]: '0.75s' }}
      />
      <path
        className="c-bl dim"
        pathLength="1"
        d="M140,80 C154,90 163,106 164,124"
        style={{ ['--d' as string]: '0.8s' }}
      />
      <path
        className="c-bl dim"
        pathLength="1"
        d="M120,96 C134,106 142,122 143,140"
        style={{ ['--d' as string]: '0.85s' }}
      />

      {/* 胸・お腹。桃色のところ */}
      <path
        className="c-pk fill"
        pathLength="1"
        d="M78,100 C76,82 82,73 88,74 C106,76 130,88 142,148
           C118,158 84,146 78,100 Z"
        style={{ ['--d' as string]: '0.5s' }}
      />
      {/* 羽毛の流れ */}
      <path
        className="c-pk dim"
        pathLength="1"
        d="M88,92 C96,112 106,132 118,146 M96,84 C104,106 116,128 130,144"
        style={{ ['--d' as string]: '0.9s' }}
      />

      {/* しっぽ。右へ少し出す */}
      <path
        className="c-bl fill"
        pathLength="1"
        d="M170,96 C186,98 192,112 188,126 C177,122 171,112 169,102 Z"
        style={{ ['--d' as string]: '0.6s' }}
      />

      {/* ==================================================
          顔
          ================================================== */}
      {/* くちばし。細く尖って左上を向く */}
      <path
        className="c-dk fill"
        pathLength="1"
        d="M88,74 L62,64 L86,82 Z"
        style={{ ['--d' as string]: '0.65s' }}
      />
      {/* 目。輪郭・黒目・光の3枚。光を入れないと生きている顔にならない */}
      <path
        className="c-dk fill"
        pathLength="1"
        d="M120,78 m-7,0 a7,7 0 1,0 14,0 a7,7 0 1,0 -14,0"
        style={{ ['--d' as string]: '0.7s' }}
      />
      <path
        className="c-wh"
        pathLength="1"
        d="M120,78 m-8,0 a8,8 0 1,0 16,0 a8,8 0 1,0 -16,0"
        style={{ ['--d' as string]: '0.72s' }}
      />
      <path
        className="c-wh fill"
        pathLength="1"
        d="M117,75 m-2,0 a2,2 0 1,0 4,0 a2,2 0 1,0 -4,0"
        style={{ ['--d' as string]: '0.95s' }}
      />

      {/* ==================================================
          くわえている花
          ================================================== */}
      {/* 茎。くちばしから花へ。反対側は胸の前を横切って下へ */}
      <path
        className="c-gr"
        pathLength="1"
        d="M74,69 C62,60 52,50 46,40"
        style={{ ['--d' as string]: '1s' }}
      />
      <path
        className="c-gr dim"
        pathLength="1"
        d="M80,74 C92,96 102,120 110,144"
        style={{ ['--d' as string]: '1.05s' }}
      />
      {/* 茎の葉。細いものを2枚 */}
      <path
        className="c-gr fill"
        pathLength="1"
        d="M60,55 C52,50 44,50 38,54 C46,60 55,60 60,55 Z"
        style={{ ['--d' as string]: '1.1s' }}
      />
      <path
        className="c-gr2 fill"
        pathLength="1"
        d="M66,62 C64,53 66,45 71,40 C74,49 72,58 66,62 Z"
        style={{ ['--d' as string]: '1.15s' }}
      />

      {/* 花。白い花びら10枚と、まん中の黄色 */}
      <g transform="translate(44,32) rotate(-12)">
        {DAISY_ANGLES.map((deg, i) => (
          <path
            key={deg}
            className="c-wh fill"
            pathLength="1"
            transform={`rotate(${deg})`}
            d={DAISY_PETAL}
            style={{ ['--d' as string]: `${1.2 + i * 0.03}s` }}
          />
        ))}
        <path
          className="c-ye fill"
          pathLength="1"
          d="M0,0 m-7,0 a7,7 0 1,0 14,0 a7,7 0 1,0 -14,0"
          style={{ ['--d' as string]: '1.55s' }}
        />
        <path
          className="c-ye dim"
          pathLength="1"
          d="M-3,-2 h.5 M3,-1 h.5 M0,3 h.5 M-2,2 h.5"
          style={{ ['--d' as string]: '1.62s' }}
        />
      </g>

      {/* すき間に散る白い点 */}
      <path
        className="c-wh dim"
        pathLength="1"
        d="M14,16 h1 M80,18 h1 M112,26 h1 M154,20 h1 M22,86 h1
           M16,124 h1 M40,150 h1 M170,152 h1"
        style={{ ['--d' as string]: '1.7s', strokeWidth: 2.6 }}
      />
    </svg>
  );
}
