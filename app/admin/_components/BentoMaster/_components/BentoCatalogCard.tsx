import { Bento, EditingBento } from '../_lib/types';

type Props = {
  bento: Bento;
  value: EditingBento;
  busy: boolean;
  onChangeEditing: (bentoId: string, patch: Partial<EditingBento>) => void;
  onUpload: (bento: Bento, file: File) => void;
  onSave: (bento: Bento) => void;

  // 廃止＆削除
  confirmingDelete: boolean;
  onAskDelete: (bento: Bento) => void;
  onCancelDelete: () => void;
  onRetireAndDelete: (bento: Bento) => void;

  // 廃止の確認待ち（締切前の予約が残っている場合だけ出る）
  retireConfirm: { cancellableCount: number; lockedCount: number } | null;
  onConfirmRetire: (bento: Bento) => void;
  onCancelRetireConfirm: () => void;
};

export function BentoCatalogCard({
  bento,
  value,
  busy,
  onChangeEditing,
  onUpload,
  onSave,
  confirmingDelete,
  onAskDelete,
  onCancelDelete,
  onRetireAndDelete,
  retireConfirm,
  onConfirmRetire,
  onCancelRetireConfirm,
}: Props) {
  const dirty = value.name !== bento.name || value.price !== bento.price;

  // 1弁当＝1行の一覧。
  // 名前の欄を広く取り、めったに使わない［廃止＆削除］は行の右端に小さく置く。
  return (
    <div className={`bm-master-card${confirmingDelete || retireConfirm ? ' asking' : ''}`}>
      {/* サムネイル自体が写真の登録ボタン。押すとファイル選択が開く。

          **display:block を必ず書くこと。**
          label は既定が inline で、width / height / aspect-ratio が効かない。
          指定しても静かに無視され、写真が元のサイズで出る。 */}
      <label
        className={`bm-master-thumb${busy ? ' busy' : ''}`}
        title="押すと写真を選べます"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bento.image_url || '/images/placeholder.jpg'} alt={bento.name} />

        <span className="cap">{busy ? '登録中' : bento.image_url ? '写真を変更' : '写真を追加'}</span>

        <input
          type="file"
          accept="image/*"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUpload(bento, file);
            // 同じ写真を選び直せるよう、毎回空にする
            e.target.value = '';
          }}
        />
      </label>

      {/* 見出しは一覧の上に1回だけ出すので、ここでは読み上げ用にだけ残す */}
      <input
        className="bm-master-name-input"
        aria-label="商品名"
        type="text"
        value={value.name}
        onChange={(e) => onChangeEditing(bento.id, { name: e.target.value })}
        disabled={busy}
      />

      <div className="bm-master-edit">
        <input
          className="bm-master-price-input"
          aria-label="値段"
          type="number"
          min={0}
          step={10}
          value={value.price}
          onChange={(e) => onChangeEditing(bento.id, { price: Number(e.target.value) })}
          disabled={busy}
        />
        <span>円</span>
      </div>

      <div className="bm-master-actions">
        {confirmingDelete ? (
          <div className="bm-master-confirm">
            {/* カードの幅が狭いので短く。詳しい結果は押したあとのメッセージで伝える */}
            <span className="bm-master-ask">注文の記録がある弁当は、削除せず廃止になります。</span>

            <button
              className="nt-btn bm-master-del-go"
              onClick={() => onRetireAndDelete(bento)}
              disabled={busy}
            >
              {busy ? '処理中...' : '廃止＆削除する'}
            </button>

            <button className="nt-btn" onClick={onCancelDelete} disabled={busy}>
              やめる
            </button>
          </div>
        ) : retireConfirm ? (
          <div className="bm-master-confirm">
            <span className="bm-master-ask">
              締切前の予約が{retireConfirm.cancellableCount}件あります。
              廃止にすると一括でキャンセルされます。
              {retireConfirm.lockedCount > 0 &&
                `（締切を過ぎた${retireConfirm.lockedCount}件はそのまま残ります）`}
            </span>

            <button
              className="nt-btn bm-master-del-go"
              onClick={() => onConfirmRetire(bento)}
              disabled={busy}
            >
              {busy ? '処理中...' : '廃止する'}
            </button>

            <button className="nt-btn" onClick={onCancelRetireConfirm} disabled={busy}>
              やめる
            </button>
          </div>
        ) : (
          <>
            {dirty && (
              <button
                className="nt-btn bm-master-save is-dirty"
                onClick={() => onSave(bento)}
                disabled={busy}
              >
                {busy ? '保存中...' : '変更を保存'}
              </button>
            )}

            <button
              className="nt-btn bm-master-del"
              onClick={() => onAskDelete(bento)}
              disabled={busy}
              title="注文が無ければ削除、注文の記録があれば廃止（生徒に出なくなる）になります。"
            >
              廃止＆削除
            </button>
          </>
        )}
      </div>
    </div>
  );
}
