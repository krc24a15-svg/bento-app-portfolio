import { formatJaDate } from '../_lib/dateHelpers';
import {
  FAX_SCHOOL_LABEL,
  FAX_SENDER,
  FAX_VENDOR,
  formatFaxDate,
} from '../_lib/faxSheet';

type Props = {
  selectedDate: string;
  bentoSummary: Record<string, number>;
  totalCount: number;
};

export function OrderFaxTab({ selectedDate, bentoSummary, totalCount }: Props) {
  const rows = Object.entries(bentoSummary);

  return (
    <div>
      {/* 見出しは「注文管理」。どのページかは上の切り替えで分かるので、ここには出さない。
          印刷は注文があるときだけ（0件の送信票を送ることはない） */}
      {rows.length > 0 && (
        <div className="ad-bar no-print">
          <button className="nt-btn nt-btn-fill" onClick={() => window.print()}>
            印刷
          </button>
        </div>
      )}

      <div className="ad-fax">
        {/* 宛先。紙では左上にある */}
        <div className="to">
          <b>{FAX_VENDOR.name}　御中</b>
          <span>（{FAX_VENDOR.phone}）</span>
        </div>

        {/* 表題。紙では中央に1行で書かれている */}
        <h2 className="ttl">
          {FAX_SCHOOL_LABEL}　{selectedDate ? formatFaxDate(selectedDate) : '—'}
          受け取り　お弁当注文表
        </h2>

        {rows.length === 0 ? (
          <div className="ad-empty">{selectedDate ? `${formatJaDate(selectedDate)}の注文はありません` : '受け取れる日がありません'}</div>
        ) : (
          <div className="ad-faxwrap">
            <table className="ad-faxtbl">
              <thead>
                <tr>
                  <th className="hd" />
                  {rows.map(([name]) => (
                    <th key={name}>{name}</th>
                  ))}
                  <th className="sum">合計</th>
                </tr>
              </thead>

              <tbody>
                <tr>
                  <th className="hd">注文数</th>
                  {rows.map(([name, count]) => (
                    <td key={name}>{count}</td>
                  ))}
                  <td className="sum">{totalCount}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* 発注元。紙では右下にある */}
        <div className="from">
          <b>{FAX_SENDER.school}</b>
          <span>TEL　{FAX_SENDER.tel}</span>
          <span>FAX　{FAX_SENDER.fax}</span>
        </div>
      </div>
    </div>
  );
}
