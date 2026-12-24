import { Bento, GROUPS, Slot } from '../_lib/types';
import { SlotCell } from './SlotCell';

type Props = {
  slots: Slot[];
  bentos: Bento[];
  busyKey: string | null;
  onBentoChange: (slot: Slot, bentoId: string) => void;
  onSave: (slot: Slot) => void;

  // 1献立あたりの枚数
  slotsPerGroup: number;
  minSlots: number;
  maxSlots: number;
  countDraft: number;
  onChangeCountDraft: (value: number) => void;
  losingSlots: string[];
  onApplyCount: () => void;
};

export function SlotsPage({
  slots,
  bentos,
  busyKey,
  onBentoChange,
  onSave,
  slotsPerGroup,
  minSlots,
  maxSlots,
  countDraft,
  onChangeCountDraft,
  losingSlots,
  onApplyCount,
}: Props) {
  const countBusy = busyKey === 'slot-count';

  // 弁当を選んでいない枠。**生徒のお品書きには出ない。**
  // 枚数を増やしただけでは生徒側は変わらないので、ここで名指しで知らせる。
  const emptySlots = slots
    .filter((slot) => !slot.bentoId)
    .map((slot) => `${slot.groupCode}${slot.slotNo}`);

  // 列の番号（1〜N枠目）
  const slotNos = Array.from({ length: slotsPerGroup }, (_, i) => i + 1);

  // 同じ献立の中で、同じ弁当が2枠以上に入っていないか。
  // 入っていると、その日のお品書きに同じ弁当が並んでしまう。
  // 選び直すまで残るので、気づけるように名前を出し、マスにも印を付ける。
  const duplicatedIds = (group: string) => {
    const seen = new Set<string>();
    const dup = new Set<string>();
    for (const slot of slots) {
      if (slot.groupCode !== group || !slot.bentoId) continue;
      if (seen.has(slot.bentoId)) dup.add(slot.bentoId);
      seen.add(slot.bentoId);
    }
    return dup;
  };

  const duplicates = GROUPS.map((group) => {
    const ids = duplicatedIds(group);
    const names = [...ids].map(
      (id) => bentos.find((b) => b.id === id)?.name || id
    );
    return { group, names };
  }).filter((d) => d.names.length > 0);

  return (
    <>
      <div className="nt-h">
        <h2>献立の組み合わせ</h2>
      </div>


      {/* ==================================================
          1献立あたりの枚数
          ================================================== */}

      <div className="bm-count">
        <span className="bm-count-lb">1つの献立に出す弁当</span>

        <select
          value={countDraft}
          onChange={(e) => onChangeCountDraft(Number(e.target.value))}
          disabled={countBusy}
        >
          {/* 選べるのは 4〜5 枚。3枚以下は運用しないと決まっている。
              範囲はAPIが返した値をそのまま使うこと（lib/slotsPerGroup.ts が正）。 */}
          {Array.from({ length: maxSlots - minSlots + 1 }, (_, i) => minSlots + i).map((n) => (
            <option key={n} value={n}>
              {n} 枚
            </option>
          ))}
        </select>

        <button
          className={`nt-btn${countDraft !== slotsPerGroup ? ' nt-btn-fill' : ''}`}
          onClick={onApplyCount}
          disabled={countBusy || countDraft === slotsPerGroup}
        >
          {countBusy ? '変更中...' : '変更'}
        </button>

        <p className="bm-count-note">
          A〜E すべての献立に反映されます（Aだけ5枚、はできません）。
          選べるのは{minSlots}〜{maxSlots}枚です。
        </p>

        {/* 空の枠。増やしただけでは生徒側は変わらないので、名指しで知らせる。
            「5枚に設定したのにお品書きが4品のまま」の原因はこれ。 */}
        {emptySlots.length > 0 && (
          <p className="bm-count-warn">
            <b>{emptySlots.join('・')}</b> に弁当が入っていません（
            {emptySlots.length}枠）。
            <br />
            <b>空の枠は生徒のお品書きに出ません。</b>
            枚数を増やしただけでは変わらないので、表で弁当を選んで［保存］を押してください。
          </p>
        )}

        {/* 減らすと配置が消える。押す前に、何が消えるか名前で出す。
            「変更しました」の後に気づいても戻せないため。 */}
        {countDraft < slotsPerGroup && (
          <p className="bm-count-warn">
            {losingSlots.length > 0 ? (
              <>
                <b>{losingSlots.join('・')}</b>
                {' の配置が外れます'}（{losingSlots.length}件）。 弁当そのものは消えません。
              </>
            ) : (
              <>
                {countDraft + 1}枠目以降が無くなります。
                いまは何も置いていないので、消える配置はありません。
              </>
            )}
          </p>
        )}
      </div>

      {/* ==================================================
          献立の表。行が A〜E、列が 1〜N 枠目。
          2026-12-23：献立ごとのカードを縦に5段並べていたのを1枚の表にした。
          20〜25枠がひと目で見渡せ、横に並べて見比べられる。
          ================================================== */}

      {duplicates.length > 0 && (
        <div className="bm-warn">
          {duplicates.map(({ group, names }) => (
            <div key={group}>
              献立{group}で <b>{names.join('・')}</b> が重複しています。
            </div>
          ))}
          同じ日に同じ弁当が2つ並ぶので、どちらかを別の弁当に変えてください。
        </div>
      )}

      <div className="bm-table-wrap">
        <table className="bm-table">
          <thead>
            <tr>
              <th className="bm-th-group">献立</th>
              {slotNos.map((n) => (
                <th key={n}>{n}枠目</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {GROUPS.map((group) => {
              const dupIds = duplicatedIds(group);

              return (
                <tr key={group}>
                  <th className="bm-th-group" scope="row">
                    {group}
                  </th>
                  {slotNos.map((n) => {
                    const slot = slots.find((x) => x.groupCode === group && x.slotNo === n);
                    if (!slot) return <td key={n} className="bm-cell empty" />;

                    const key = `${group}${n}`;
                    return (
                      <SlotCell
                        key={key}
                        slot={slot}
                        bentos={bentos}
                        busy={busyKey === key}
                        duplicated={!!slot.bentoId && dupIds.has(slot.bentoId)}
                        isUsedElsewhereInGroup={(bentoId) =>
                          slots.some(
                            (other) =>
                              other.groupCode === group &&
                              other.slotNo !== n &&
                              other.bentoId === bentoId
                          )
                        }
                        onBentoChange={onBentoChange}
                        onSave={onSave}
                      />
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="bm-table-note">
        献立A〜Eは、販売日ごとに順番に回ります。どの日がどの献立かは「販売カレンダー」で確認できます。
      </p>
    </>
  );
}
