// 学科・学年・クラスのマスタデータ。
//
// キーは departments.code（sql/20_departments.sql と同じ値）。
// 以前はキーが学科の表示名そのものだったため、改名するとキーごと
// 変わってしまい、過去の登録データと結びつかなくなる問題があった
// （DB点検表 #05）。不変の code をキーにし、表示名は name に持たせる。
//
// register・confirm・admin系のどこで学科を表示する場合も、
// 生の department 値（＝code）をそのまま出さず、必ず getDepartmentName() を通すこと。

export const departmentData: Record<
  string,
  { name: string; grades: string[]; classes: Record<string, string[]> }
> = {
  it_specialist: {
    name: 'ITスペシャリスト科',
    grades: ['2年', '3年', '4年'],
    classes: { '2年': ['A'], '3年': ['A'], '4年': ['A'] },
  },
  it_engineer: {
    name: 'ITエンジニア科(旧：高度情報処理科)',
    grades: ['1年', '2年', '3年'],
    classes: { '1年': ['B'], '2年': ['B'], '3年': ['B'] },
  },
  info_system: {
    name: '情報システム科',
    grades: ['1年', '2年'],
    classes: { '1年': ['C'], '2年': ['C'] },
  },
  game_creator: {
    name: 'ゲームクリエイター科',
    grades: ['1年', '2年', '3年', '4年'],
    classes: { '1年': ['D', 'E'], '2年': ['D'], '3年': ['D'], '4年': ['D'] },
  },
  design: {
    name: 'Web・CGデザイン科',
    grades: ['1年', '2年', '3年'],
    classes: { '1年': ['F'], '2年': ['F'], '3年': ['F'] },
  },
  global_it_business: {
    name: '国際ITビジネス科(Department of International IT Business)',
    grades: ['1年'],
    classes: { '1年': ['G']},
  },
  architecture: {
    name: '建築設計科',
    grades: ['1年', '2年'],
    classes: { '1年': ['H', 'I'], '2年': ['H', 'I']},
  },
  // interior_design: {
  //   name: 'インテリアデザイン科(旧：建築設計科)',
  //   grades: ['1年', '2年'],
  //   classes: { '1年': ['I'], '2年': ['I'] },
  // },
  architect_senior: {
    name: '建築士専攻科',
    grades: ['1年'],
    classes: { '1年': ['K'] },
  },
  teacher: {
    name: '教員',
    grades: ['-'],
    classes: { '-': ['-'] },
  },
};

/** code から表示名を引く。未知の code はそのまま返す（データ不整合を隠さないため）。 */
export function getDepartmentName(code: string | undefined | null): string {
  if (!code) return '';
  return departmentData[code]?.name ?? code;
}

export function hasGradeAndClass(code: string | undefined | null): boolean {
  if (!code) return true;
  const dept = departmentData[code];
  if (!dept) return true;
  return !(dept.grades.length === 1 && dept.grades[0] === '-');
}

/**
 * 学年とクラスの表示（例：「1年 C組」）。教員は「教員」とだけ出す。
 * 以前は教員が「- -組」と出ていた。
 */
export function formatGradeClass(
  code: string | undefined | null,
  grade: string | undefined | null,
  className: string | undefined | null
): string {
  if (!hasGradeAndClass(code)) return getDepartmentName(code);
  return [grade, className && `${className}組`].filter(Boolean).join(' ');
}

/** サーバー側の検証用。register のプルダウン以外（直接API叩き）で任意の値が来るのを防ぐ。 */
export function isValidDepartmentCode(code: unknown): boolean {
  return typeof code === 'string' && code in departmentData;
}

/**
 * 学年・クラスが、その学科の構成（departments.grades / classes）に実在するか。
 * department が不正な code の場合は呼び出し側で先に isValidDepartmentCode を確認しておくこと
 * （ここでは department 自体の妥当性は見ない）。
 */
export function isValidGradeAndClass(
  department: unknown,
  grade: unknown,
  className: unknown
): boolean {
  if (typeof department !== 'string') return false;
  const dept = departmentData[department];
  if (!dept) return false;

  if (typeof grade !== 'string' || !dept.grades.includes(grade)) return false;
  if (typeof className !== 'string' || !(dept.classes[grade] ?? []).includes(className)) {
    return false;
  }

  return true;
}
