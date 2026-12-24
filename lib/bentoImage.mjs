
import sharp from 'sharp';

// ---- 調整値（見た目を変えたい時はここだけ触る）----------------

export const DEFAULTS = {
  cropRatio: 0.78,   // 中央を何割残すか。小さいほど弁当が大きく写る（背景のある写真だけ）
  width: 1200,
  height: 900,
  quality: 82,

  saturation: 1.22,
  brightness: 1.04,

  // R を持ち上げ B を下げると暖色に寄る。同時にコントラストも少し上がる。
  channelGain: [1.07, 1.01, 0.95],
  channelOffset: [-9, -5, -1],

  sharpenSigma: 1.1,

  // 'wood'   … 木のテーブルの上に置いた写真にする（現行デザイン）
  // 'cutout' … 背景を透明にして弁当だけを切り出す（新デザイン。
  //            暗い空間に浮かせて反射させる見せ方をするため）
  output: 'wood',

  // 切り出した弁当の周囲の余白。0.02 で画像の2%分だけ余白を残す。
  // 反射やぼかしを付ける余地として少しだけ空けておく。
  cutoutPadding: 0.02,

  // 透明な部分がこの割合以上ある写真を「切り抜き済み」とみなす。
  // 角を丸めただけの写真などで、ごくわずかに透明な画素がある場合は背景のある写真として扱う。
  transparentRatio: 0.01,
  // 切り抜き済みの写真を木の上に置くときの、周りの木の見える幅（画像の何割か）
  woodPadding: 0.03,

  replaceBackground: true,
  bgTolerance: 96,     // 机と判定する色の許容範囲
  edgeFeather: 1.0,    // 切り抜き輪郭のぼかし
  shadowBlur: 18,
  shadowOpacity: 0.5,
  shadowOffsetY: 16,
  woodBlur: 1.6,
};

// ---------------------------------------------------------------

/**
 * 画像のうち、透明な画素の割合。
 * 切り抜き済みの写真かどうかの判定に使う。縮小してから数えるので速い。
 */
async function measureTransparency(input) {
  const meta = await sharp(input).metadata();
  if (!meta.hasAlpha) return 0;

  const { data, info } = await sharp(input)
    .rotate()
    .ensureAlpha()
    .resize(320, 320, { fit: 'inside' })
    .raw()
    .toBuffer({ resolveWithObject: true });

  let transparent = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 16) transparent++;
  }
  return transparent / (info.width * info.height);
}

/**
 * 四隅から塗りつぶし（flood fill）で「机」の領域を特定し、
 * 弁当箱だけを 255 とするマスクを作る。
 *
 * ご飯も机と同じくらい白いが、周りを黒い容器に囲まれていて
 * 外側から到達できないので、塗り分けに巻き込まれない。
 */
