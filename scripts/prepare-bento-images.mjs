
import { readdir, mkdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { processBentoImage, sharpnessScore } from '../lib/bentoImage.mjs';

// 加工前の元写真。1枚3〜5MBあり、公開する必要がないので public の外に置く。
const SRC_DIR = 'photos-src';
const OUT_DIR = path.join('public', 'images');
// 背景を透明にした版。新デザイン（暗い空間に浮かせる見せ方）で使う。
const CUTOUT_DIR = path.join('public', 'images', 'cutout');
const WOOD_TEXTURE = path.join('public', 'images', 'wood.jpg');

// 料理名 → 弁当コード。
// 同じ料理が複数グループに登場する場合は配列で複数コードに書き出す。
const NAME_TO_CODES = {
  'トリプルひれかつ弁当': ['a2'],
  'タルタルチキン竜田弁当': ['a3', 'e2'], // A班とE班の両方に同名で登場する
  'しそ香る鶏もも塩だれ弁当': ['b2'],
  '具沢山天丼': ['b3'],
  'カキ＆白身フライ弁当': ['b4'],
  '鶏もも唐揚げ弁当': ['c2'],
  '本格中華野菜炒め弁当': ['c3'],
  '鶏ささみと茄子の味噌仕立て弁当': ['d2'],
  'だし香る濃口かつ丼': ['d4'],
  'ハンバーグ弁当': ['e3'],
};

// メニュー（bentos テーブル）に無い弁当の写真。
// どの枠に入れるかが決まったら NAME_TO_CODES へ移す。
const UNASSIGNED = [
  '春のホイコーロ弁当',
  'チキン竜田トマトソース弁当',
  '豚バラ白菜弁当',
  '紅鮭炊き込み弁当',
  '鶏むね柚子甘酢あん弁当',
  'あんかけ焼きそば',
  '北海道産じゃがいもと鶏肉の甘辛和え弁当',
];

// 写真が無い枠には仮画像を置く。
// 置かないと next/image が404になり、メニュー画面が崩れて見えるため。
const ALL_CODES = [
  'a1', 'a2', 'a3', 'a4',
  'b1', 'b2', 'b3', 'b4',
  'c1', 'c2', 'c3', 'c4',
  'd1', 'd2', 'd3', 'd4',
  'e1', 'e2', 'e3', 'e4',
];

async function writePlaceholder(code) {
  // 落ち着いた濃色の無地。カード下に弁当名が出るので、絵は入れない。
  await sharp({
    create: {
      width: 1200,
      height: 900,
      channels: 3,
      background: { r: 41, g: 37, b: 36 }, // stone-800
    },
  })
    .jpeg({ quality: 70 })
    .toFile(path.join(OUT_DIR, `${code}.jpg`));
}

// 「料理名.JPG」「料理名2.JPG」を候補として集める。
// 実際のファイルには「春のホイコーロ弁当弁当.JPG」のような表記ゆれがあるので、
// 完全一致ではなく前方一致で拾う。
function pickCandidates(files, name) {
  return files.filter((f) => path.parse(f).name.startsWith(name));
}

/** 候補の中から一番鮮明な写真を選ぶ */
async function pickBest(files, name) {
  const candidates = pickCandidates(files, name);
  if (candidates.length === 0) return null;

  const scored = [];
  for (const file of candidates) {
    const full = path.join(SRC_DIR, file);
    scored.push({ file: full, name: file, score: await sharpnessScore(full) });
  }
  scored.sort((a, b) => b.score - a.score);
  return { best: scored[0], scored };
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  await mkdir(CUTOUT_DIR, { recursive: true });

  const wood = await readFile(WOOD_TEXTURE);
  const files = await readdir(SRC_DIR);
  const report = [];

  for (const [name, codes] of Object.entries(NAME_TO_CODES)) {
    const candidates = pickCandidates(files, name);

    if (candidates.length === 0) {
      report.push({ name, codes: codes.join(','), picked: '(写真なし)', score: '-' });
      continue;
    }

    // 鮮明なほうを採用する
    const scored = [];
    for (const file of candidates) {
      const full = path.join(SRC_DIR, file);
      scored.push({ file: full, name: file, score: await sharpnessScore(full) });
    }
    scored.sort((a, b) => b.score - a.score);
    const best = scored[0];

    const original = await readFile(best.file);

    // 現行デザイン用（木のテーブルに合成）
    const result = await processBentoImage(original, wood);

    // 新デザイン用（背景透明。暗い空間に浮かせて使う）
    // 今動いている画面を壊さないよう、置き換えではなく別に書き出す。
    const cut = await processBentoImage(original, wood, { output: 'cutout' });

    for (const code of codes) {
      await writeFile(path.join(OUT_DIR, `${code}.jpg`), result.data);
      await writeFile(path.join(CUTOUT_DIR, `${code}.${cut.format}`), cut.data);
    }

    report.push({
      name,
      codes: codes.join(','),
      picked: best.name,
      score: scored.map((s) => `${s.name}=${s.score.toFixed(1)}`).join('  '),
      bg: result.replaced
        ? `木目に差し替え（弁当が画面の${Math.round(result.coverage * 100)}%）`
        : '元の背景のまま（切り抜きできず）',
    });
  }

  // 写真が用意できたコードを控えて、残りに仮画像を置く
  const done = new Set(
    report.filter((r) => r.picked !== '(写真なし)').flatMap((r) => r.codes.split(','))
  );
  const missing = ALL_CODES.filter((code) => !done.has(code));

  for (const code of missing) {
    await writePlaceholder(code);
  }

  console.log('\n=== 書き出し結果 ===');
  for (const r of report) {
    console.log(`${r.codes.padEnd(7)} ${r.name}`);
    console.log(`        採用: ${r.picked}`);
    console.log(`        鮮明さ: ${r.score}`);
    if (r.bg) console.log(`        背景: ${r.bg}`);
  }

  console.log(`\n仮画像を置いたコード（写真待ち） ${missing.length}件: ${missing.join(', ')}`);

  // メニュー未登録の弁当も、加工後の見た目を確認できるように書き出す。
  // 枠が決まっていないのでメニューには出ない（プレビュー専用）。
  const candidates = [];
  if (UNASSIGNED.length > 0) {
    console.log('\n=== メニュー未登録（プレビューのみ・献立には出ません）===');

    await mkdir(path.join(OUT_DIR, 'candidates'), { recursive: true });

    for (let i = 0; i < UNASSIGNED.length; i++) {
      const name = UNASSIGNED[i];
      const found = await pickBest(files, name);

      if (!found) {
        console.log(`  ${name} … 写真なし`);
        continue;
      }

      const result = await processBentoImage(await readFile(found.best.file), wood);
      const file = `candidates/${i + 1}.jpg`;
      await writeFile(path.join(OUT_DIR, file), result.data);

      candidates.push({ name, file });
      console.log(`  ${name} … 採用: ${found.best.name}`);
    }
  }

  // 見比べ用のページも書き出しておく
  const card = (src, title, sub) => `  <figure>
    <img src="${src}" alt="${title}">
    <figcaption>${title}<br><small>${sub}</small></figcaption>
  </figure>`;

  const rows = report
    .filter((r) => r.picked !== '(写真なし)')
    .map((r) => card(`/images/${r.codes.split(',')[0]}.jpg`, `${r.codes} ${r.name}`, r.picked))
    .join('\n');

  const candidateRows = candidates
    .map((c) => card(`/images/${c.file}`, c.name, '枠が未設定のため献立には出ていません'))
    .join('\n');

  await writeFile(
    path.join('public', 'images-preview.html'),
    `<!doctype html><meta charset="utf-8"><title>弁当写真プレビュー</title>
<style>
 body{background:#0f172a;color:#e2e8f0;font-family:sans-serif;padding:24px}
 h2{margin-top:36px;border-top:1px solid #334155;padding-top:24px}
 .note{color:#94a3b8;font-size:13px;line-height:1.7}
 .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:20px}
 figure{margin:0}
 img{width:100%;border-radius:12px;display:block}
 figcaption{font-size:13px;padding-top:6px;color:#94a3b8}
</style>
<h1>加工後の弁当写真</h1>

<h2>献立に登録済み（${report.filter((r) => r.picked !== '(写真なし)').length}品）</h2>
<div class="grid">
${rows}
</div>

<h2>枠が未設定（${candidates.length}品）</h2>
<p class="note">
 写真はあるが、A〜Eのどの枠に入れるか決まっていない弁当です。<br>
 生徒のメニューには表示されません。管理画面の「弁当マスタ設定」で
 名前と価格を登録し、この写真をアップロードすると献立に載ります。
</p>
<div class="grid">
${candidateRows}
</div>`,
    'utf8'
  );

  console.log('\nプレビュー: http://localhost:3000/images-preview.html');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
