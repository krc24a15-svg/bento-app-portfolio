
/** 氏名の上限。DBは text なので、極端に長い値を止めるためだけの数字。 */
const NAME_MAX = 50;

/**
 * 氏名を整える。
 *
 * 前後の空白を落とし、間の空白は半角1つにまとめる。
 * 「山田　太郎」（全角スペース）と「山田 太郎」を同じ扱いにするため。
 */
export function normalizeName(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * 氏名の検査。問題があればその文言、無ければ null を返す。
 *
 * 数字は弾くが、それ以外の記号は通す。
 * 「・」「ー」やアルファベットを含む名前は実在するので、
 * ここを厳しくしすぎると本物の名前が登録できなくなる。
 */
export function checkName(raw: unknown): string | null {
  const name = normalizeName(raw);

  if (!name) return 'お名前を入力してください。';
  if (name.length > NAME_MAX) return `お名前は${NAME_MAX}文字までで入力してください。`;

  // 半角・全角どちらの数字も弾く
  if (/[0-9０-９]/.test(name)) return 'お名前に数字は使えません。';

  return null;
}

/**
 * 電話番号を数字だけの形に直す。
 *
 * 「090-1234-5678」「０９０１２３４５６７８」「+81 90-1234-5678」を
 * すべて「09012345678」にそろえる。
 *
 * **保存も照会もこの形で行うこと。**
 * 揃えないと、ハイフン付きで登録した人が
 * ハイフン無しで入力したときに自分の予約を見つけられない。
 */
export function normalizePhone(raw: unknown): string {
  let s = String(raw ?? '').trim();

  // 全角数字 → 半角
  s = s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));

  // 区切りに使われる記号を落とす。
  // 半角ハイフン・各種ダッシュ・長音記号・全角ハイフン・かっこ・空白。
  s = s.replace(/[-‐-―ー－()（）\s]/g, '');

  // 国番号つき
  if (s.startsWith('+81')) s = '0' + s.slice(3);
  else if (s.startsWith('81') && s.length === 12) s = '0' + s.slice(2);

  return s;
}

/**
 * 電話番号の検査。問題があればその文言、無ければ null を返す。
 *
 * 日本の番号は 0 で始まる10桁（固定）か11桁（携帯）。
 * ここを緩くすると、受け取りに来なかった生徒へ連絡できなくなる。
 */
export function checkPhone(raw: unknown): string | null {
  const original = String(raw ?? '').trim();
  if (!original) return '電話番号を入力してください。';

  const phone = normalizePhone(raw);

  if (!/^\d+$/.test(phone)) return '電話番号は数字で入力してください。';
  if (!/^0\d{9,10}$/.test(phone)) {
    return '電話番号は 0 から始まる10桁または11桁で入力してください。';
  }

  return null;
}

/** 学科・学年・クラスが空でないか。中身がマスタに在るかまでは見ていない（点検表 #08）。 */
export function checkStudent(input: {
  department?: unknown;
  grade?: unknown;
  className?: unknown;
}): string | null {
  if (!String(input.department ?? '').trim()) return '学科を選んでください。';
  if (!String(input.grade ?? '').trim()) return '学年を選んでください。';
  if (!String(input.className ?? '').trim()) return 'クラスを選んでください。';
  return null;
}
