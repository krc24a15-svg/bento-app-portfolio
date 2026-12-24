import { useState } from 'react';
import { isNoticeActive, NoticePriority, PRIORITY_LABEL } from '@/app/_lib/notice';
import { UseAnnouncementResult } from '../_hooks/useAnnouncement';
import { AnnouncementNotice } from '../_lib/types';

const PRIORITY_OPTIONS: NoticePriority[] = ['high', 'normal'];

const TITLE_MAX = 40;

type Filter = 'live' | 'off';

type Props = {
  announcement: UseAnnouncementResult;
};


/** 掲載期間を短く。「9/10〜9/22」「期限なし」など（日本時間で） */
function rangeLabel(start?: string | null, end?: string | null): string {
  const md = (v: string) => {
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return v.slice(5, 10).replace('-', '/');
    const jst = new Date(d.getTime() + 9 * 60 * 60 * 1000);
    return `${jst.getUTCMonth() + 1}/${jst.getUTCDate()}`;
  };

  if (start && end) return `${md(start)}〜${md(end)}`;
  if (start) return `${md(start)}〜`;
  if (end) return `〜${md(end)}`;
  return '期限なし';
}

/** 掲載していない理由。手で止めたのか、期間の外なのかを見分ける */
function statusLabel(row: AnnouncementNotice, live: boolean): string {
  if (live) return '掲載中';
  if (!row.enabled) return '非公開';
  if (row.end_date && !isNoticeActive({ ...row, start_date: null })) return '期間終了';
  if (row.start_date && !isNoticeActive({ ...row, end_date: null })) return '開始前';
  return '非公開';
}

