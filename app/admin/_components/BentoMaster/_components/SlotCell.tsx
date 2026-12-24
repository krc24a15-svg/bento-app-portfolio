import { Bento, Slot } from '../_lib/types';

type Props = {
  slot: Slot;
  bentos: Bento[];
  busy: boolean;
  /** 同じ献立の別の枠と同じ弁当が入っている */
  duplicated: boolean;
  isUsedElsewhereInGroup: (bentoId: string) => boolean;
  onBentoChange: (slot: Slot, bentoId: string) => void;
  onSave: (slot: Slot) => void;
};

/**
 * 献立の表の1マス（例：A1）。
 *
 * 表の1マスにしてある理由：
 *   ・写真は外した。ここでの仕事は「どの枠にどの弁当か」なので、名前を全部見せる方を優先する
 *     （写真は「弁当登録」で管理している）
 *   ・弁当名は選択欄に出ているので、下にもう一度書くのをやめた
 *   ・［保存］は変えたマスにだけ出す。変えていないマスに保存ボタンは要らない
 * 保存は今まで通り1マスずつ（まとめて保存にはしない、と決めている）。
 */
export function SlotCell({
  slot,
  bentos,
  busy,
  duplicated,
  isUsedElsewhereInGroup,
  onBentoChange,
  onSave,
}: Props) {
  const key = `${slot.groupCode}${slot.slotNo}`;

  // 弁当を選んでいない枠。
  //
  // **生徒のお品書きには出ない。**
  // menu_slots に行が無いだけなので、生徒側から見ると「その枠は存在しない」。
  // 枚数を4→5に増やしたのに5枠目を埋めていない、という状態が
  // 見た目で分からず「設定したのに反映されない」と誤解されやすい。
  const empty = !slot.bentoId;
  const retired = !!slot.bentoId && !slot.isAvailable;

  const cls = [
    'bm-cell',
    empty && 'empty',
    retired && 'off',
    slot.dirty && 'dirty',
    duplicated && 'dup',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <td className={cls}>
      <div className="bm-cell-in">
        <select
          className="bm-select"
          aria-label={`${key}の弁当`}
          title={slot.name || undefined}
          value={slot.bentoId ?? ''}
          onChange={(e) => onBentoChange(slot, e.target.value)}
          disabled={busy}
        >
          <option value="">（空き）</option>

          {/* 同じ献立（A〜E）の別の枠に置いてある弁当は選べない。
              同じグループ内で重複させると、その日のお品書きに
              同じ弁当が2つ並んでしまう（実際 A1 と A3 が同じ弁当になっていた）。
              別のグループとの重複は問題ない（別の日に出るため）。 */}
          {bentos
            .filter(
              (bento) =>
                // 廃止した弁当は新たに置けない。
                // ただし、いまこの枠に入っている弁当だけは選択肢から消さないこと。
                // 消すと select が空欄になり、置いてある弁当が分からなくなる。
                bento.is_available || bento.id === slot.bentoId
            )
            .map((bento) => {
              const usedInGroup = isUsedElsewhereInGroup(bento.id);

              return (
                <option key={bento.id} value={bento.id} disabled={usedInGroup}>
                  {bento.name}
                  {usedInGroup ? `（${slot.groupCode}で使用中）` : ''}
                  {!bento.is_available ? '（廃止）' : ''}
                </option>
              );
            })}
        </select>
      </div>

      {/* マスの下の1行。必要なときだけ出す。
          空きの枠には出さない（灰色の地と「（空き）」で分かり、
          生徒に出ないことは表の上の注意書きで名指ししている） */}
      {slot.dirty ? (
        <div className="bm-cell-ft">
          <span className="bm-dirty">未保存</span>
          <button
            className="nt-btn nt-btn-fill bm-cell-save"
            onClick={() => onSave(slot)}
            disabled={busy || !slot.bentoId}
          >
            {busy ? '保存中…' : '保存'}
          </button>
        </div>
      ) : retired ? (
        <div className="bm-cell-ft bm-cell-note">廃止した弁当です</div>
      ) : null}
    </td>
  );
}
