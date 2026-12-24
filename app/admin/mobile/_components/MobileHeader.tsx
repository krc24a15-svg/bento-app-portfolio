type Props = {
  selectedBuilding: string;
  onChangeBuilding: () => void;
};

export function MobileHeader({ selectedBuilding, onChangeBuilding }: Props) {
  return (
    <header className="mb-head">
      <button className="mb-back" onClick={onChangeBuilding}>
        ‹ 戻る
      </button>
      <div className="t">{selectedBuilding}</div>
    </header>
  );
}
