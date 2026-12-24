import sharp from 'sharp';

const MIX = 0.5;
const CONTRAST = 1.35;

const SRC = 'public/images/wood.jpg';
const TARGET = [214, 150, 75];

async function meanColor(input, region) {
  const { data, info } = await sharp(input)
    .extract(region).removeAlpha().raw()
    .toBuffer({ resolveWithObject: true });
  const ch = info.channels;
  let r = 0, g = 0, b = 0;
  const px = data.length / ch;
  for (let i = 0; i < data.length; i += ch) { r += data[i]; g += data[i + 1]; b += data[i + 2]; }
  return [r / px, g / px, b / px];
}

// 継ぎ目のない板の区間を検出
const { data: gray, info } = await sharp(SRC).greyscale().raw().toBuffer({ resolveWithObject: true });
const { width, height } = info;
const colMean = [];
for (let x = 0; x < width; x++) {
  let s = 0;
  for (let y = 0; y < height; y++) s += gray[y * width + x];
  colMean.push(s / height);
}
const overall = colMean.reduce((a, b) => a + b, 0) / width;
const th = overall * 0.86;
let best = { start: 0, len: 0 }, cur = -1;
for (let x = 0; x <= width; x++) {
  const bright = x < width && colMean[x] >= th;
  if (bright && cur < 0) cur = x;
  if (!bright && cur >= 0) { if (x - cur > best.len) best = { start: cur, len: x - cur }; cur = -1; }
}
const pad = Math.min(6, Math.floor(best.len * 0.12));
const region = { left: best.start + pad, top: 0, width: Math.max(8, best.len - pad * 2), height };

const before = await meanColor(SRC, region);

const gain = [0, 1, 2].map((i) => {
  const full = TARGET[i] / before[i];
  return 1 + (full - 1) * MIX;
});
// 寄せたあとの平均（コントラストの中心にする）
const mid = [0, 1, 2].map((i) => before[i] * gain[i]);

// out = CONTRAST * (gain*in) + mid*(1-CONTRAST)
//     = (gain*CONTRAST)*in + mid*(1-CONTRAST)
const a = gain.map((g) => g * CONTRAST);
const b = mid.map((m) => m * (1 - CONTRAST));

console.log(`元の板   rgb(${before.map(Math.round)})`);
console.log(`見本     rgb(${TARGET})   （寄せ率 ${MIX} / コントラスト ${CONTRAST}）`);
console.log(`倍率     R=${a[0].toFixed(3)} G=${a[1].toFixed(3)} B=${a[2].toFixed(3)}`);

await sharp(SRC)
  .extract(region)
  .linear(a, b)
  .modulate({ saturation: 1.1 })
  .jpeg({ quality: 92 })
  .toFile('public/images/wood-plank.jpg');

await sharp('public/images/wood-plank.jpg').rotate(90).jpeg({ quality: 92 }).toFile('public/images/wood-plank-h.jpg');

const after = await meanColor('public/images/wood-plank.jpg', { left: 0, top: 0, width: region.width, height });
console.log(`加工後   rgb(${after.map(Math.round)})`);
