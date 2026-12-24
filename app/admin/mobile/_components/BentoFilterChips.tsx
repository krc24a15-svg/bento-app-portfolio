import { useEffect, useRef, useState } from 'react';

type Props = {
  bentoFilter: string | null;
  onChange: (name: string | null) => void;
  bentoCounts: { name: string; total: number; pending: number }[];
  totalCount: number;
};

export function BentoFilterChips({ bentoFilter, onChange, bentoCounts, totalCount }: Props) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState({ width: 0, left: 0 });

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;

    const update = () => {
      const { clientWidth, scrollWidth, scrollLeft } = row;
      // はみ出していないときはバーを出さない
      if (scrollWidth <= clientWidth + 1) return setBar({ width: 0, left: 0 });
      setBar({ width: (clientWidth / scrollWidth) * 100, left: (scrollLeft / scrollWidth) * 100 });
    };

    update();
    row.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      row.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [bentoCounts.length]);

  if (totalCount === 0) return null;

  return (
    <div className="mb-chips">
      <span className="lb">お弁当でしぼる</span>
      <div className="row" ref={rowRef}>
        <button className={bentoFilter === null ? 'on' : ''} onClick={() => onChange(null)}>
          全部のお弁当 <b>{totalCount}個</b>
        </button>
        {bentoCounts.map((b) => (
          <button
            key={b.name}
            className={bentoFilter === b.name ? 'on' : ''}
            onClick={() => onChange(bentoFilter === b.name ? null : b.name)}
          >
            {b.name} <b>{b.total}個</b>
          </button>
        ))}
      </div>

      {bar.width > 0 && (
        <div className="track" aria-hidden>
          <div className="thumb" style={{ width: `${bar.width}%`, left: `${bar.left}%` }} />
        </div>
      )}
    </div>
  );
}