function buildForegroundMask(data, width, height, tolerance) {
  // 四隅を数十画素ずつ見て、机の代表色を決める
  let sr = 0, sg = 0, sb = 0, n = 0;
  const S = 24;
  for (const [ox, oy] of [[0, 0], [width - S, 0], [0, height - S], [width - S, height - S]]) {
    for (let y = oy; y < oy + S; y++) {
      for (let x = ox; x < ox + S; x++) {
        const i = (y * width + x) * 3;
        sr += data[i]; sg += data[i + 1]; sb += data[i + 2]; n++;
      }
    }
  }
  const br = sr / n, bg = sg / n, bb = sb / n;

  const isTable = (i) => {
    const dr = data[i] - br;
    const dg = data[i + 1] - bg;
    const db = data[i + 2] - bb;
    return Math.sqrt(dr * dr + dg * dg + db * db) < tolerance;
  };

  const background = new Uint8Array(width * height);
  const stack = [];

  const pushIfTable = (x, y) => {
    const p = y * width + x;
    if (background[p]) return;
    if (isTable(p * 3)) {
      background[p] = 1;
      stack.push(p);
    }
  };

  // 画像の縁を起点に、外側から内側へ広げる
  for (let x = 0; x < width; x++) {
    pushIfTable(x, 0);
    pushIfTable(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    pushIfTable(0, y);
    pushIfTable(width - 1, y);
  }

  while (stack.length > 0) {
    const p = stack.pop();
    const x = p % width;
    const y = (p - x) / width;

    if (x > 0) pushIfTable(x - 1, y);
    if (x < width - 1) pushIfTable(x + 1, y);
    if (y > 0) pushIfTable(x, y - 1);
    if (y < height - 1) pushIfTable(x, y + 1);
  }

  const mask = Buffer.alloc(width * height);
  for (let p = 0; p < mask.length; p++) {
    mask[p] = background[p] ? 0 : 255;
  }

  keepLargestBlob(mask, width, height);

  const coverage = mask.reduce((acc, v) => acc + (v ? 1 : 0), 0) / mask.length;
  return { mask, coverage };
}

/**
 * 前景として残った塊のうち、一番大きいものだけを残す。
 *
 * 机の照明ムラなどで、弁当とは無関係な小さな点が前景に混ざることがある。
 * 見た目にはほとんど分からないが、切り出し範囲を求めるときに
 * その点まで含めてしまい、余白が詰まらなくなる。
 */
function keepLargestBlob(mask, width, height) {
  const label = new Int32Array(width * height);
  const stack = [];
  let currentId = 0;
  let bestId = 0;
  let bestSize = 0;

  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || label[start]) continue;

    currentId++;
    let size = 0;
    label[start] = currentId;
    stack.push(start);

    while (stack.length > 0) {
      const p = stack.pop();
      size++;

      const x = p % width;
      const y = (p - x) / width;

      const visit = (nx, ny) => {
        const np = ny * width + nx;
        if (mask[np] && !label[np]) {
          label[np] = currentId;
          stack.push(np);
        }
      };

      if (x > 0) visit(x - 1, y);
      if (x < width - 1) visit(x + 1, y);
      if (y > 0) visit(x, y - 1);
      if (y < height - 1) visit(x, y + 1);
    }

    if (size > bestSize) {
      bestSize = size;
      bestId = currentId;
    }
  }

  for (let p = 0; p < mask.length; p++) {
    if (label[p] !== bestId) mask[p] = 0;
  }
}

/**
 * 弁当（透明度つき、画面いっぱいの大きさ）を木のテーブルの上に置き、影を付ける。
 * 背景のある写真・切り抜き済みの写真の両方で、最後の合成はここを通す。
 *
 * @param {Buffer} rgb    3チャンネルの画素（width×height）
 * @param {Buffer} alpha  1チャンネルの透明度（width×height、255が弁当）
 */
async function placeOnWood(rgb, alpha, width, height, woodInput, opt) {
  const raw1 = { raw: { width, height, channels: 1 } };

  // toColourspace('b-w') が無いと、sharp が1チャンネルの画像を
  // sRGB（3チャンネル）に昇格させて返してしまい、
  // アルファとして継ぎ足す値がずれて絵が壊れる。
  const feathered = await sharp(alpha, raw1)
    .blur(opt.edgeFeather)
    .toColourspace('b-w')
    .raw()
    .toBuffer();

  const shadowAlpha = await sharp(alpha, raw1)
    .blur(opt.shadowBlur)
    .linear(opt.shadowOpacity, 0)
    .toColourspace('b-w')
    .raw()
    .toBuffer();

  if (feathered.length !== width * height || shadowAlpha.length !== width * height) {
    throw new Error('マスクのチャンネル数が想定と異なります');
  }

  // 弁当箱（切り抜き済み・輪郭ぼかし入り）
  const foreground = await sharp(rgb, { raw: { width, height, channels: 3 } })
    .joinChannel(feathered, raw1)
    .png()
    .toBuffer();

  // 箱の輪郭をぼかした黒＝影。これが無いと弁当が宙に浮いて見える。
  const shadow = await sharp({
    create: { width, height, channels: 3, background: { r: 0, g: 0, b: 0 } },
  })
    .joinChannel(shadowAlpha, raw1)
    .png()
    .toBuffer();

  // 木目は少しぼかすと、手前の弁当が引き立つ
  const wood = await sharp(woodInput)
    .resize(width, height, { fit: 'cover' })
    .blur(opt.woodBlur)
    .toBuffer();

  // 合成すると透明度チャンネルが付いて4チャンネルで返ってくる。
  // このあと3チャンネル前提で読み直すので、ここで必ず落としておく。
  const { data: buffer, info } = await sharp(wood)
    .composite([
      { input: shadow, top: opt.shadowOffsetY, left: 0 },
      { input: foreground, top: 0, left: 0 },
    ])
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  if (info.channels !== 3) {
    throw new Error(`合成結果が想定外のチャンネル数です: ${info.channels}`);
  }

  return buffer;
}

