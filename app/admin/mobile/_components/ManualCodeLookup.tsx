type Props = {
  manualId: string;
  onChangeManualId: (value: string) => void;
  onSubmit: () => void;
  scannerError: string | null;
};

export function ManualCodeLookup({ manualId, onChangeManualId, onSubmit, scannerError }: Props) {
  return (
    <div className="mb-manual">
      <p>予約番号を入力</p>
      <div className="row">
        <input
          className="nt-input mb-code-input"
          type="text"
          inputMode="numeric"
          autoCorrect="off"
          spellCheck={false}
          value={manualId}
          onChange={(e) => onChangeManualId(e.target.value)}
          placeholder="予約番号（例 0429）"
        />
        <button className="nt-btn nt-btn-fill" type="button" onClick={onSubmit}>
          照合
        </button>
      </div>
      {scannerError && <div className="mb-err">{scannerError}</div>}
    </div>
  );
}
