import { OrderPage, ORDER_PAGES } from '../_lib/types';

type Props = {
  orderPage: OrderPage;
  onChange: (page: OrderPage) => void;
};

// ページ切り替え。どちらのページでも同じ位置に出す。印刷には出さない。
export function OrderPageNav({ orderPage, onChange }: Props) {
  return (
    <div className="nt-pages no-print">
      {ORDER_PAGES.map((item) => (
        <button
          key={item.key}
          type="button"
          className={`nt-page-btn${orderPage === item.key ? ' on' : ''}`}
          onClick={() => onChange(item.key)}
        >
          <span className="j">{item.jp}</span>
        </button>
      ))}
    </div>
  );
}
