// 写真が用意できていない枠の画像を、意図の伝わる見た目に差し替える。
//
// これまでの placeholder は「真っ黒な板」だったため、
// 大きなカードで表示すると読み込み失敗のように見えていた。
// 黒板に合わせたチョーク風の「写真じゅんび中」に描き替える。
//
// 実行: node scripts/fix-placeholder-images.mjs
//
// 安全のため、public/images/placeholder.jpg と
// 「中身がそれと完全に同じファイル」だけを対象にする。
// 本物の写真は絶対に触らない。

import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const IMAGES_DIR = path.join(process.cwd(), 'public', 'images');
const BASE = path.join(IMAGES_DIR, 'placeholder.jpg');

const WIDTH = 1200;
const HEIGHT = 900;

const sha1 = (buf) => createHash('sha1').update(buf).digest('hex');

// 黒板色の下地に、チョークの破線枠と手書き風の文字を置く
const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#22261f"/>
      <stop offset="100%" stop-color="#171a15"/>
    </linearGradient>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#bg)"/>
  <rect x="46" y="46" width="${WIDTH - 92}" height="${HEIGHT - 92}"
        fill="none" stroke="rgba(242,239,230,.26)" stroke-width="4"
        stroke-dasharray="18 16" rx="10"/>

  <g fill="none" stroke="rgba(242,239,230,.34)" stroke-width="6"
     stroke-linecap="round" stroke-linejoin="round"
     transform="translate(${WIDTH / 2 - 86} ${HEIGHT / 2 - 150})">
    <rect x="6" y="34" width="172" height="126" rx="12"/>
    <path d="M6 128 L58 82 L104 124 L134 100 L178 138"/>
    <circle cx="132" cy="70" r="15"/>
  </g>

  <text x="50%" y="${HEIGHT / 2 + 76}" text-anchor="middle"
        font-family="Segoe UI, Hiragino Kaku Gothic ProN, sans-serif"
        font-size="58" fill="rgba(242,239,230,.66)">写真じゅんび中</text>
  <text x="50%" y="${HEIGHT / 2 + 142}" text-anchor="middle"
        font-family="Segoe UI, Hiragino Kaku Gothic ProN, sans-serif"
        font-size="30" letter-spacing="6" fill="rgba(242,239,230,.38)">NO PHOTO</text>
</svg>
`;

async function main() {
  const baseBuf = await readFile(BASE).catch(() => null);
  if (!baseBuf) {
    console.error('public/images/placeholder.jpg が見つかりません。');
    process.exit(1);
  }

  const baseHash = sha1(baseBuf);
  const files = (await readdir(IMAGES_DIR)).filter((f) => /\.jpe?g$/i.test(f));

  // 中身が placeholder と同一のファイルだけを差し替え対象にする
  const targets = [];
  for (const f of files) {
    const buf = await readFile(path.join(IMAGES_DIR, f));
    if (sha1(buf) === baseHash) targets.push(f);
  }

  console.log(`差し替え対象 ${targets.length} 件: ${targets.join(', ')}`);

  const out = await sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toBuffer();

  for (const f of targets) {
    await writeFile(path.join(IMAGES_DIR, f), out);
  }

  console.log(`完了。${targets.length} 件を「写真じゅんび中」に差し替えました。`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
