// 木目の画像（public/images/wood.jpg）を、写真を使わずにプログラムだけで描く。
//
//   node scripts/make-wood-texture.mjs
//
// 縦に並べた明るい板、板のすき間、木目の筋、節、釘の跡を、
// 乱数とノイズ（なめらかに変わるでたらめな値）で作る。
// 乱数の種を固定しているので、何度実行しても同じ画像になる。
//
// このあとに次の2つを実行すると、木の枠と弁当の写真の背景もこの木目になる。
//   node scripts/make-wood-frame.mjs        … 画面の木の枠（wood-plank.jpg / wood-plank-h.jpg）
//   弁当の写真は lib/bentoImage.mjs が wood.jpg の上に置いて作る

import sharp from 'sharp';

const W = 870;
const H = 586;
const PLANKS = 7;

// ---- 乱数とノイズ ----
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(20261224);

const PERM = Array.from({ length: 512 }, () => rand());
const smooth = (t) => t * t * (3 - 2 * t);
// 1次元のなめらかなノイズ（0〜1）
function noise1(x, off = 0) {
  const i = Math.floor(x);
  const f = smooth(x - i);
  const a = PERM[(i + off) & 511];
  const b = PERM[(i + 1 + off) & 511];
  return a + (b - a) * f;
}
// 2次元のなめらかなノイズ（0〜1）
function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = smooth(x - xi), fy = smooth(y - yi);
  const h = (a, b) => PERM[(PERM[a & 511] * 511 + b) & 511];
  const v00 = h(xi, yi), v10 = h(xi + 1, yi), v01 = h(xi, yi + 1), v11 = h(xi + 1, yi + 1);
  return (v00 + (v10 - v00) * fx) + ((v01 + (v11 - v01) * fx) - (v00 + (v10 - v00) * fx)) * fy;
}
const fbm = (x, y, n = 4) => {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < n; i++) { s += a * noise2(x * f, y * f); a *= 0.5; f *= 2; }
  return s;
};

// ---- 板の並び ----
const planks = [];
{
  let x = -20;
  for (let i = 0; i < PLANKS + 1; i++) {
    const w = W / PLANKS * (0.9 + rand() * 0.2);
    planks.push({
      x0: x, x1: x + w,
      tone: 0.92 + rand() * 0.14,          // 板ごとの明るさの違い
      warm: rand() * 0.08,                // 板ごとの赤みの違い
      freq: 0.16 + rand() * 0.08,         // 木目の筋の細かさ
      phase: rand() * 100,
      seed: Math.floor(rand() * 400),
      knots: Array.from({ length: Math.floor(rand() * 2.4) }, () => ({
        cx: x + w * (0.2 + rand() * 0.6), cy: rand() * H,
        rx: 4 + rand() * 5, ry: 5 + rand() * 6,
      })),
      nails: [rand() * H, rand() * H],
    });
    x += w + 3;
  }
}

const LIGHT = [224, 210, 176];
const DARK = [170, 146, 104];

const buf = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const p = planks.find((pl) => x >= pl.x0 && x < pl.x1 + 3);
    let r, g, b;
    if (!p || x >= p.x1) {
      // 板のすき間（暗い影）
      const v = 40 + 25 * noise1(y * 0.05, 7);
      r = v * 0.9; g = v * 0.72; b = v * 0.5;
    } else {
      const lx = x - p.x0;
      // 木目の筋。上下方向にゆっくり揺らす
      const warp = 2.2 * noise1(y * 0.003, p.seed) + 0.5 * noise1(y * 0.02, p.seed + 50);
      let grain = 0.5 + 0.5 * Math.sin((lx + warp * 6) * p.freq + p.phase + 2 * fbm(lx * 0.03, y * 0.0015));
      grain = Math.pow(grain, 5);
      // 細かい繊維
      const fiber = fbm(x * 1.6, y * 0.01, 3);
      // 節：まわりの木目を少し巻き込み、中心を濃くする
      let knot = 0;
      for (const k of p.knots) {
        const d = Math.hypot((x - k.cx) / k.rx, (y - k.cy) / k.ry);
        if (d < 3) {
          knot = Math.max(knot, d < 1 ? 0.75 - d * 0.35 : 0.4 * (0.5 + 0.5 * Math.cos(d * 4)) * (3 - d) / 2);
        }
      }
      let t = 0.12 + 0.2 * grain + 0.35 * fiber + 0.08 * noise2(x * 0.01, y * 0.004) + knot;
      // 板の両端は少し暗く、丸みを出す
      const edge = Math.min(lx, p.x1 - x);
      if (edge < 6) t += (6 - edge) * 0.04;
      t = Math.min(1, Math.max(0, t / p.tone));
      r = LIGHT[0] + (DARK[0] - LIGHT[0]) * t;
      g = LIGHT[1] + (DARK[1] - LIGHT[1]) * t - p.warm * 20;
      b = LIGHT[2] + (DARK[2] - LIGHT[2]) * t - p.warm * 30;
      // 釘の跡
      for (const ny of p.nails) {
        const nx = (p.x0 + p.x1) / 2;
        if (Math.hypot(x - nx, y - ny) < 2.2) { r *= 0.45; g *= 0.4; b *= 0.35; }
      }
    }
    const i = (y * W + x) * 3;
    buf[i] = Math.max(0, Math.min(255, r));
    buf[i + 1] = Math.max(0, Math.min(255, g));
    buf[i + 2] = Math.max(0, Math.min(255, b));
  }
}

await sharp(buf, { raw: { width: W, height: H, channels: 3 } })
  .blur(0.6)
  .jpeg({ quality: 90 })
  .toFile('public/images/wood.jpg');
console.log('public/images/wood.jpg を書き出しました');