/** 背景のある写真：白い机を切り抜いて木のテーブルの上に合成する */
async function compositeOnWood(rgb, width, height, woodInput, opt) {
  const { mask, coverage } = buildForegroundMask(rgb, width, height, opt.bgTolerance);

  // 切り抜きが明らかに破綻している場合（背景を拾えなかった／拾いすぎた）は
  // 合成せず元の写真をそのまま使う。不自然な画像を出すよりマシなので。
  if (coverage > 0.95 || coverage < 0.15) {
    return { buffer: rgb, replaced: false, coverage };
  }

  const buffer = await placeOnWood(rgb, mask, width, height, woodInput, opt);
  return { buffer, replaced: true, coverage };
}

/** マスクから弁当が写っている範囲（外接矩形）を求める */
function maskBounds(mask, width, height) {
  let minX = width, minY = height, maxX = -1, maxY = -1;

  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      if (mask[row + x]) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < 0) return null;
  return { minX, minY, maxX, maxY };
}

/**
 * 切り抜き済みの写真から、弁当の写っている範囲（透明でない部分）だけを取り出す。
 * 周りに透明な余白が広く残っていても、弁当を同じ大きさで扱えるようにするため。
 *
 * @returns {Promise<{ rgb: Buffer, alpha: Buffer, width: number, height: number }>}
 */
async function readCutout(input) {
  const { data, info } = await sharp(input)
    .rotate()
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  const alphaMask = Buffer.alloc(width * height);
  for (let p = 0; p < alphaMask.length; p++) {
    alphaMask[p] = data[p * 4 + 3] >= 16 ? 255 : 0;
  }

  const bounds = maskBounds(alphaMask, width, height);
  if (!bounds) throw new Error('写真が全部透明です');

  const region = {
    left: bounds.minX,
    top: bounds.minY,
    width: bounds.maxX - bounds.minX + 1,
    height: bounds.maxY - bounds.minY + 1,
  };

  const trimmed = await sharp(data, { raw: { width, height, channels: 4 } })
    .extract(region)
    .png()
    .toBuffer();

  return { trimmed, width: region.width, height: region.height };
}

/**
 * 切り抜き済みの写真：透明な余白を詰めて、木のテーブルの真ん中に置く。
 * 机を探す処理（塗りつぶし）は通さない。周囲の切り落とし（cropRatio）もしない。
 * 切り抜き済みの写真は弁当箱がふちまで写っているので、切り落とすと箱が欠ける。
 */
async function cutoutOnWood(input, woodInput, opt) {
  const W = opt.width;
  const H = opt.height;
  const { trimmed } = await readCutout(input);

  // 周りに木が少し見える大きさまで縮めて、真ん中に置く
  const boxW = Math.round(W * (1 - opt.woodPadding * 2));
  const boxH = Math.round(H * (1 - opt.woodPadding * 2));

  const { data: fitted, info } = await sharp(trimmed)
    .resize(boxW, boxH, { fit: 'inside' })
    .png()
    .toBuffer({ resolveWithObject: true });

  const left = Math.round((W - info.width) / 2);
  const top = Math.round((H - info.height) / 2);

  // 画面いっぱいの透明な板に置き直し、色（3チャンネル）と透明度（1チャンネル）に分ける
  const { data: canvas, info: cinfo } = await sharp({
    create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: fitted, left, top }])
    .raw()
    .toBuffer({ resolveWithObject: true });

  if (cinfo.channels !== 4) {
    throw new Error(`切り抜き写真の読み込みで想定外のチャンネル数です: ${cinfo.channels}`);
  }

  const rgb = Buffer.alloc(W * H * 3);
  const alpha = Buffer.alloc(W * H);
  let covered = 0;
  for (let p = 0; p < W * H; p++) {
    rgb[p * 3] = canvas[p * 4];
    rgb[p * 3 + 1] = canvas[p * 4 + 1];
    rgb[p * 3 + 2] = canvas[p * 4 + 2];
    alpha[p] = canvas[p * 4 + 3];
    if (alpha[p] >= 16) covered++;
  }

  const buffer = await placeOnWood(rgb, alpha, W, H, woodInput, opt);
  return { buffer, coverage: covered / (W * H) };
}

