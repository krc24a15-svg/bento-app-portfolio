
export type DismissableNotice = {
  id?: string | number | null;
  text: string;
};

export type NoticePriority = 'high' | 'normal' | 'low';

/** 並べ替えの重み。小さいほど上。 */
const PRIORITY_RANK: Record<NoticePriority, number> = { high: 0, normal: 1, low: 2 };

export const PRIORITY_LABEL: Record<NoticePriority, string> = {
  high: '重要',
  normal: '通常',
  low: '参考',
};

/** 未知の値・未設定は通常として扱う（列を足す前の行が来ても壊れないように） */
export function noticePriority(row: { priority?: string | null }): NoticePriority {
  const v = row.priority;
  return v === 'high' || v === 'low' ? v : 'normal';
}

/** 管理画面から保存されるお知らせ1件ぶん */
export type NoticeRecord = DismissableNotice & {
  enabled?: boolean | null;
  start_date?: string | null;
  end_date?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  priority?: string | null;
};

/**
 * 重要度→新しい順に並べる。
 *
 * **DBの ORDER BY では並べられない。**
 * priority は文字列なので、SQLで並べると 'high' < 'low' < 'normal' の
 * アルファベット順になって意図と食い違う。件数は数件なので取得後に並べる。
 *
 * 管理画面・ダッシュボード・お品書きの3か所で同じ順にすること。
 * ばらばらだと「管理画面で上にあるのに、生徒には下に出る」が起きる。
 */
export function sortNotices<T extends NoticeRecord & { created_at?: string | null }>(
  rows: T[]
): T[] {
  return [...rows].sort((a, b) => {
    const byRank = PRIORITY_RANK[noticePriority(a)] - PRIORITY_RANK[noticePriority(b)];
    if (byRank !== 0) return byRank;

    // 同じ重要度なら新しい順
    return String(b.created_at ?? '').localeCompare(String(a.created_at ?? ''));
  });
}

export function isNoticeActive(row: NoticeRecord, now: Date = new Date()): boolean {
  if (!row.enabled) return false;
  if (!row.text || !row.text.trim()) return false;

  const start = row.start_date || row.startDate;
  const end = row.end_date || row.endDate;

  // 'YYYY-MM-DD' を日本時間の時刻に直す。時刻付きで来た場合はそのまま使う
  const jst = (value: string, endOfDay: boolean): Date => {
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value.trim());

    if (!dateOnly) return new Date(value);

    return new Date(`${value.trim()}T${endOfDay ? '23:59:59' : '00:00:00'}+09:00`);
  };

  if (start && jst(String(start), false) > now) return false;
  if (end && jst(String(end), true) < now) return false;

  return true;
}

/**
 * 見せ方。同じお知らせでも、閉じた記録は別々に持つ。
 *
 *   modal  … お品書き（/menu/[date]）で最初に出す中央モーダル
 *   banner … ダッシュボードに並べる帯
 *
 * 分けているのは、お品書きでモーダルを閉じた人にも
 * ダッシュボードでは帯として見えていてほしいから。
 * 同じキーにすると、一度閉じただけでどこにも出なくなる。
 */
export type NoticeSurface = 'modal' | 'banner';

/**
 * 記録に使うキー。
 *
 * **id と本文の両方を含めること。**
 *
 * 以前は `id ?? text` としていたが、これは間違いだった。
 * 管理画面のお知らせは同じ行を上書き保存する（id が変わらない）ので、
 * id だけを見ていると、本文を書き換えても同じキーのまま。
 * 一度 × で閉じた人には、**新しいお知らせが二度と出なくなっていた。**
 *
 * 本文も入れておけば、書き換えた時点で別のキーになり、閉じた人にも出る。
 * 同じ内容で保存し直しただけなら、キーも同じなので閉じたままになる（これは正しい）。
 */
function noticeKey(n: DismissableNotice, surface: NoticeSurface): string {
  return `bento.notice.${surface}.${n.id ?? ''}.${n.text}`;
}

/**
 * すでに閉じられているか。
 *
 * プライベートモードなどで localStorage が触れないことがある。
 * お知らせが出せないより、毎回出るほうがまだ良いので握りつぶす。
 */
