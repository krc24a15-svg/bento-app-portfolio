// 受け取る号館。
//
// **この文字そのものがデータベースに入る（orders.pickup_location）。**
// 英語に変えると、受取口の一覧も号館別の仕分け表も絞り込めなくなり、
// 英語で予約した生徒の弁当が画面に出てこなくなる。だからここは変えない。
export const BUILDINGS = ['2号館', '5号館', '6号館'];

export const BUILDING_LABEL_EN: Record<string, string> = {
  '2号館': '2号館 (Building 2)',
  '5号館': '5号館 (Building 5)',
  '6号館': '6号館 (Building 6)',
};

/** 完了スプラッシュを見せている時間（フェードアウトの時間を含む） */
export const SPLASH_MS = 2500;
/** 消えぎわのフェードにかける時間 */
export const FADE_MS = 650;
