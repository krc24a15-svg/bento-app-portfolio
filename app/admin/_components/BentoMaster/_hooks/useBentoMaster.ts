import { useCallback, useEffect, useState } from 'react';
import { Bento, EditingBento, Slot } from '../_lib/types';

type MasterResponse = {
  slots: Slot[];
  bentos: Bento[];
  slotsPerGroup?: number;
  minSlotsPerGroup?: number;
  maxSlotsPerGroup?: number;
};

/** 弁当と献立の枠を取ってくるだけ。画面の状態には触らない（失敗したら例外を投げる） */
async function requestMaster(): Promise<MasterResponse> {
  const res = await fetch('/admin/api/bentos');
  const json = await res.json().catch(() => ({}));

  if (!res.ok || !json.success) {
    throw new Error(json.error || '弁当情報の取得に失敗しました。');
  }
  return json as MasterResponse;
}

export function useBentoMaster() {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [bentos, setBentos] = useState<Bento[]>([]);

  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState(400);
  const [newFile, setNewFile] = useState<File | null>(null);
  const [newAvailable, setNewAvailable] = useState(true);

  const [editing, setEditing] = useState<Record<string, EditingBento>>({});

  // 削除の確認待ちになっている弁当。
  //
  // ブラウザの confirm() は使わない。
  // 環境によっては何も出ないまま false が返り、
  // 「押しても何も起きない」ように見える（管理画面の予約取り消しで実際に起きた）。
  // カードの中身を確認の文言に差し替える方式でそろえてある。
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // 廃止の確認待ちになっている弁当（締切前の予約が残っている場合だけ）。
  // 件数を見せてから、もう一度実行してもらう。confirm() を使わない理由は上と同じ。
  const [retireConfirm, setRetireConfirm] = useState<{
    bentoId: string;
    cancellableCount: number;
    lockedCount: number;
  } | null>(null);

  // 廃止した弁当の一覧を開いているか。
  // ふだんは畳んでおく。片付けるための場所なので、開きっぱなしだと
  // せっかく一覧から減らした意味がない。
  const [showRetired, setShowRetired] = useState(false);

  // 1つの献立に出す弁当の枚数。A〜Eで共通。
  //
  // 既定は4。sql/18_slots_per_group.sql を流す前は
  // APIが既定値を返すので、4枠のまま動く。
  const [slotsPerGroup, setSlotsPerGroup] = useState(4);
  // 選べる範囲。値はAPIが返す（lib/slotsPerGroup.ts が正）。
  // ここに直接書くと、DBの制約やAPIの検証とずれる。
  const [minSlots, setMinSlots] = useState(4);
  const [maxSlots, setMaxSlots] = useState(5);

  // select で選んでいる枚数。「変更」を押すまで保存しない。
  // 選んだ瞬間に減らすと、確認する間もなく配置が消えてしまう。
  const [countDraft, setCountDraft] = useState(4);

  // 廃止にした弁当。is_available が false のもの。
  const retiredBentos = bentos.filter((b) => !b.is_available);

  // 枚数を減らしたときに配置が外れる枠。「A5・C5」の形で出す。
  // 弁当が入っていない枠は数えない（消えて困るものが無いため）。
  const losingSlots = slots
    .filter((slot) => slot.slotNo > countDraft && slot.bentoId)
    .map((slot) => `${slot.groupCode}${slot.slotNo}`);

  // 取ってきたデータを画面の状態に入れる
  const applyMaster = useCallback((json: MasterResponse) => {
    setSlots(json.slots);
    setBentos(json.bentos);

    const per = Number(json.slotsPerGroup) || 4;

    setSlotsPerGroup(per);
    setCountDraft(per);
    setMinSlots(Number(json.minSlotsPerGroup) || 4);
    setMaxSlots(Number(json.maxSlotsPerGroup) || 5);

    const editState: Record<string, EditingBento> = {};

    for (const bento of json.bentos) {
      editState[bento.id] = {
        name: bento.name,
        price: bento.price,
        isAvailable: bento.is_available,
      };
    }

    setEditing(editState);
  }, []);

  const showLoadError = (e: unknown) => {
    console.error(e);
    setMessage(e instanceof Error ? e.message : '取得に失敗しました。');
  };

  // 画面を開いたとき。loading は最初から true なので立て直さない。
  // 読み込みの途中で画面が閉じられたら、結果を入れない。
  useEffect(() => {
    let ignore = false;
    requestMaster()
      .then((json) => {
        if (!ignore) applyMaster(json);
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
  }, [applyMaster]);

  // 保存のあとなどに読み込み直す
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      applyMaster(await requestMaster());
    } catch (e) {
      showLoadError(e);
    } finally {
      setLoading(false);
    }
  }, [applyMaster]);

  // ============================================================
  // 枠のローカル変更
  // ============================================================

  const updateLocal = (groupCode: string, slotNo: number, patch: Partial<Slot>) => {
    setSlots((prev) =>
      prev.map((slot) =>
        slot.groupCode === groupCode && slot.slotNo === slotNo
          ? {
              ...slot,
              ...patch,
              // 通常の編集は「未保存」にする。
              // ただし保存直後のように patch が dirty を明示している場合は
              // そちらを優先すること。ここで無条件に true にすると、
              // 保存が成功しても「未保存」バッジとボタンが元に戻らない。
              dirty: patch.dirty ?? true,
            }
          : slot
      )
    );
  };

  // ============================================================
  // 弁当選択
  // ============================================================

  const handleBentoChange = (slot: Slot, bentoId: string) => {
    const bento = bentos.find((item) => item.id === bentoId);

    if (!bento) {
      updateLocal(slot.groupCode, slot.slotNo, {
        bentoId: null,
        name: '',
        price: 400,
        imageUrl: null,
        isAvailable: false,
      });
      return;
    }

    updateLocal(slot.groupCode, slot.slotNo, {
      bentoId: bento.id,
      name: bento.name,
      price: bento.price,
      imageUrl: bento.image_url,
      isAvailable: bento.is_available,
    });
  };

  // ============================================================
  // 枠の保存
  // ============================================================

  const handleSave = async (slot: Slot) => {
    if (!slot.bentoId) {
      setMessage('先に弁当を選択してください。');
      return;
    }

    const key = `${slot.groupCode}${slot.slotNo}`;

    setBusyKey(key);
    setMessage(null);

    try {
      const res = await fetch('/admin/api/bentos', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groupCode: slot.groupCode,
          slotNo: slot.slotNo,
          bentoId: slot.bentoId,
        }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || '配置の保存に失敗しました。');
      }

      updateLocal(slot.groupCode, slot.slotNo, {
        menuSlotId: json.menuSlotId ?? slot.menuSlotId,
        dirty: false,
      });

      setMessage(`${key} に「${slot.name}」を配置しました。`);
    } catch (e) {
      console.error(e);
      setMessage(e instanceof Error ? e.message : '保存に失敗しました。');
    } finally {
      setBusyKey(null);
    }
  };

  // ============================================================
  // 写真アップロード
  // ============================================================

  // 写真は「弁当そのもの」に付ける。献立の枠には付けない。
  //
  // 以前は枠（A1・B2…）ごとに登録していたが、同じ弁当を複数の枠に
  // 置けるので、枠の数だけ同じ写真を入れ直すことになっていた。
  // 弁当に付ければ1回で済み、置いてあるすべての枠に反映される。
  // 枠に配置していない弁当にも、あらかじめ写真を入れておける。
  // 成功したら true を返す。新しい弁当の登録と続けて呼ぶときに、
  // 写真だけ失敗したことを伝えるのに使う。
  const handleUpload = async (bento: Bento, file: File): Promise<boolean> => {
    const key = `bento-${bento.id}`;

    // 送る前に大きさを確かめる。上限はサーバー（app/admin/api/bentos/image）と同じ30MB。
    // 大きい写真を送り切ってから断られると、待たされたうえに失敗するので先に止める。
    if (file.size > 30 * 1024 * 1024) {
      setMessage(
        `写真が大きすぎます（${(file.size / 1024 / 1024).toFixed(1)}MB）。30MBまでの写真を選んでください。`
      );
      return false;
    }

    setBusyKey(key);
    setMessage(null);

    try {
      const form = new FormData();
      form.append('bentoId', bento.id);
      form.append('file', file);

      const res = await fetch('/admin/api/bentos/image', {
        method: 'POST',
        body: form,
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || '写真の登録に失敗しました。');
      }

      const imageUrl = json.imageUrl as string;

      setMessage(
        json.imageSource === 'cutout'
          ? `「${bento.name}」の写真を登録しました（切り抜き済みの写真を木目の上に置きました）。`
          : json.backgroundReplaced
            ? `「${bento.name}」の写真を登録しました（背景を木目に差し替えました）。`
            : `「${bento.name}」の写真を登録しました。背景を見分けられなかったため、撮ったままの背景で表示されます。`
      );

      // 登録済み弁当の一覧に反映
      setBentos((prev) =>
        prev.map((item) => (item.id === bento.id ? { ...item, image_url: imageUrl } : item))
      );

      // この弁当が置かれているすべての枠にも反映する。
      // 献立設定のページを開き直さなくても新しい写真が出る。
      setSlots((prev) =>
        prev.map((item) => (item.bentoId === bento.id ? { ...item, imageUrl } : item))
      );
      return true;
    } catch (e) {
      console.error(e);
      setMessage(e instanceof Error ? e.message : '写真の登録に失敗しました。');
      return false;
    } finally {
      setBusyKey(null);
    }
  };

  // ============================================================
  // 登録済み弁当の編集
  // ============================================================

  const updateEditing = (bentoId: string, patch: Partial<EditingBento>) => {
    setEditing((prev) => ({
      ...prev,
      [bentoId]: { ...prev[bentoId], ...patch },
    }));
  };

  const handleBentoUpdate = async (bento: Bento) => {
    const value = editing[bento.id];
    if (!value) return;

    if (!value.name.trim()) {
      setMessage('お弁当の名前を入力してください。');
      return;
    }

    if (!Number.isFinite(value.price) || value.price < 0) {
      setMessage('値段を正しく入力してください。');
      return;
    }

    const key = `bento-${bento.id}`;

    setBusyKey(key);
    setMessage(null);

    try {
      const res = await fetch('/admin/api/bentos', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bentoId: bento.id,
          name: value.name,
          price: value.price,
          isAvailable: value.isAvailable,
        }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || '弁当の更新に失敗しました。');
      }

      const updated = json.bento as Bento;

      setBentos((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));

      setSlots((prev) =>
        prev.map((slot) =>
          slot.bentoId === updated.id
            ? { ...slot, name: updated.name, price: updated.price, isAvailable: updated.is_available }
            : slot
        )
      );

      setEditing((prev) => ({
        ...prev,
        [updated.id]: {
          name: updated.name,
          price: updated.price,
          isAvailable: updated.is_available,
        },
      }));

      setMessage(`「${updated.name}」を更新しました。`);
    } catch (e) {
      console.error(e);
      setMessage(e instanceof Error ? e.message : '更新に失敗しました。');
    } finally {
      setBusyKey(null);
    }
  };

  // ============================================================
  // 1献立あたりの枚数を変える
  //
  // 減らすと、はみ出した枠の配置はDB側で消える。
  // 消さないと、管理画面には出ないのに生徒のお品書きには残る、
  // という食い違いが起きるため（詳しくは api/bentos/slot-count/route.ts）。
  // 消えるのは配置だけで、弁当そのものは残る。
  // ============================================================

  const handleSlotCount = async () => {
    if (countDraft === slotsPerGroup) return;

    setBusyKey('slot-count');
    setMessage(null);

    try {
      const res = await fetch('/admin/api/bentos/slot-count', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ count: countDraft }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || '枚数の変更に失敗しました。');
      }

      const removed = Number(json.removed) || 0;

      // 枠の数が変わるので、配置を丸ごと取り直す
      await fetchData();

      setMessage(
        removed > 0
          ? `1献立あたり ${json.slotsPerGroup} 枚にしました。はみ出した ${removed} 件の配置を外しました。`
          : `1献立あたり ${json.slotsPerGroup} 枚にしました。`
      );
    } catch (e) {
      console.error(e);
      setCountDraft(slotsPerGroup);
      setMessage(e instanceof Error ? e.message : '枚数の変更に失敗しました。');
    } finally {
      setBusyKey(null);
    }
  };

  // ============================================================
  // 廃止にする／もどす
  //
  // 注文が1件でも付いた弁当は消せない（過去の注文が何の弁当だったか
  // 分からなくなるため）。でも弁当屋が扱いをやめた弁当は一覧に残り続ける。
  // そこで「売らないけど記録は残す」状態を用意した。
  //
  // 中身は bentos.is_available。生徒のお品書きはこの列が false の弁当を
  // 落とすので（app/menu/_lib/menu.ts）、廃止にすれば生徒には出なくなる。
  // 献立の枠に置いたままだと黙って1品減るので、APIが枠を確認して止める。
  // ============================================================

  const handleRetire = async (
    bento: Bento,
    retire: boolean,
    confirmCancelOrders = false
  ) => {
    const key = `bento-${bento.id}`;

    setBusyKey(key);
    setMessage(null);

    try {
      const res = await fetch('/admin/api/bentos', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bentoId: bento.id,
          isAvailable: !retire,
          confirmCancelOrders,
        }),
      });

      const json = await res.json().catch(() => ({}));

      // 締切前の予約が残っている。ブラウザの confirm() は使わず、
      // カードの中身を確認の文言に差し替える方式でそろえてある（他の削除確認と同じ）。
      if (json.needsConfirmation) {
        setRetireConfirm({
          bentoId: bento.id,
          cancellableCount: json.cancellableCount,
          lockedCount: json.lockedCount,
        });
        return 'confirm';
      }

      if (!res.ok || !json.success) {
        throw new Error(json.error || '変更に失敗しました。');
      }

      setRetireConfirm(null);

      const updated = json.bento as Bento;

      setBentos((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));

      setEditing((prev) => ({
        ...prev,
        [updated.id]: {
          name: updated.name,
          price: updated.price,
          isAvailable: updated.is_available,
        },
      }));

      setMessage(
        retire
          ? confirmCancelOrders
            ? `「${updated.name}」を廃止にしました。締切前の予約はキャンセルされました。`
            : `「${updated.name}」を廃止にしました。生徒には出なくなります。`
          : `「${updated.name}」をもどしました。`
      );
      return 'retired';
    } catch (e) {
      console.error(e);
      setMessage(e instanceof Error ? e.message : '変更に失敗しました。');
      return 'error';
    } finally {
      setBusyKey(null);
    }
  };

  const cancelRetireConfirm = () => setRetireConfirm(null);


  const handleRetireAndDelete = async (bento: Bento) => {
    const key = `bento-${bento.id}`;

    setBusyKey(key);
    setMessage(null);

    let shouldRetire = false;

    try {
      const res = await fetch(
        `/admin/api/bentos?bentoId=${encodeURIComponent(bento.id)}`,
        { method: 'DELETE' }
      );

      const json = await res.json().catch(() => ({}));

      if (res.ok && json.success) {
        setBentos((prev) => prev.filter((item) => item.id !== bento.id));
        setEditing((prev) => {
          const next = { ...prev };
          delete next[bento.id];
          return next;
        });
        setDeletingId(null);
        setMessage(`「${bento.name}」を削除しました。`);
        return;
      }

      if (json.reason !== 'orders') {
        throw new Error(json.error || '削除に失敗しました。');
      }

      shouldRetire = true;
    } catch (e) {
      console.error(e);
      setMessage(e instanceof Error ? e.message : '削除に失敗しました。');
      return;
    } finally {
      setBusyKey(null);
    }

    if (!shouldRetire) return;

    // 注文の記録があるので、削除ではなく廃止にする
    setDeletingId(null);
    const outcome = await handleRetire(bento, true);

    if (outcome === 'retired') {
      setMessage(
        `「${bento.name}」は注文の記録があるため、削除せずに廃止にしました。生徒のお品書きには出なくなります。`
      );
    } else if (outcome === 'confirm') {
      setMessage(
        `「${bento.name}」は注文の記録があるため、削除ではなく廃止にします。締切前の予約の扱いを確かめてください。`
      );
    }
  };

  // ============================================================
  // 登録済み弁当の削除
  //
  // 消せない場合（献立の枠に置いてある／注文が残っている）は
  // APIが 409 と理由を返すので、それをそのまま画面に出す。
  // ============================================================

  const handleBentoDelete = async (bento: Bento) => {
    const key = `bento-${bento.id}`;

    setBusyKey(key);
    setMessage(null);

    try {
      const res = await fetch(
        `/admin/api/bentos?bentoId=${encodeURIComponent(bento.id)}`,
        { method: 'DELETE' }
      );

      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || '弁当の削除に失敗しました。');
      }

      setBentos((prev) => prev.filter((item) => item.id !== bento.id));

      setEditing((prev) => {
        const next = { ...prev };
        delete next[bento.id];
        return next;
      });

      setDeletingId(null);

      setMessage(`「${bento.name}」を削除しました。`);
    } catch (e) {
      console.error(e);

      // 消せなかった理由はカードを開いたまま読ませる。
      // ここで確認を閉じると、なぜ消えなかったのか分からなくなる。
      setMessage(e instanceof Error ? e.message : '弁当の削除に失敗しました。');
    } finally {
      setBusyKey(null);
    }
  };

  // ============================================================
  // 新しい弁当を追加
  // ============================================================

  const handleCreateBento = async () => {
    const name = newName.trim();

    if (!name) {
      setMessage('新しい弁当の名前を入力してください。');
      return;
    }

    if (!Number.isFinite(newPrice) || newPrice < 0) {
      setMessage('値段を正しく入力してください。');
      return;
    }

    setBusyKey('new-bento');
    setMessage(null);

    try {
      const res = await fetch('/admin/api/bentos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, price: newPrice, isAvailable: newAvailable }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || '弁当の登録に失敗しました。');
      }

      const created = json.bento as Bento;

      setBentos((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name, 'ja')));

      setEditing((prev) => ({
        ...prev,
        [created.id]: {
          name: created.name,
          price: created.price,
          isAvailable: created.is_available,
        },
      }));

      setNewName('');
      setNewPrice(400);
      setNewAvailable(true);

      setMessage(`「${created.name}」を登録しました。`);

      // 写真も選んであれば、続けて登録する。
      // 弁当の登録は済んでいるので、写真だけ失敗しても弁当は残る。
      const file = newFile;
      setNewFile(null);

      if (file) {
        setBusyKey(null);
        const ok = await handleUpload(created, file);
        if (!ok) {
          setMessage((prev) =>
            `「${created.name}」を登録しましたが、写真は登録できませんでした。` +
            `一覧のカードの写真を押して、もう一度選んでください。` +
            (prev ? `（${prev}）` : '')
          );
        }
      }
    } catch (e) {
      console.error(e);
      setMessage(e instanceof Error ? e.message : '登録に失敗しました。');
    } finally {
      setBusyKey(null);
    }
  };

  return {
    slots,
    bentos,
    loading,
    busyKey,
    message,
    newName,
    setNewName,
    newPrice,
    newFile,
    setNewFile,
    setNewPrice,
    newAvailable,
    setNewAvailable,
    editing,
    handleBentoChange,
    handleSave,
    handleUpload,
    updateLocal,
    updateEditing,
    handleBentoUpdate,
    handleCreateBento,

    // メッセージ欄。削除の確認を出す前に前の文言を消すため、外からも触れるようにする
    setMessage,

    // 削除・廃止
    deletingId,
    setDeletingId,
    showRetired,
    setShowRetired,
    retiredBentos,
    handleRetire,
    retireConfirm,
    cancelRetireConfirm,
    handleBentoDelete,
    handleRetireAndDelete,

    // 1献立あたりの枚数
    slotsPerGroup,
    minSlots,
    maxSlots,
    countDraft,
    setCountDraft,
    losingSlots,
    handleSlotCount,
  };
}

export type BentoMasterState = ReturnType<typeof useBentoMaster>;