export function AnnouncementTab({ announcement }: Props) {
  const {
    list,
    loading,
    busyId,
    message,
    isLive,
    liveCount,
    editingId,
    editingRow,
    draft,
    updateDraft,
    dirty,
    open,
    pendingSwitch,
    confirmSwitch,
    cancelSwitch,
    save,
    remove,
    notify,
    toggleEnabled,
    asking,
    setAsking,
  } = announcement;

  // 一覧は「掲載中」から見せる。期間終了は1週間たつとAPI側で自動で消える
  const [filter, setFilter] = useState<Filter>('live');

  const shown = list.filter((row) => (filter === 'live' ? isLive(row) : !isLive(row)));
  const formBusy = busyId === 'form';
  const canSave = !formBusy && dirty && !!draft.title.trim() && !!draft.text.trim();

  return (
    <div className="ad-form ad-notice-page">
      <div className="nt-h">
        <h2>お知らせ配信</h2>
      </div>

      {message && <div className="ad-msg">{message}</div>}

      <div className="ad-notice-cols">
        {/* ==================================================
            左：一覧
            ================================================== */}
        <section className="ad-notice-left" aria-label="お知らせの一覧">
          <div className="ad-notice-bar">
            {(
              [
                ['live', '掲載中', liveCount],
                ['off', '掲載していない', list.length - liveCount],
              ] as [Filter, string, number][]
            ).map(([key, label, count]) => (
              <button
                key={key}
                type="button"
                className={`ad-notice-fil${filter === key ? ' on' : ''}`}
                onClick={() => setFilter(key)}
              >
                {label} {count}
              </button>
            ))}

            <button
              type="button"
              className={`nt-btn ad-notice-add${editingId === null ? ' on' : ''}`}
              onClick={() => open(null)}
            >
              ＋ 新しいお知らせ
            </button>
          </div>

          {loading && list.length === 0 ? (
            <p className="ad-notice-empty">お知らせを読み込んでいます...</p>
          ) : shown.length === 0 ? (
            <p className="ad-notice-empty">
              {filter === 'live' ? '掲載中のお知らせはありません。' : '掲載していないお知らせはありません。'}
            </p>
          ) : (
            <div className="ad-notice-list">
              {shown.map((row) => {
                const id = String(row.id);
                const live = isLive(row);
                const selected = editingId === id;

                return (
                  <div
                    key={id}
                    className={`ad-notice-card${live ? ' is-live' : ''}${
                      row.priority === 'high' ? ' is-high' : ''
                    }${selected ? ' is-open' : ''}`}
                  >
                    <button
                      type="button"
                      className="ad-notice-row"
                      onClick={() => open(id)}
                      aria-current={selected ? 'true' : undefined}
                    >
                      <span className={`nt-tag${live ? '' : ' quiet'}`}>{statusLabel(row, live)}</span>
                      {row.priority === 'high' && <span className="nt-tag clay">重要</span>}

                      {/* タイトルの無い古いお知らせは本文の先頭を出す */}
                      <span className="tx">{row.title || row.text || '（本文なし）'}</span>

                      <span className="rg">{rangeLabel(row.start_date, row.end_date)}</span>
                    </button>

                    {/* 公開・非公開のスイッチ。押した時点で反映する */}
                    <label className="ad-notice-sw" title={row.enabled ? '非公開にする' : '公開する'}>
                      <input
                        type="checkbox"
                        role="switch"
                        checked={row.enabled}
                        disabled={busyId === id}
                        onChange={() => toggleEnabled(row)}
                      />
                      <span className="tr" aria-hidden="true" />
                      <span className="lb">{row.enabled ? '公開' : '非公開'}</span>
                    </label>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ==================================================
            右：書く欄（1つだけ）
            ================================================== */}
        <section className="ad-notice-right" aria-labelledby="ad-notice-form-h">
          <div className="ad-notice-new">
            <div className="ad-notice-newbody">
              <h3 className="ad-notice-col-h" id="ad-notice-form-h">
                {editingRow ? 'お知らせを編集' : '新しいお知らせ'}
                {dirty && <span className="nt-tag warn">未保存</span>}
              </h3>

              {pendingSwitch !== undefined && (
                <div className="ad-notice-actions ad-notice-switch">
                  <span className="ad-notice-ask">保存していない変更があります。破棄して切り替えますか？</span>
                  <button type="button" className="nt-btn ad-del-go" onClick={confirmSwitch}>
                    破棄して切り替える
                  </button>
                  <button type="button" className="nt-btn" onClick={cancelSwitch}>
                    やめる
                  </button>
                </div>
              )}

              <div className="ad-field">
                <label className="nt-label" htmlFor="ad-notice-title">
                  タイトル
                </label>
                <input
                  id="ad-notice-title"
                  className="nt-input"
                  type="text"
                  maxLength={TITLE_MAX}
                  value={draft.title}
                  onChange={(e) => updateDraft({ title: e.target.value })}
                  placeholder="例：受取時間の変更"
                  disabled={formBusy}
                />
              </div>

              <div className="ad-field">
                <label className="nt-label" htmlFor="ad-notice-text">
                  お知らせ文
                </label>
                <textarea
                  id="ad-notice-text"
                  className="nt-textarea"
                  rows={5}
                  value={draft.text}
                  onChange={(e) => updateDraft({ text: e.target.value })}
                  placeholder="例：本日の受取時間は 12:00〜13:00 です。"
                  disabled={formBusy}
                />
              </div>

              <div className="ad-three">
                <div className="ad-field">
                  <label className="nt-label" htmlFor="ad-notice-priority">
                    重要度
                  </label>
                  <select
                    id="ad-notice-priority"
                    className="nt-input"
                    value={draft.priority}
                    onChange={(e) => updateDraft({ priority: e.target.value as NoticePriority })}
                    disabled={formBusy}
                  >
                    {PRIORITY_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {PRIORITY_LABEL[p]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="ad-field">
                  <label className="nt-label" htmlFor="ad-notice-start">
                    掲載開始（空欄ですぐ）
                  </label>
                  <input
                    id="ad-notice-start"
                    className="nt-input"
                    type="datetime-local"
                    value={draft.start}
                    onChange={(e) => updateDraft({ start: e.target.value })}
                    disabled={formBusy}
                  />
                </div>

                <div className="ad-field">
                  <label className="nt-label" htmlFor="ad-notice-end">
                    掲載終了（空欄で期限なし）
                  </label>
                  <input
                    id="ad-notice-end"
                    className="nt-input"
                    type="datetime-local"
                    value={draft.end}
                    onChange={(e) => updateDraft({ end: e.target.value })}
                    disabled={formBusy}
                  />
                </div>
              </div>

              {/* 削除・通知の確認は画面の中で取る。
                  ブラウザの confirm() は出ないまま false が返る環境がある（F-4）。 */}
              <div className="ad-notice-actions">
                {asking === 'delete' ? (
                  <>
                    <span className="ad-notice-ask">このお知らせを削除します。元にはもどせません。</span>
                    <button className="nt-btn ad-del-go" onClick={remove} disabled={formBusy}>
                      {formBusy ? '削除中...' : '削除する'}
                    </button>
                    <button className="nt-btn" onClick={() => setAsking(null)} disabled={formBusy}>
                      やめる
                    </button>
                  </>
                ) : asking === 'notify' ? (
                  <>
                    <span className="ad-notice-ask">
                      通知を許可している生徒全員にアプリ通知が届きます。よろしいですか？
                    </span>
                    <button className="nt-btn nt-btn-fill" onClick={notify} disabled={formBusy}>
                      {formBusy ? '送信中...' : '通知を送る'}
                    </button>
                    <button className="nt-btn" onClick={() => setAsking(null)} disabled={formBusy}>
                      やめる
                    </button>
                  </>
                ) : (
                  <>
                    <button className="nt-btn nt-btn-fill" onClick={save} disabled={!canSave}>
                      {formBusy ? '保存中...' : editingRow ? '保存' : '追加'}
                    </button>

                    {editingRow && (
                      <>
                        <button
                          className="nt-btn"
                          onClick={() => setAsking('notify')}
                          disabled={formBusy || dirty}
                          title={dirty ? '先に保存してください' : undefined}
                        >
                          通知を送る
                        </button>
                        <button
                          className="nt-btn ad-del"
                          onClick={() => setAsking('delete')}
                          disabled={formBusy}
                        >
                          削除
                        </button>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
