
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const S = 512;

// 色。スプラッシュ（app/_lib/splashPageCss.ts の --ck-*）と揃える
const C = {
  board: '#1c211a',
  board2: '#0f120d',
  wood: '#6b4a24',
  woodLight: '#8a6534',
  w: '#f2efe6',
  y: '#e8c86a',
  g: '#8fbf7a',
  r: '#e08a7a',
  o: '#dfa063',
};

// 線の太さ。60px まで縮めても消えない太さにしている。
// これより細くすると、ホーム画面で輪郭が飛ぶ。
const LW = 9;
const LW_THIN = 6;

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
  <defs>
    <linearGradient id="bd" x1="0" y1="0" x2="0.6" y2="1">
      <stop offset="0" stop-color="${C.board}"/>
      <stop offset="1" stop-color="${C.board2}"/>
    </linearGradient>
    <radialGradient id="sheen" cx="0.28" cy="0.12" r="0.8">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.07"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="wd" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${C.woodLight}"/>
      <stop offset="1" stop-color="${C.wood}"/>
    </linearGradient>
  </defs>

  <!-- 木枠。アプリの黒板と同じ見た目にするための縁。
       切り抜かれても困らないよう、外側だけに置く -->
  <rect x="0" y="0" width="${S}" height="${S}" rx="104" fill="url(#wd)"/>

  <!-- 黒板。木枠は細く（18px）。太いとホーム画面で弁当箱が小さくなる -->
  <rect x="18" y="18" width="${S - 36}" height="${S - 36}" rx="88" fill="url(#bd)"/>
  <rect x="18" y="18" width="${S - 36}" height="${S - 36}" rx="88" fill="url(#sheen)"/>

  <!-- ==========================================================
       弁当箱
       ========================================================== -->
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">

    <!-- 箱。中央 80%（x 84〜428・y 122〜390）に収める。
         小さくしたときに弁当だと分かるよう、できるだけ大きく取る -->
    <rect x="84" y="122" width="344" height="268" rx="36"
          stroke="${C.w}" stroke-width="${LW}"/>
    <!-- 仕切り -->
    <path d="M256,126 V386" stroke="${C.w}" stroke-width="${LW}"/>

    <!-- ごはん（左）。波線2本 -->
    <path d="M116,180 q34,-13 68,0 q32,13 60,0" stroke="${C.w}" stroke-width="${LW_THIN}" opacity="0.7"/>
    <path d="M116,336 q34,-13 68,0 q32,13 60,0" stroke="${C.w}" stroke-width="${LW_THIN}" opacity="0.7"/>
    <!-- 梅干し -->
    <circle cx="172" cy="258" r="34" fill="${C.r}" fill-opacity="0.3"
            stroke="${C.r}" stroke-width="${LW}"/>

    <!-- 玉子焼き（右上）。2切れ -->
    <rect x="282" y="154" width="58" height="46" rx="15"
          fill="${C.y}" fill-opacity="0.3" stroke="${C.y}" stroke-width="${LW_THIN}"/>
    <rect x="352" y="154" width="58" height="46" rx="15"
          fill="${C.y}" fill-opacity="0.3" stroke="${C.y}" stroke-width="${LW_THIN}"/>

    <!-- からあげ（右なか） -->
    <path d="M286,262 q16,-28 44,-14 q30,-7 30,18 q5,30 -25,30 q-32,7 -44,-11 q-11,-12 -5,-23 Z"
          fill="${C.o}" fill-opacity="0.3" stroke="${C.o}" stroke-width="${LW_THIN}"/>

    <!-- ミニトマトとブロッコリー（右した） -->
    <circle cx="302" cy="346" r="25" fill="${C.r}" fill-opacity="0.3"
            stroke="${C.r}" stroke-width="${LW_THIN}"/>
    <path d="M360,350 q16,-24 38,-5 q19,10 5,26 q-22,12 -40,0 q-14,-10 -3,-21 Z"
          fill="${C.g}" fill-opacity="0.3" stroke="${C.g}" stroke-width="${LW_THIN}"/>
  </g>
</svg>
`;

const out = path.join(process.cwd(), 'public');
await mkdir(out, { recursive: true });

// 元のSVGも残しておく。あとで色や太さを直したいときはこちらを見る
await writeFile(path.join(out, 'icon.svg'), svg.trim() + '\n', 'utf8');

for (const size of [192, 512]) {
  const file = path.join(out, `icon-${size}.png`);
  await sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9 }).toFile(file);
  console.log('書き出した:', file, `${size}x${size}`);
}

// 小さくしたときに何が見えるかの確認用。.gitignore に入れてある
if (process.argv.includes('--preview')) {
  for (const size of [60, 120]) {
    const file = path.join(process.cwd(), `icon-preview-${size}.png`);
    await sharp(Buffer.from(svg)).resize(size, size).png().toFile(file);
    console.log('確認用:', file);
  }
}
