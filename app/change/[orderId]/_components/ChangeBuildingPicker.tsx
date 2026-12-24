'use client';

import { BUILDINGS } from '@/app/confirm/_lib/constants';
import { useT } from '@/app/_lib/i18n/useT';

type Props = {
  selectedBuilding: string;
  onSelect: (building: string) => void;
  /** その受取日に受け取りが無い号館（金曜の5号館など）。押せない形で残す */
  closedBuildings?: string[];
};

// 受け取る号館。確認画面の BuildingPicker と同じ見た目・同じ選択肢。
export function ChangeBuildingPicker({ selectedBuilding, onSelect, closedBuildings = [] }: Props) {
  const t = useT();

  return (
    <div className="ch-block">
      <div className="lb">Pick Up</div>
      <div className="sub">{t('受け取る号館をえらんでください。')}</div>
      <div className="ch-halls">
        {BUILDINGS.map((b) => {
          const closed = closedBuildings.includes(b);

          return (
            <button
              key={b}
              type="button"
              className={`ch-hall${selectedBuilding === b ? ' on' : ''}`}
              aria-pressed={selectedBuilding === b}
              disabled={closed}
              onClick={() => onSelect(b)}
            >
              {t(b)}
              {closed && <span className="off">{t('受取なし')}</span>}
            </button>
          );
        })}

      </div>
    </div>
  );
}
