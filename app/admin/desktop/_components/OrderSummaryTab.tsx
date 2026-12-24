import { formatJaDate } from '../_lib/dateHelpers';

type Props = {
  selectedDate: string;
  bentoSummary: Record<string, number>;
};

// 発注集計。この数量を業者へ発注する。
export function OrderSummaryTab({ selectedDate, bentoSummary }: Props) {
  return (
    <div>
      {/* 見出しは「注文管理」。どのページかは上の切り替えで分かるので、ここには出さない */}
      {Object.keys(bentoSummary).length === 0 ? (
        <div className="ad-empty">{selectedDate ? `${formatJaDate(selectedDate)}の注文はありません` : '受け取れる日がありません'}</div>
      ) : (
        <div className="ad-grid">
          {Object.entries(bentoSummary).map(([bentoName, count]) => (
            <div className="nt-card ad-sum" key={bentoName}>
              <div>
                <div className="nm">{bentoName}</div>
              </div>

              <div className="ct">
                {count}
                <small>個</small>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
