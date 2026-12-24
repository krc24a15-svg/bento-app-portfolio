export type Schedule = {
  date: string;     // 表示用 '8/1 (金)'
  isoDate: string;
  dayOfWeek: string;
  group: string;
  isAvailable: boolean;
};

// 献立グループ。
// 管理画面の弁当マスタ（A〜E × 4枠）と対応する。
const GROUPS = ['A', 'B', 'C', 'D', 'E'];

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** いまの瞬間を、日本時間の暦日として getUTCX で読めるようにした Date */
function nowInJst(): Date {
  return new Date(Date.now() + JST_OFFSET_MS);
}

// グループ回りの基準日。
// この日を A として、平日を1日進むごとに
// A → B → C → D → E → A… と巡回する。
//
// ここを変えると献立の巡回がずれるので、
// 運用開始後は触らないこと。
const ROTATION_EPOCH = new Date(Date.UTC(2026, 3, 1)); // 2026/4/1（日本時間の暦日として）

const DAY_NAMES = [
  '日',
  '月',
  '火',
  '水',
  '木',
  '金',
  '土',
];

/**
 * 日付をその日の00:00にそろえる（日本時間の暦日として）
 */
function toDayStart(d: Date): Date {
  return new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
  );
}

function isoToUtcDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);

  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

/**
 * 平日かどうか（日本時間の暦日として）
 *
 * 土日を除く。
 * 祝日・学校独自の休業日は closed_dates 側で判定する。
 */
function isWeekday(d: Date): boolean {
  const dow = d.getUTCDay();

  return dow !== 0 && dow !== 6;
}

/**
 * Date を 'YYYY-MM-DD' にする（日本時間の暦日）。
 */
function toIsoDate(d: Date): string {
  return [
    d.getUTCFullYear(),
    String(d.getUTCMonth() + 1).padStart(2, '0'),
    String(d.getUTCDate()).padStart(2, '0'),
  ].join('-');
}

/**
 * from から to（を含まない）までの、実際に開いていた平日の数を数える。
 *
 * 土日に加えて、closedDates に入っている日も数えない。
 * 献立のローテーションは「実際に開いた日」を1コマとして進むので、
 * 休業日をはさむと、そのぶん次に開く日のグループが1つ後ろへずれる
 * （休業日はローテーションを消費しない）。
 *
 * 例（8/12を休業にした場合）：
 *   8/10→A　8/11→B　8/12→休業　8/13→C　8/14→D　8/15→E　8/18→A
 */