export function isNoticeDismissed(
  n: DismissableNotice,
  surface: NoticeSurface = 'modal'
): boolean {
  try {
    return localStorage.getItem(noticeKey(n, surface)) === '1';
  } catch {
    return false;
  }
}

export function rememberNoticeDismissed(
  n: DismissableNotice,
  surface: NoticeSurface = 'modal'
): void {
  try {
    localStorage.setItem(noticeKey(n, surface), '1');
  } catch {
    /* 保存できなくても表示自体は続けられる */
  }
}

const MODAL_SHOWN_KEY = 'bento.notice.modal.shownThisSession';

export function hasShownNoticeModalThisSession(): boolean {
  try {
    return sessionStorage.getItem(MODAL_SHOWN_KEY) === '1';
  } catch {
    return false;
  }
}

export function rememberNoticeModalShown(): void {
  try {
    sessionStorage.setItem(MODAL_SHOWN_KEY, '1');
  } catch {
    /* 保存できなくても表示自体は続けられる */
  }
}

export function noticeDateLabel(row: {
  start_date?: string | null;
  startDate?: string | null;
  created_at?: string | null;
}): string {
  const raw = row.start_date || row.startDate || row.created_at;
  if (!raw) return '';

  const s = String(raw).trim();
  let d: Date;

  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    // 日付だけ … 日本時間のその日
    d = new Date(`${s}T00:00:00+09:00`);
  } else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(s)) {
    // 時刻付きだがタイムゾーン無し（管理画面の日時入力）… 日本時間として読む
    d = new Date(`${s}${s.length === 16 ? ':00' : ''}+09:00`);
  } else {
    d = new Date(s);
  }

  if (isNaN(d.getTime())) return '';

  const jst = new Date(d.getTime() + 9 * 60 * 60 * 1000);
  return `${jst.getUTCMonth() + 1}/${jst.getUTCDate()}`;
}

/**
 * 中央モーダルの見た目。両画面で同じものを使う。
 * 呼び出し側で BOARD_CSS のあとに足すこと。
 */
export const NOTICE_CSS = `
.nt-ovl{position:fixed;inset:0;z-index:90;background:rgba(10,11,9,.78);
display:flex;flex-direction:column;overflow-y:auto;padding:24px;animation:nt-fade .22s var(--ease)}
.nt-stack{display:grid;gap:12px;width:100%;max-width:340px;margin:auto}
.nt-modal{position:relative;width:100%;max-width:340px;border:1.6px solid var(--chalk-faint);
border-radius:8px;padding:20px 64px 22px 20px;background:var(--board2);
box-shadow:0 20px 60px rgba(0,0,0,.55);animation:nt-pop .22s var(--ease)}
.nt-modal .hd{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.nt-modal .lb{font-family:var(--hand);font-size:21px;font-weight:700;color:var(--accent);line-height:1}
.nt-modal .dt{font-family:var(--gothic);font-size:13.5px;font-weight:700;color:var(--chalk-dim);
font-variant-numeric:lining-nums tabular-nums;letter-spacing:.04em}
.nt-modal p{font-family:var(--gothic);font-size:17.5px;font-weight:700;color:var(--chalk);
margin-top:10px;white-space:pre-wrap;line-height:1.8}
.nt-modal .x{position:absolute;top:10px;right:10px;width:44px;height:44px;border-radius:50%;
border:1px solid rgba(242,239,230,.28);background:#2c2d30;color:var(--chalk);
font-size:17px;font-weight:700;cursor:pointer;display:grid;place-items:center}
/* 重要なお知らせ。ダッシュボードの帯と同じく、縁と見出しを赤みにする */
.nt-modal.is-high{border-color:rgba(224,138,122,.65)}
.nt-modal.is-high .lb{color:var(--warn)}
.nt-modal.is-high{background:#3a211c}
.nt-modal.is-high .x{background:#8f3a2e;border-color:rgba(255,196,184,.45);color:#fff3ef}
.nt-modal .x:active{transform:scale(.9)}
@keyframes nt-fade{from{opacity:0}to{opacity:1}}
@keyframes nt-pop{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:scale(1)}}
`;