/**
 * 背景を透明にして弁当だけを切り出す（背景のある写真から）。
 *
 * 暗い空間に浮かせる見せ方をするため、机も木目も入れない。
 * 余白も詰めるので、画面上で弁当を大きく扱える。
 * 透明度を保てて軽い WebP で返す（同じ絵を PNG にすると数倍重い）。
 */
async function cutout(rgb, width, height, opt) {
  const { mask, coverage } = buildForegroundMask(rgb, width, height, opt.bgTolerance);

  if (coverage > 0.95 || coverage < 0.15) {
    return null; // 切り抜きに失敗。呼び出し元で従来の処理に切り替える
  }

  const bounds = maskBounds(mask, width, height);
  if (!bounds) return null;

  const pad = Math.round(Math.max(width, height) * opt.cutoutPadding);
  const left = Math.max(0, bounds.minX - pad);
  const top = Math.max(0, bounds.minY - pad);
  const right = Math.min(width - 1, bounds.maxX + pad);
  const bottom = Math.min(height - 1, bounds.maxY + pad);
  const region = { left, top, width: right - left + 1, height: bottom - top + 1 };

  const raw1 = { raw: { width, height, channels: 1 } };
  const raw3 = { raw: { width, height, channels: 3 } };

  // 色補正を先にかけてから透明度を付ける。
  // 逆順にすると補正処理で透明部分の色がにじみ出る。
  const graded = await sharp(rgb, raw3)
    .modulate({ saturation: opt.saturation, brightness: opt.brightness })
    .linear(opt.channelGain, opt.channelOffset)
    .sharpen({ sigma: opt.sharpenSigma })
    .toColourspace('srgb')
    .raw()
    .toBuffer();

  const alpha = await sharp(mask, raw1)
    .blur(opt.edgeFeather)
    .toColourspace('b-w')
    .raw()
    .toBuffer();

  // joinChannel と extract を同じ処理に並べると extract が無視されるため、
  // 透明度を付けた画像を一度作ってから、別の処理として切り出す。
  const withAlpha = await sharp(graded, raw3)
    .joinChannel(alpha, raw1)
    .png()
    .toBuffer();

  const data = await sharp(withAlpha)
    .extract(region)
    .webp({ quality: 86, alphaQuality: 90 })
    .toBuffer();

  return { data, replaced: true, coverage, format: 'webp' };
}

/**
 * 切り抜き済みの写真を、新デザイン用（背景透明）に書き出す。
 * もう切り抜いてあるので、余白を詰めて色補正をかけるだけ。
 */
