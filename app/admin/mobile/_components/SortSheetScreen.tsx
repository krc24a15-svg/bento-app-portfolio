import { SortSheetState } from '../_hooks/useSortSheet';
import { BuildingPickerScreen } from './BuildingPickerScreen';

type Props = {
  sortSheet: SortSheetState;
  onBack: () => void;
};

/**
 * 号館仕分け。届いた弁当を号館ごとに分ける作業の画面。
 *
 * 弁当屋さんは号館ごとに分けて納品してくれないので、
 * 受け取った側がこの表を見て自分たちで分ける。
 *
 * 号館をえらんでから、その号館ぶんだけを出す。
 * 全号館を1画面に出すと、いま数えているのがどこの分か見失う。
 *
 * **本日ぶんだけを出す。** 仕分けは当日の納品に対してしかやらない。
 */
export function SortSheetScreen({ sortSheet, onBack }: Props) {
  const {
    selectedBuilding,
    setSelectedBuilding,
    loading,
    error,
    todayLabel,
    bentoNames,
    grid,
    buildingTotals,
    total,
  } = sortSheet;

  // どの号館を分けるか。個数をボタンに出しておく
  if (!selectedBuilding) {
    return (
      <>
        {error && (
          <div className="mb-body">
            <div className="mb-err">{error}</div>
          </div>
        )}

        <BuildingPickerScreen
          heading="どの号館を分ける？"
          lead={
            loading
              ? '読み込んでいます...'
              : `${todayLabel} 受け取り／本日ぜんぶで ${total} 個。分ける号館をえらんでください。`
          }
          goLabel=""
          counts={buildingTotals}
          onSelect={setSelectedBuilding}
          onBack={onBack}
        />
      </>
    );
  }

  const items = bentoNames
    // その号館に無い弁当は行ごと出さない。
    // 「0個」の行が並ぶと、分ける弁当の行が埋もれて見えなくなる。
    .filter((name) => (grid[selectedBuilding]?.[name] || 0) > 0)
    .map((name) => ({ name, count: grid[selectedBuilding][name] }));

  return (
    <div className="mb-sort">
      {/* 戻るは左上（MobileHeader と同じ） */}
      <div className="mb-head">
        <button className="mb-back" onClick={() => setSelectedBuilding(null)}>
          ‹ 戻る
        </button>
        <div className="t">
          {selectedBuilding}
          <span className="sub">{todayLabel} 仕分け</span>
        </div>
      </div>

      <div className="mb-body">
        {error && <div className="mb-err">{error}</div>}

        <div className="mb-sorttop">
          <span className="k">{selectedBuilding}へ分ける数</span>
          <span className="v">
            {buildingTotals[selectedBuilding] ?? 0}
            <small>個</small>
          </span>
        </div>

        {items.length === 0 ? (
          <p className="mb-none">
            {selectedBuilding} に分ける弁当はありません。
          </p>
        ) : (
          <div className="mb-sortcard">
            <div className="bd">
              {items.map((item) => (
                <div className="nt-row" key={item.name}>
                  <span className="nm">{item.name}</span>
                  <span className="nt-num qty">
                    {item.count}
                    <small>個</small>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
