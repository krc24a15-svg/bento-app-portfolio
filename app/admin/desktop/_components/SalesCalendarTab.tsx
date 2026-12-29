import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useCalendarNav } from '../_hooks/useCalendarNav';
import type { DayChoice, useSalesCalendar } from '../_hooks/useSalesCalendar';
import { holidayName } from '@/utils/holidays';

type State = ReturnType<typeof useSalesCalendar>;

type Props = {
  state: State;
  todayStr: string;
};

const WEEKDAY_JA = ['日', '月', '火', '水', '木', '金', '土'];
const GROUPS = ['A', 'B', 'C', 'D', 'E'];

const isoToUtc = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const isWeekendIso = (iso: string) => {
  const w = isoToUtc(iso).getUTCDay();
  return w === 0 || w === 6;
};

/** 祝日なのに販売日になっている日を、この日数先まで知らせる */
const HOLIDAY_LOOKAHEAD_DAYS = 60;

// 2026-12-24 → 12/24（木）
function formatDay(iso: string) {
  const d = isoToUtc(iso);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}（${WEEKDAY_JA[d.getUTCDay()]}）`;
}

/**
 * 販売カレンダー
 *
 * 「販売日設定」と「日付ごとの献立」を1つにした画面。
 * 1日の状態は次の4つのどれか1つ（重なりも漏れも無い）。
 *   定休日（土日・押せない）／休み／販売する・順番どおり／販売する・献立を指定
 *
 * 日付を押すと、その場に選択肢が出る。押しても**すぐには保存しない**。
 * 変更予定として色が変わるだけで、［保存する］→ 確認モーダルで、
 * 休みにする日・ずれる献立・予約への影響を見てから反映する。
 *
 * 過ぎた日は押せない。過ぎた日を休みにすると、その先の献立がずれてしまうため。
 */
export function SalesCalendarTab({ state, todayStr }: Props) {
  const {
    viewClosedDates,
    pendingDates,
    hasPending,
    orderCounts,
    saving,
    savedGroup,
    viewGroup,
    autoGroup,
    viewAnchor,
    closedDates,
    setClosed,
    choose,
    discard,
    save,
  } = state;

  const {
    currentYear,
    currentMonth,
    goPrevMonth,
    goNextMonth,
    canPrev,
    canNext,
    weeks,
    currentMonthWeekdays,
  } = useCalendarNav(viewClosedDates);

  const [picking, setPicking] = useState<{ date: string; top: number; left: number } | null>(
    null
  );
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const wrapRef = useRef<HTMLDivElement>(null);

  // 祝日なのに販売日のままの日（保存前の変更も含めて見る）。
  // 祝日は自動では休みにしない（学校によっては授業がある）。決めるのは事務の方なので、知らせるだけ
  const openHolidays = useMemo(() => {
    const found: { date: string; name: string }[] = [];
    const cursor = isoToUtc(todayStr);
    for (let i = 0; i < HOLIDAY_LOOKAHEAD_DAYS; i++) {
      const date = cursor.toISOString().slice(0, 10);
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      const name = holidayName(date);
      if (name && !isWeekendIso(date) && !viewClosedDates.includes(date)) {
        found.push({ date, name });
      }
    }
    return found;
  }, [todayStr, viewClosedDates]);

  // 月まるごとのボタン。過ぎた日は対象にしない
  const monthTargets = currentMonthWeekdays.filter((d) => d >= todayStr);
  const monthAllClosed =
    monthTargets.length > 0 && monthTargets.every((d) => viewClosedDates.includes(d));

  const openPicker = (date: string, el: HTMLElement) => {
    const wrapWidth = wrapRef.current?.clientWidth ?? 0;
    setPicking({
      date,
      top: el.offsetTop + el.offsetHeight + 6,
      left: Math.max(0, Math.min(el.offsetLeft, wrapWidth - 290)),
    });
  };

  const runSave = async () => {
    const count = pendingDates.length;
    const err = await save();
    if (err) {
      setError(err);
      return;
    }
    setConfirming(false);
    setSavedMsg(`${count}日分を保存しました。`);
  };

  return (
    <div>
      <div className="nt-h">
        <h2>販売カレンダー</h2>
      </div>

      {/* 月の見出し。月まるごとのボタンもここに置く。
          日のボタンはマス、週のボタンは行の左端、月のボタンは月の見出し、と
          「影響する範囲のそば」にそろえる。 */}
      <div className="ad-cal-month">
        <button
          type="button"
          className="nt-btn nt-btn-quiet"
          onClick={goPrevMonth}
          disabled={!canPrev}
        >
          前月
        </button>
        <h3>
          {currentYear}年 {currentMonth + 1}月
        </h3>
        <button
          type="button"
          className="nt-btn nt-btn-quiet"
          onClick={goNextMonth}
          disabled={!canNext}
        >
          翌月
        </button>

        <button
          type="button"
          className="nt-btn ad-cal-monthbulk"
          onClick={() => setClosed(monthTargets, !monthAllClosed)}
          disabled={monthTargets.length === 0}
        >
          {monthAllClosed
            ? `${currentMonth + 1}月の平日をすべて販売日に戻す`
            : `${currentMonth + 1}月の平日をすべて休みにする`}
        </button>
      </div>

      {openHolidays.length > 0 && (
        <div className="ad-cal-holiday" role="status">
          <b>祝日が販売日になっています</b>
          {openHolidays.map((h) => `${formatDay(h.date)} ${h.name}`).join('、')}
          <span>お店が休みの日は、日付を押して「休み」にしてください。</span>
        </div>
      )}

      {/* カレンダー。いちばん左に「週」の列を足してある（8列）。
          選択肢（ad-pick）はこの枠を基準に、押したマスの下へ出す。 */}
      <div className="ad-cal-wrap" ref={wrapRef}>
        <div className="ad-cal-grid">
          <div className="ad-cal-head" />
          {WEEKDAY_JA.map((day, idx) => (
            <div
              key={day}
              className={`ad-cal-head${idx === 0 ? ' sun' : idx === 6 ? ' sat' : ''}`}
            >
              {day}
            </div>
          ))}

          {weeks.map((week) => {
            const targets = week.weekdayDates.filter((d) => d >= todayStr);
            const allClosed =
              targets.length > 0 && targets.every((d) => viewClosedDates.includes(d));

            return (
              <WeekRow
                key={week.key}
                days={week.days}
                targets={targets}
                allClosed={allClosed}
                onSetWeek={() => setClosed(targets, !allClosed)}
                todayStr={todayStr}
                viewClosedDates={viewClosedDates}
                closedDates={closedDates}
                pendingDates={pendingDates}
                savedGroup={savedGroup}
                viewGroup={viewGroup}
                viewAnchor={viewAnchor}
                pickingDate={picking?.date ?? null}
                onPick={openPicker}
              />
            );
          })}
        </div>

        {picking && (
          <DayPicker
            date={picking.date}
            top={picking.top}
            left={picking.left}
            isClosed={viewClosedDates.includes(picking.date)}
            anchor={viewAnchor(picking.date)}
            auto={autoGroup(picking.date)}
            orders={orderCounts[picking.date] ?? 0}
            onChoose={(choice) => {
              choose(picking.date, choice);
              setPicking(null);
            }}
            onClose={() => setPicking(null)}
          />
        )}
      </div>

      <p className="ad-cal-legend">
        <span className="s changed" />
        まだ保存していない変更
        <span className="s shifted">B</span>
        献立がずれる日
        <span className="s pin">指定</span>
        献立を指定した日
        <span className="s hol">祝</span>
        祝日
      </p>

      {/* 保存バー。画面の下に貼りつけておき、スクロールしても見えるようにする */}
      <div className={`ad-cal-savebar${hasPending ? ' on' : ''}`}>
        <span className="msg" role="status">
          {hasPending ? (
            <>
              <b>{pendingDates.length}日分</b>の変更がまだ保存されていません
            </>
          ) : (
            savedMsg ?? '日付を押すと、休みや献立を選べます'
          )}
        </span>
        <button
          type="button"
          className="nt-btn"
          onClick={() => {
            discard();
            setSavedMsg(null);
          }}
          disabled={!hasPending}
        >
          変更を取り消す
        </button>
        <button
          type="button"
          className="nt-btn nt-btn-fill"
          onClick={() => {
            setError(null);
            setPicking(null);
            setConfirming(true);
          }}
          disabled={!hasPending}
        >
          保存する
        </button>
      </div>

      {confirming && (
        <ConfirmModal
          state={state}
          todayStr={todayStr}
          saving={saving}
          error={error}
          onSave={runSave}
          onCancel={() => setConfirming(false)}
        />
      )}
    </div>
  );
}

// ============================================================
// 1週ぶん。左の週ボタンと、日〜土の7マス。
//
// グリッドは行で囲まず、セルを順番に並べるだけ。
// <div> でくくると 8列のグリッドが崩れる。
// ============================================================

type WeekRowProps = {
  days: ReturnType<typeof useCalendarNav>['calendarDays'];
  targets: string[];
  allClosed: boolean;
  onSetWeek: () => void;
  todayStr: string;
  viewClosedDates: string[];
  closedDates: string[];
  pendingDates: string[];
  savedGroup: (date: string) => string;
  viewGroup: (date: string) => string;
  viewAnchor: (date: string) => string | null;
  pickingDate: string | null;
  onPick: (date: string, el: HTMLElement) => void;
};

function WeekRow({
  days,
  targets,
  allClosed,
  onSetWeek,
  todayStr,
  viewClosedDates,
  closedDates,
  pendingDates,
  savedGroup,
  viewGroup,
  viewAnchor,
  pickingDate,
  onPick,
}: WeekRowProps) {
  const empty = targets.length === 0;

  return (
    <>
      {/* 過ぎた週には押せる日が無いので、ボタン自体を出さない（空の箱が並んで見えていた） */}
      {empty ? (
        <div className="ad-cal-week-none" />
      ) : (
        <button
          type="button"
          className={`ad-cal-week${allClosed ? ' on' : ''}`}
          onClick={onSetWeek}
        >
          {allClosed ? '週を戻す' : '週を休み'}
        </button>
      )}

      {days.map(({ dateStr, day, isCurrentMonth, isWeekend }) => {
        if (!isCurrentMonth) {
          return <div key={dateStr} className="ad-cal-btn off-month" />;
        }

        const past = dateStr < todayStr;
        const isClosed = viewClosedDates.includes(dateStr);
        const changed = pendingDates.includes(dateStr);
        const group = isWeekend || isClosed ? null : viewGroup(dateStr);
        const anchor = group ? viewAnchor(dateStr) : null;
        const holiday = holidayName(dateStr);

        // 自分は変えていないのに、ほかの日の変更で献立が変わる日
        const shifted =
          group !== null &&
          !changed &&
          !past &&
          !closedDates.includes(dateStr) &&
          savedGroup(dateStr) !== group;

        const cls = [
          'ad-cal-btn',
          isWeekend ? 'weekend' : '',
          isClosed && !isWeekend ? 'closed' : '',
          past ? 'past' : '',
          changed ? 'changed' : '',
          shifted ? 'shifted' : '',
          anchor ? 'anchor' : '',
          // 祝日なのに販売する日。休みにし忘れていないか目に留まるようにする
          holiday && group && !past ? 'holiday-open' : '',
          dateStr === todayStr ? 'today' : '',
          pickingDate === dateStr ? 'picking' : '',
        ]
          .filter(Boolean)
          .join(' ');

        return (
          <button
            key={dateStr}
            type="button"
            className={cls}
            disabled={past || isWeekend}
            onClick={(e) => onPick(dateStr, e.currentTarget)}
            title={holiday ?? undefined}
          >
            <div className="num">
              {day}
              {holiday && <span className="hol">祝</span>}
            </div>
            {group ? (
              <div className="g">
                {group}
                {anchor && <span className="pin">指定</span>}
              </div>
            ) : (
              <div className="lbl">{isWeekend ? '定休日' : '休み'}</div>
            )}
          </button>
        );
      })}
    </>
  );
}

// ============================================================
// 日付を押したときに出る選択肢。
// 「休み」「順番どおり」「A〜E を指定」のどれか1つを選ぶ。
// ============================================================

type PickerProps = {
  date: string;
  top: number;
  left: number;
  isClosed: boolean;
  anchor: string | null;
  auto: string;
  orders: number;
  onChoose: (choice: DayChoice) => void;
  onClose: () => void;
};

function DayPicker({
  date,
  top,
  left,
  isClosed,
  anchor,
  auto,
  orders,
  onChoose,
  onClose,
}: PickerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const selected: DayChoice = isClosed ? 'closed' : (anchor ?? 'auto');

  // 外を押す・Esc で閉じる
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const opt = (choice: DayChoice, extra = '') =>
    `ad-pick-opt${extra}${selected === choice ? ' on' : ''}`;

  return (
    <div
      ref={ref}
      className="ad-pick"
      style={{ top, left }}
      role="dialog"
      aria-label={`${formatDay(date)}の設定`}
    >
      <div className="h">
        {formatDay(date)}
        {orders > 0 && <span className="o">予約 {orders}件</span>}
      </div>

      <button type="button" className={opt('closed', ' closed')} onClick={() => onChoose('closed')}>
        {selected === 'closed' ? '休み' : '休みにする'}
      </button>

      <div className="lb">販売する</div>
      <button type="button" className={opt('auto')} onClick={() => onChoose('auto')}>
        順番どおり（{auto}）
      </button>
      <div className="ad-pick-row">
        {GROUPS.map((g) => (
          <button
            key={g}
            type="button"
            className={opt(g, ' g')}
            onClick={() => onChoose(g)}
            aria-label={`献立を${g}に指定`}
          >
            {g}
          </button>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// 保存前の確認モーダル。変わることを、漏れなく分けて見せる。
//   休みにする／販売日に戻す／献立を指定／順番どおりに戻す／（その結果）献立がずれる
// 予約が入っている日に影響があるときは、いちばん上に警告を出す。
// ============================================================

type ConfirmProps = {
  state: State;
  todayStr: string;
  saving: boolean;
  error: string | null;
  onSave: () => void;
  onCancel: () => void;
};

const SHIFT_SHOW = 6;

function ConfirmModal({ state, todayStr, saving, error, onSave, onCancel }: ConfirmProps) {
  const saveRef = useRef<HTMLButtonElement>(null);

  const summary = useMemo(() => {
    const { pendingClosed, pendingMenu, closedDates, viewClosedDates, orderCounts } = state;

    const toClose = Object.keys(pendingClosed).filter((d) => pendingClosed[d]).sort();
    const toOpen = Object.keys(pendingClosed).filter((d) => !pendingClosed[d]).sort();
    const menuSet = Object.keys(pendingMenu)
      .filter((d) => pendingMenu[d] !== null && !viewClosedDates.includes(d))
      .sort()
      .map((d) => ({ date: d, group: pendingMenu[d] as string }));
    const menuAuto = Object.keys(pendingMenu)
      .filter((d) => pendingMenu[d] === null && !viewClosedDates.includes(d))
      .sort();

    // 今日から1年先までで、献立が変わる日と、予約への影響を調べる
    const pending = new Set([...Object.keys(pendingClosed), ...Object.keys(pendingMenu)]);
    const shifted: { date: string; from: string; to: string }[] = [];
    const warn: { date: string; count: number; what: string }[] = [];

    const cursor = isoToUtc(todayStr);
    for (let i = 0; i <= 366; i++) {
      const date = cursor.toISOString().slice(0, 10);
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      if (isWeekendIso(date)) continue;

      const wasOpen = !closedDates.includes(date);
      const isOpen = !viewClosedDates.includes(date);
      const count = orderCounts[date] ?? 0;

      if (wasOpen && !isOpen) {
        if (count > 0) warn.push({ date, count, what: '休みになる' });
        continue;
      }
      if (!wasOpen || !isOpen) continue;

      const from = state.savedGroup(date);
      const to = state.viewGroup(date);
      if (from === to) continue;

      if (!pending.has(date)) shifted.push({ date, from, to });
      if (count > 0) warn.push({ date, count, what: `献立が ${from} → ${to}` });
    }

    return { toClose, toOpen, menuSet, menuAuto, shifted, warn };
  }, [state, todayStr]);

  // 開いたら［保存する］にフォーカス
  useEffect(() => {
    saveRef.current?.focus();
  }, []);

  // Esc で閉じる
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel, saving]);

  const { toClose, toOpen, menuSet, menuAuto, shifted, warn } = summary;

  return (
    <div className="ad-modal-bg" onClick={() => !saving && onCancel()}>
      <div
        className="ad-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ad-cal-confirm-h"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="ad-cal-confirm-h">この内容で保存しますか？</h3>
        <p className="ad-modal-note">保存すると、生徒の予約画面にすぐ反映されます。</p>

        {warn.length > 0 && (
          <div className="ad-modal-warn">
            <b>予約が入っている日に影響があります</b>
            <ul>
              {warn.map((w) => (
                <li key={w.date}>
                  {formatDay(w.date)} 予約{w.count}件：{w.what}
                </li>
              ))}
            </ul>
            生徒が頼んだものと違う弁当になります。締切を過ぎた分は、生徒が自分で直せません。
          </div>
        )}

        {toClose.length > 0 && (
          <ModalGroup title={`休みにする（${toClose.length}日）`} tone="close">
            {toClose.map((d) => (
              <li key={d}>{formatDay(d)}</li>
            ))}
          </ModalGroup>
        )}

        {toOpen.length > 0 && (
          <ModalGroup title={`販売日に戻す（${toOpen.length}日）`} tone="open">
            {toOpen.map((d) => (
              <li key={d}>{formatDay(d)}</li>
            ))}
          </ModalGroup>
        )}

        {menuSet.length > 0 && (
          <ModalGroup title={`献立を指定する（${menuSet.length}日）`}>
            {menuSet.map((m) => (
              <li key={m.date}>
                {formatDay(m.date)} → {m.group}
              </li>
            ))}
          </ModalGroup>
        )}

        {menuAuto.length > 0 && (
          <ModalGroup title={`献立の指定をやめて、順番どおりに戻す（${menuAuto.length}日）`}>
            {menuAuto.map((d) => (
              <li key={d}>{formatDay(d)}</li>
            ))}
          </ModalGroup>
        )}

        {shifted.length > 0 && (
          // 休みを1日入れるだけで、1年先までの献立がすべてずれる（数百日になる）。
          // 見出しに大きな数を出すと驚かせるので、「どこから先がずれるか」を見出しにし、
          // 日数は最後に添える。予約への影響は上の警告で別に知らせている。
          <ModalGroup
            title={`その結果、${formatDay(shifted[0].date)} から先の献立がずれます`}
            tone="shift"
            note={
              toClose.length > 0 || toOpen.length > 0
                ? '献立は販売日ごとに A→E の順に進むので、休みを入れたり外したりすると、その後の献立が順番にずれます。'
                : undefined
            }
          >
            {shifted.slice(0, SHIFT_SHOW).map((s) => (
              <li key={s.date}>
                {formatDay(s.date)} {s.from}→{s.to}
              </li>
            ))}
            {shifted.length > SHIFT_SHOW && (
              <li className="more">
                このあとも1年先まで、同じようにずれます（全{shifted.length}日）
              </li>
            )}
          </ModalGroup>
        )}

        {error && <p className="ad-modal-err">{error}</p>}

        <div className="ad-modal-btns">
          <button type="button" className="nt-btn" onClick={onCancel} disabled={saving}>
            戻る
          </button>
          <button
            ref={saveRef}
            type="button"
            className="nt-btn nt-btn-fill"
            onClick={onSave}
            disabled={saving}
          >
            {saving ? '保存中…' : '保存する'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ModalGroup({
  title,
  tone,
  note,
  children,
}: {
  title: string;
  tone?: 'close' | 'open' | 'shift';
  /** 見出しの下に添える説明 */
  note?: string;
  children: ReactNode;
}) {
  return (
    <div className="ad-modal-group">
      <div className={`h${tone ? ` ${tone}` : ''}`}>{title}</div>
      {note && <p className="note">{note}</p>}
      <ul>{children}</ul>
    </div>
  );
}
