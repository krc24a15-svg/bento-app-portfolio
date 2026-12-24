import { useEffect, useMemo } from 'react';

type Props = {
  newName: string;
  onChangeName: (value: string) => void;
  newPrice: number;
  onChangePrice: (value: number) => void;
  newFile: File | null;
  onChangeFile: (file: File | null) => void;
  busy: boolean;
  onSubmit: () => void;
};

export function NewBentoForm({
  newName,
  onChangeName,
  newPrice,
  onChangePrice,
  newFile,
  onChangeFile,
  busy,
  onSubmit,
}: Props) {
  const previewUrl = useMemo(() => (newFile ? URL.createObjectURL(newFile) : null), [newFile]);
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  return (
    <div className="bm-master-add">
      <div className="bm-add-title">新しい弁当を登録</div>

      <div className="bm-add-form">
        <div className="bm-add-field">
          <span className="bm-add-lb">写真</span>

          {/* 押すとファイル選択が開く。カードの写真と同じ作り */}
          <label className={`bm-add-photo${busy ? ' busy' : ''}`}>
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt="選んだ写真" />
            ) : (
              <span className="ph">写真を選ぶ</span>
            )}

            <input
              type="file"
              accept="image/*"
              disabled={busy}
              onChange={(e) => {
                onChangeFile(e.target.files?.[0] ?? null);
                e.target.value = '';
              }}
            />
          </label>

          {newFile && (
            <button
              type="button"
              className="bm-add-clear"
              onClick={() => onChangeFile(null)}
              disabled={busy}
            >
              写真を外す
            </button>
          )}
        </div>

        <div className="bm-add-fields">
          <label className="bm-add-field">
            <span className="bm-add-lb">商品名</span>
            <input
              className="bm-add-input"
              type="text"
              value={newName}
              onChange={(e) => onChangeName(e.target.value)}
              placeholder="例：唐揚げ弁当"
              disabled={busy}
            />
          </label>

          <label className="bm-add-field">
            <span className="bm-add-lb">値段</span>
            <span className="bm-add-price">
              <input
                className="bm-add-input"
                type="number"
                min={0}
                step={10}
                value={newPrice}
                onChange={(e) => onChangePrice(Number(e.target.value))}
                disabled={busy}
              />
              <span>円</span>
            </span>
          </label>

          <button
            className="nt-btn nt-btn-fill bm-add-go"
            onClick={onSubmit}
            disabled={busy || !newName.trim()}
          >
            {busy ? '登録中...' : '登録する'}
          </button>
        </div>
      </div>
    </div>
  );
}
