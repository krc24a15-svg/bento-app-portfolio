import { useCallback, useEffect, useMemo, useState } from 'react';
import { isNoticeActive, NoticePriority, noticePriority, sortNotices } from '@/app/_lib/notice';
import { AnnouncementNotice } from '../_lib/types';


/** 書く欄の中身。画面の入力欄と1対1で対応する。公開・非公開はここに持たない */
export type NoticeDraft = {
  title: string;
  text: string;
  start: string;
  end: string;
  priority: NoticePriority;
};

const EMPTY_DRAFT: NoticeDraft = {
  title: '',
  text: '',
  start: '',
  end: '',
  priority: 'normal',
};

function toLocalInput(value: string | null | undefined): string {
  if (!value) return '';

  const s = String(value).trim();
  // 日付だけ・時刻付きでタイムゾーン無し … もともと日本時間として入れた値
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s}T00:00`;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(s)) return s.slice(0, 16);

  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return '';

  // 日本時間にずらしてから、ISO の形で先頭16文字を取る
  return new Date(d.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

function fromLocalInput(value: string): string | null {
  return value ? `${value}:00+09:00` : null;
}

function toDraft(row: AnnouncementNotice): NoticeDraft {
  return {
    title: row.title || '',
    text: row.text || '',
    start: toLocalInput(row.start_date),
    end: toLocalInput(row.end_date),
    priority: noticePriority(row),
  };
}

function sameDraft(a: NoticeDraft, b: NoticeDraft): boolean {
  return (
    a.title === b.title &&
    a.text === b.text &&
    a.start === b.start &&
    a.end === b.end &&
    a.priority === b.priority
  );
}

/**
 * 掲載中か。**生徒側と同じ関数（isNoticeActive）で判定する。**
 * 管理画面だけ別の書き方をすると「生徒には出ているのに、管理画面では掲載していない扱い」が起きる。
 */
function isLive(row: AnnouncementNotice): boolean {
  return isNoticeActive(row);
}

/** お知らせを取ってくるだけ。画面の状態には触らない（失敗したら例外を投げる） */
async function requestNotices(): Promise<AnnouncementNotice[]> {
  const res = await fetch('/admin/api/announcements');
  const json = await res.json().catch(() => ({}));

  if (!res.ok || !json.success) {
    throw new Error(json.error || 'お知らせの取得に失敗しました。');
  }

  // 重要度→新しい順。生徒側と同じ並びにすること。
  return sortNotices((json.announcements ?? []) as AnnouncementNotice[]);
}

export function useAnnouncement() {
  const [list, setList] = useState<AnnouncementNotice[]>([]);
  const [loading, setLoading] = useState(true);
  /** 通信中。'form' は書く欄の保存・削除・通知、それ以外はスイッチを押した行の id */
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  /** 書く欄で開いているお知らせ。null なら新しく書いている */
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<NoticeDraft>(EMPTY_DRAFT);

  /**
   * 保存していない変更があるのに別のお知らせを選んだとき、行き先をここに置いて確認を出す。
   * undefined は確認なし、null は「新しいお知らせ」へ行こうとしている。
   */
  const [pendingSwitch, setPendingSwitch] = useState<string | null | undefined>(undefined);

  /** 削除・通知の確認待ち。confirm() は使わない（出ないまま false が返る環境がある） */
  const [asking, setAsking] = useState<'delete' | 'notify' | null>(null);

  const showLoadError = (e: unknown) => {
    console.error('お知らせの取得エラー:', e);
    setMessage(e instanceof Error ? e.message : 'お知らせの取得に失敗しました。');
  };

  // 画面を開いたとき。loading は最初から true なので立て直さない。
  // 読み込みの途中で画面が閉じられたら、結果を入れない。
  useEffect(() => {
    let ignore = false;
    requestNotices()
      .then((rows) => {
        if (!ignore) setList(rows);
      })
      .catch((e) => {
        if (!ignore) showLoadError(e);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  const editingRow = useMemo(
    () => (editingId ? list.find((row) => String(row.id) === editingId) ?? null : null),
    [list, editingId]
  );

  /** 保存済みの内容（新しく書いているときは空の欄）と、いまの入力の食い違い */
  const dirty = useMemo(
    () => !sameDraft(draft, editingRow ? toDraft(editingRow) : EMPTY_DRAFT),
    [draft, editingRow]
  );

  const openNow = (id: string | null) => {
    const row = id ? list.find((r) => String(r.id) === id) : null;
    setEditingId(row ? id : null);
    setDraft(row ? toDraft(row) : EMPTY_DRAFT);
    setPendingSwitch(undefined);
    setAsking(null);
    setMessage(null);
  };

  /** 一覧で選ぶ／［＋新しいお知らせ］。未保存の変更があれば先に確認する */
  const open = (id: string | null) => {
    if (id === editingId) return;
    if (dirty) {
      setPendingSwitch(id);
      return;
    }
    openNow(id);
  };

  const confirmSwitch = () => {
    if (pendingSwitch !== undefined) openNow(pendingSwitch);
  };

  const cancelSwitch = () => setPendingSwitch(undefined);

  const updateDraft = (patch: Partial<NoticeDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  /** 書く欄の保存。開いているお知らせがあれば更新、なければ追加 */
  const save = useCallback(async () => {
    setBusyId('form');
    setMessage(null);

    const payload = {
      title: draft.title,
      text: draft.text,
      priority: draft.priority,
      startDate: fromLocalInput(draft.start),
      endDate: fromLocalInput(draft.end),
      // 新しく書いたお知らせは公開した状態で作る
      enabled: editingRow ? editingRow.enabled : true,
    };

    try {
      const res = await fetch('/admin/api/announcements', {
        method: editingRow ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingRow ? { id: editingRow.id, ...payload } : payload),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || 'お知らせの保存に失敗しました。');
      }

      const saved = json.announcement as AnnouncementNotice;

      // 重要度を変えると並び順も変わるので、置き換えたあと並べ直す
      setList((prev) =>
        sortNotices(
          editingRow
            ? prev.map((item) => (item.id === saved.id ? saved : item))
            : [saved, ...prev]
        )
      );
      setEditingId(String(saved.id));
      setDraft(toDraft(saved));
      setMessage(editingRow ? 'お知らせを保存しました。' : 'お知らせを追加しました。');
    } catch (e) {
      console.error('お知らせの保存エラー:', e);
      setMessage(e instanceof Error ? e.message : 'お知らせの保存に失敗しました。');
    } finally {
      setBusyId(null);
    }
  }, [draft, editingRow]);

  const remove = useCallback(async () => {
    if (!editingRow) return;
    const id = String(editingRow.id);

    setBusyId('form');
    setMessage(null);

    try {
      const res = await fetch(`/admin/api/announcements?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || 'お知らせの削除に失敗しました。');
      }

      setList((prev) => prev.filter((item) => String(item.id) !== id));
      setEditingId(null);
      setDraft(EMPTY_DRAFT);
      setAsking(null);
      setMessage('お知らせを削除しました。');
    } catch (e) {
      console.error('お知らせの削除エラー:', e);
      setMessage(e instanceof Error ? e.message : 'お知らせの削除に失敗しました。');
    } finally {
      setBusyId(null);
    }
  }, [editingRow]);

  const notify = useCallback(async () => {
    if (!editingRow) return;

    setBusyId('form');
    setMessage(null);

    try {
      const res = await fetch('/admin/api/announcements/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editingRow.id }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || '通知の送信に失敗しました。');
      }

      setMessage(json.message || '通知を送信しました。');
      setAsking(null);
    } catch (e) {
      console.error('お知らせ通知エラー:', e);
      setMessage(e instanceof Error ? e.message : '通知の送信に失敗しました。');
    } finally {
      setBusyId(null);
    }
  }, [editingRow]);

  /** 一覧のスイッチ。押した時点で公開・非公開を切り替える */
  const toggleEnabled = useCallback(async (row: AnnouncementNotice) => {
    const id = String(row.id);

    setBusyId(id);
    setMessage(null);

    try {
      const res = await fetch('/admin/api/announcements', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, enabled: !row.enabled }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || '公開の切り替えに失敗しました。');
      }

      const saved = json.announcement as AnnouncementNotice;
      setList((prev) => prev.map((item) => (item.id === saved.id ? saved : item)));
    } catch (e) {
      console.error('お知らせの公開切り替えエラー:', e);
      setMessage(e instanceof Error ? e.message : '公開の切り替えに失敗しました。');
    } finally {
      setBusyId(null);
    }
  }, []);

  /** いま生徒に見えている件数 */
  const liveCount = useMemo(() => list.filter(isLive).length, [list]);

  return {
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
  };
}

export type UseAnnouncementResult = ReturnType<typeof useAnnouncement>;