function countOpenWeekdaysBetween(
  from: Date,
  to: Date,
  closedDates: ReadonlySet<string>
): number {
  const start = toDayStart(from);
  const end = toDayStart(to);

  if (end <= start) {
    return 0;
  }

  let count = 0;
  const cursor = new Date(start);

  while (cursor < end) {
    if (isWeekday(cursor) && !closedDates.has(toIsoDate(cursor))) {
      count++;
    }

    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return count;
}

/**
 * 日付ごとの献立の指定（sql/29_menu_overrides.sql）。
 *
 * 「この日はC」と指定すると、**その日を起点に巡回を数え直す**。
 * 指定より前の日は、さらに前の指定（無ければ基準日）から数える。
 */
export type MenuOverride = {
  /** 'YYYY-MM-DD' */
  date: string;
  /** 'A'〜'E' */
  group: string;
};

/**
 * その日に効いている指定（その日以前で、いちばん近いもの）を探す。
 * 1つも無ければ null。
 */
export function findActiveOverride(
  isoDate: string,
  overrides: MenuOverride[] = []
): MenuOverride | null {
  let found: MenuOverride | null = null;

  for (const o of overrides) {
    if (!o?.date || !o?.group) continue;
    if (o.date > isoDate) continue;
    if (!found || o.date > found.date) found = o;
  }

  return found;
}

/**
 * その日にどの献立グループが出るかを返す。
 *
 * closedDates を渡さない場合（呼び出し忘れ）は、休業日を考慮せず
 * カレンダー通りに数える。休業日が挟まっているとその分だけずれるので、
 * 休業日運用をするなら必ず渡すこと。
 *
 * overrides を渡すと、その日以前でいちばん近い指定を起点にして数える。
 * 渡さなければ今までどおり基準日（ROTATION_EPOCH）から数える。
 *
 * 起点にした日ちょうどは、数えた販売日が0なので指定したグループがそのまま出る。
 *
 * **date は Date.UTC(year, month, day) で作ること。**
 * この関数より下の内部処理はすべて getUTCX で読む決め事なので、
 * `new Date(year, month, day)`（ローカル時刻のコンストラクタ）で作ると、
 * 実行環境のタイムゾーンによっては前後の日にずれる。
 */
export function getGroupForDate(
  date: Date,
  closedDates: string[] = [],
  overrides: MenuOverride[] = []
): string {
  const closedSet = new Set(closedDates);

  const active = findActiveOverride(toIsoDate(toDayStart(date)), overrides);

  // 起点と、そこから数え始めるグループ。
  // 指定が無ければ、今までどおり基準日の A から。
  const from = active ? isoToUtcDate(active.date) : ROTATION_EPOCH;
  const offset = active ? Math.max(0, GROUPS.indexOf(active.group)) : 0;

  const index =
    (countOpenWeekdaysBetween(from, date, closedSet) + offset) % GROUPS.length;

  return GROUPS[index];
}

/* ------------------------------------------------------------------
 * 受付の締切
 *
 * 受取日の前日 13:20 まで。
 *
 * 例：
 * 8/9(木) の弁当
 * → 8/8(水) 13:20 が締切
 *
 * これを過ぎた日は予約・キャンセル不可。
 * ------------------------------------------------------------------ */

const JST_OFFSET_HOURS = 9;

/**
 * 受取日の何日前が締切か。
 *
 * 1 = 前日
 */
export const DEADLINE_DAYS_BEFORE = 1;

/**
 * 締切時刻
 */
export const DEADLINE_HOUR = 13;
export const DEADLINE_MINUTE = 20;

function parseIsoDate(
  isoDate: string
): [number, number, number] | null {
  const match =
    /^(\d{4})-(\d{2})-(\d{2})$/.exec(
      isoDate.trim()
    );

  if (!match) {
    return null;
  }

  return [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
  ];
}

export function getOrderDeadline(
  isoDate: string
): Date | null {
  const parts =
    parseIsoDate(isoDate);

  if (!parts) {
    return null;
  }

  const [
    year,
    month,
    day,
  ] = parts;

  return new Date(
    Date.UTC(
      year,
      month - 1,
      day -
        DEADLINE_DAYS_BEFORE,
      DEADLINE_HOUR -
        JST_OFFSET_HOURS,
      DEADLINE_MINUTE
    )
  );
}

/**
 * その受取日がまだ受付中か。
 *
 * 予約・キャンセルの両方に使う。
 */
export function isOrderable(
  isoDate: string,
  now: Date = new Date()
): boolean {
  const deadline =
    getOrderDeadline(isoDate);

  if (!deadline) {
    return false;
  }

  return (
    now.getTime() <
    deadline.getTime()
  );
}

export function isPickupTimeOver(
  isoDate: string,
  now: Date = new Date()
): boolean {
  const parts =
    parseIsoDate(isoDate);

  if (!parts) {
    return false;
  }

  const [year, month, day] =
    parts;

  const end = new Date(
    Date.UTC(
      year,
      month - 1,
      day,
      DEADLINE_HOUR -
        JST_OFFSET_HOURS,
      DEADLINE_MINUTE
    )
  );

  return (
    now.getTime() >=
    end.getTime()
  );
}

/**
 * 取りに来なかった予約か。
 *
 * 受け取っていない（pending）まま
 * その日の受け渡しが終わったもの。
 *
 * 生徒の画面・予約者一覧・受取口で
 * 同じ判定を使う。
 */
export function isNoShow(
  isoDate: string,
  status: string,
  now: Date = new Date()
): boolean {
  if (status === 'completed') {
    return false;
  }

  return isPickupTimeOver(
    isoDate,
    now
  );
}

/**
 * 日本時間での「今日」を
 * 'YYYY-MM-DD' で返す。
 */
export function getTodayIsoInJst(
  now: Date = new Date()
): string {
  const jst = new Date(
    now.getTime() +
      JST_OFFSET_MS
  );

  return [
    jst.getUTCFullYear(),
    String(
      jst.getUTCMonth() + 1
    ).padStart(2, '0'),
    String(
      jst.getUTCDate()
    ).padStart(2, '0'),
  ].join('-');
}

export function formatPickupDate(
  isoDate: string
): string {
  const parts =
    parseIsoDate(isoDate);

  if (!parts) {
    return isoDate;
  }

  const [
    year,
    month,
    day,
  ] = parts;

  const d = new Date(
    Date.UTC(
      year,
      month - 1,
      day
    )
  );

  return `${month}/${day} (${DAY_NAMES[d.getUTCDay()]})`;
}

/**
 * 締切を
 *
 * '8/4 (火) 13:20'
 *
 * の形で返す。
 */
export function formatDeadline(
  isoDate: string
): string {
  const deadline =
    getOrderDeadline(isoDate);

  if (!deadline) {
    return '';
  }

  const jst = new Date(
    deadline.getTime() +
      JST_OFFSET_MS
  );

  const month =
    jst.getUTCMonth() + 1;

  const date =
    jst.getUTCDate();

  const dayName =
    DAY_NAMES[
      jst.getUTCDay()
    ];

  const hour =
    String(
      jst.getUTCHours()
    ).padStart(2, '0');

  const minute =
    String(
      jst.getUTCMinutes()
    ).padStart(2, '0');

  return `${month}/${date} (${dayName}) ${hour}:${minute}`;
}

export const ORDERABLE_DAYS = 4;

/**
 * 「販売がここで途切れている」と見なす空きの長さ（暦日）。
 *
 * 次の販売日までこの日数以上あいていたら、その先は
 * 長期休業（夏休み・予約受付停止期間）とみなして探索を打ち切る。
 * 休業をまたいで先の販売日を拾ってこないための、唯一の歯止め。
 *
 * なぜ「連続した休業日の数」ではなく「次の販売日までの空き」で見るか：
 * 土日・祝日・休業日を区別せずに済むから。
 * 金→月は2日、祝日1日はさんでも1〜3日なので普通にまたぐ。
 * 夏休みは数週間あくので必ず引っかかる。
 * 判定材料が1つで済むぶん、運用中に「なぜこの日が出ないのか」を
 * 追いやすい。
 *
 * 7日という数字：土日＋祝日が最大限重なっても届く長さ。
 * ここを大きくすると連休をまたいで先の予約が入るようになる。
 * 弁当の廃止・販売中止が起きたときに一人ひとり連絡が要るので、
 * 安易に増やさないこと。
 */
const SUSPEND_GAP_DAYS = 7;

/**
 * 探索を打ち切る暦日数。
 *
 * 実際の歯止めは SUSPEND_GAP_DAYS の方で、こちらは
 * 無限ループを避けるためだけの保険。通常は到達しない
 * （3販売日ぶんなら、土日をはさんでも10日もあれば足りる）。
 */
const MAX_SEARCH_DAYS = 30;

/**
 * 管理側（発注集計・予約者一覧・FAX送信票・号館別仕分け表）が扱う受取日の一覧。
 *
 * **生徒側と必ず同じ集合になるよう、generateUpcomingSchedules から作ること。**
 * 以前は管理画面が独自に「3営業日そろうまで翌日へ進む」計算を持っていて、
 * 長期休業をまたぐかどうかのルールが生徒側と食い違っていた。
 * 夏休みのまん中に管理画面を開くと、生徒は誰も予約できないのに
 * 休み明けの日が受取日の候補に出る、という状態になる。
 *
 * 生徒側との違いは2つだけ。どちらも意図的なもの。
 *
 * 1. **本日を含める。**
 *    生徒にとって本日は締切（前日13:20）を過ぎていて予約できないが、
 *    受け渡し・仕分け・当日の集計はまさに本日ぶんを扱う。
 *
 * 2. **締切を過ぎた日も含める。**
 *    発注は締切のあとに行う作業。13:20を過ぎた瞬間に翌日ぶんが確定し、
 *    そこで集計してFAXを送る。`isAvailable`（＝まだ予約できる）で
 *    絞ってしまうと、**いちばん発注したい日が候補から消える。**
 *
 * 休業日は除く。長期休業をまたがないルールは generateUpcomingSchedules
 * のものをそのまま引き継ぐ。
 */
export function getAdminPickupDates(closedDates: string[] = []): string[] {
  const closedSet = new Set(closedDates);
  const dates: string[] = [];

  // 本日。販売日（平日かつ休業日でない）ならいちばん上に置く
  const today = getTodayIsoInJst();
  const parts = parseIsoDate(today);

  if (parts) {
    const [year, month, day] = parts;
    const todayDate = new Date(Date.UTC(year, month - 1, day));

    if (isWeekday(todayDate) && !closedSet.has(today)) {
      dates.push(today);
    }
  }

  // 明日以降。休業日だけ落とし、締切切れは残す（上の 2. の理由）
  for (const schedule of generateUpcomingSchedules(closedDates)) {
    if (!closedSet.has(schedule.isoDate)) {
      dates.push(schedule.isoDate);
    }
  }

  return dates;
}

/**
 * 直近の注文可能日（営業日）を生成する。
 *
 * 考え方：
 * 「3件になるまで先を探しに行く」のではなく、
 * 学校の営業スケジュールが続いているあいだだけ先へ進む。
 * 3件（ORDERABLE_DAYS）は上限であって、ノルマではない。
 *
 * ルール：
 * ・今日の弁当は表示しない（締切が前日13:20のため、そもそも取れない）
 * ・販売日 ＝ 平日 かつ closed_dates に無い日
 * ・明日から1日ずつ先を見て、販売日を集める
 * ・次の販売日まで SUSPEND_GAP_DAYS 以上あいたら、そこから先は
 *   長期休業とみなして打ち切る。休業をまたいで先の販売日は拾わない
 * ・予約できる日が ORDERABLE_DAYS 件そろっても打ち切る
 *
 * なぜ休業をまたがないか：
 * 夏休みをまたいで9月分まで予約できてしまうと、
 * 弁当の廃止・その日は販売できない となったときに
 * 一人ひとり連絡が要る。予約が入る範囲を、
 * 変更が起きても電話で追える近さに保つため。
 *
 * 返り値には、予約できない日も混じる：
 * ・締切を過ぎた販売日 → isAvailable: false（「受付終了」）
 * ・あいだにはさまる休業日の平日 → isAvailable: false（「休業日」）
 * 黙って消すと、抜けているように見えて不安になるので、
 * 呼び出し側で理由つきに見せられるようにしてある。
 * ただし打ち切りの原因になった長期休業ぶんは返さない
 * （夏休みの休業日が延々と並んでも意味がないため）。
 *
 * @param closedDates
 * Supabaseから取得した休業日
 * ('YYYY-MM-DD') の配列
 */
export function generateUpcomingSchedules(
  closedDates: string[] = [],
  overrides: MenuOverride[] = []
): Schedule[] {
  const schedules: Schedule[] = [];
  const today = nowInJst();
  const closedSet = new Set(closedDates);

  const toSchedule = (d: Date, isAvailable: boolean): Schedule => {
    const dayName = DAY_NAMES[d.getUTCDay()];

    return {
      date: `${d.getUTCMonth() + 1}/${d.getUTCDate()} (${dayName})`,
      isoDate: toIsoDate(d),
      dayOfWeek: dayName,
      group: getGroupForDate(d, closedDates, overrides),
      isAvailable,
    };
  };

  // 次の販売日までに何日あいたか。
  // SUSPEND_GAP_DAYS に届いた時点で長期休業と判断する。
  let gap = 0;

  // 販売日と販売日のあいだにはさまる休業日（平日のみ）。
  // 次の販売日が見つかった時点で schedules に流し込む。
  // 打ち切りになった場合は流し込まれないまま捨てられるので、
  // 夏休みの入口の休業日が末尾に並び続けることがない。
  let pendingClosed: Schedule[] = [];

  let availableCount = 0;

  for (let dayOffset = 1; dayOffset <= MAX_SEARCH_DAYS; dayOffset++) {
    const targetDate = new Date(today);
    targetDate.setUTCDate(today.getUTCDate() + dayOffset);

    const isoDate = toIsoDate(targetDate);

    // 土日も休業日も、まとめて「販売日ではない日」として同じに扱う。
    // ここを区別しないのが肝で、おかげで
    // 「土日はまたぐが夏休みはまたがない」が空きの長さだけで決まる。
    const isSaleDay =
      isWeekday(targetDate) && !closedSet.has(isoDate);

    if (!isSaleDay) {
      gap++;

      // ここから先は長期休業。休業明けの販売日は拾わない
      if (gap >= SUSPEND_GAP_DAYS) break;

      // 平日の休業日だけは、理由を見せるために控えておく。
      // 土日はもともと候補に出さないので黙って飛ばす。
      if (isWeekday(targetDate)) {
        pendingClosed.push(toSchedule(targetDate, false));
      }

      continue;
    }

    // 販売日に着いた。手前の休業日ごと確定させる
    gap = 0;
    schedules.push(...pendingClosed, toSchedule(targetDate, isOrderable(isoDate)));
    pendingClosed = [];

    // 予約できる日が必要数そろったら、そこで打ち切る。
    // 締切を過ぎた販売日は数に入れない（並べはするが選べないので）。
    if (isOrderable(isoDate)) {
      availableCount++;

      if (availableCount >= ORDERABLE_DAYS) break;
    }
  }

  return schedules;
}