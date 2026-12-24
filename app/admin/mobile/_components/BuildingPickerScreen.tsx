import { BUILDINGS } from '../_lib/types';

type Props = {
  onSelect: (building: string) => void;
  onBack: () => void;
  /** 見出し。受取作業と号館仕分けで文言が変わる */
  heading: string;
  lead: string;
  /** ボタンの右に出す案内。counts を渡したときは個数に置き換わる */
  goLabel: string;
  /** 号館ごとの個数。渡すとボタンの右が個数になる（号館仕分けで使う） */
  counts?: Record<string, number>;
};

/**
 * 号館をえらぶ画面。受取作業でも号館仕分けでも使う。
 *
 * 仕分けのときは、その号館へ何個分けるのかをボタンの時点で出す。
 * 数を先に見てから中身を開くほうが、数え間違いに気づきやすい。
 */
export function BuildingPickerScreen({
  onSelect,
  onBack,
  heading,
  lead,
  goLabel,
  counts,
}: Props) {
  return (
    <div className="mb-pick">
      <button className="mb-back mb-back-top" onClick={onBack}>
        ‹ 戻る
      </button>

      <div className="nt-h">
        <span className="e">PICK UP DESK</span>
        <h2>{heading}</h2>
        <p>{lead}</p>
      </div>

      {BUILDINGS.map((building) => (
        <button key={building} className="mb-hall" onClick={() => onSelect(building)}>
          <div>
            <div className="lb">LOCATION</div>
            <div className="nm">{building}</div>
          </div>

          {counts ? (
            <div className="ct">
              {counts[building] ?? 0}
              <small>個</small>
            </div>
          ) : (
            <div className="go">{goLabel}</div>
          )}
        </button>
      ))}
    </div>
  );
}