async function cutoutFromTransparent(input, opt) {
  const { trimmed } = await readCutout(input);

  const { data: rgbaRaw, info } = await sharp(trimmed)
    .resize(opt.width, opt.height, { fit: 'inside' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  const raw1 = { raw: { width, height, channels: 1 } };
  const raw3 = { raw: { width, height, channels: 3 } };

  const rgb = Buffer.alloc(width * height * 3);
  const alpha = Buffer.alloc(width * height);
  for (let p = 0; p < width * height; p++) {
    rgb[p * 3] = rgbaRaw[p * 4];
    rgb[p * 3 + 1] = rgbaRaw[p * 4 + 1];
    rgb[p * 3 + 2] = rgbaRaw[p * 4 + 2];
    alpha[p] = rgbaRaw[p * 4 + 3];
  }

  const graded = await sharp(rgb, raw3)
    .modulate({ saturation: opt.saturation, brightness: opt.brightness })
    .linear(opt.channelGain, opt.channelOffset)
    .sharpen({ sigma: opt.sharpenSigma })
    .toColourspace('srgb')
    .raw()
    .toBuffer();

  const data = await sharp(graded, raw3)
    .joinChannel(alpha, raw1)
    .webp({ quality: 86, alphaQuality: 90 })
    .toBuffer();

  return { data, replaced: true, coverage: null, format: 'webp', source: 'cutout' };
}

/** 仕上げ：色補正・輪郭の強調・JPEG 圧縮。どちらの写真も最後にここを通す */
async function finishJpeg(rgb, opt) {
  // 色補正は合成後にかける。弁当と木目の色味が揃って一体感が出る。
  return sharp(rgb, {
    raw: { width: opt.width, height: opt.height, channels: 3 },
  })
    .modulate({ saturation: opt.saturation, brightness: opt.brightness })
    .linear(opt.channelGain, opt.channelOffset)
    .sharpen({ sigma: opt.sharpenSigma })
    .jpeg({ quality: opt.quality, mozjpeg: true })
    .toBuffer();
}

/**
 * 弁当写真を1枚加工する。
 *
 * @param {Buffer|string} input   元の写真（バッファまたはファイルパス）
 * @param {Buffer|string} wood    木目テクスチャ
 * @param {object} [overrides]    DEFAULTS を上書きしたい項目
 * @returns {Promise<{ data: Buffer, replaced: boolean, coverage: number|null,
 *                     format: 'jpeg'|'webp', source: 'photo'|'cutout' }>}
 *   source … 'photo' は背景のある写真、'cutout' は切り抜き済みの写真として扱ったもの
 */
export async function processBentoImage(input, wood, overrides = {}) {
  const opt = { ...DEFAULTS, ...overrides };

  // ---- 切り抜き済みの写真（背景が透明） ----
  const transparency = await measureTransparency(input);

  if (transparency >= opt.transparentRatio) {
    if (opt.output === 'cutout') {
      return cutoutFromTransparent(input, opt);
    }

    if (opt.replaceBackground && wood) {
      const { buffer, coverage } = await cutoutOnWood(input, wood, opt);
      const data = await finishJpeg(buffer, opt);
      return { data, replaced: true, coverage, format: 'jpeg', source: 'cutout' };
    }
    // 木目を使わない設定のときは、透明な部分を白で埋めて下の通常処理へ
  }

  // ---- 背景のある写真 ----
  const image = sharp(input).rotate(); // EXIFの回転情報を反映
  const meta = await image.metadata();

  const cropWidth = Math.round(meta.width * opt.cropRatio);
  const cropHeight = Math.round(meta.height * opt.cropRatio);

  let rgb = await image
    .flatten({ background: '#ffffff' })
    .extract({
      left: Math.round((meta.width - cropWidth) / 2),
      top: Math.round((meta.height - cropHeight) / 2),
      width: cropWidth,
      height: cropHeight,
    })
    .resize(opt.width, opt.height, { fit: 'cover' })
    .removeAlpha()
    .raw()
    .toBuffer();

  if (rgb.length !== opt.width * opt.height * 3) {
    throw new Error('写真の読み込みで想定外のチャンネル数になりました');
  }

  // 背景を透明にする場合はここで完結する
  if (opt.output === 'cutout') {
    const result = await cutout(rgb, opt.width, opt.height, opt);
    if (result) return { ...result, source: 'photo' };
    // 切り抜けなかった場合は下の通常処理（木目合成）に落とす
  }

  let replaced = false;
  let coverage = null;

  if (opt.replaceBackground && wood) {
    const result = await compositeOnWood(rgb, opt.width, opt.height, wood, opt);
    rgb = result.buffer;
    replaced = result.replaced;
    coverage = result.coverage;
  }

  const data = await finishJpeg(rgb, opt);
  return { data, replaced, coverage, format: 'jpeg', source: 'photo' };
}

/** 写真のピント・手ブレを数値化する（大きいほど鮮明） */
export async function sharpnessScore(input) {
  const { channels } = await sharp(input)
    .rotate()
    .greyscale()
    .resize(800, 600, { fit: 'inside' })
    .convolve({ width: 3, height: 3, kernel: [0, 1, 0, 1, -4, 1, 0, 1, 0] })
    .stats();

  return channels[0].stdev;
}
