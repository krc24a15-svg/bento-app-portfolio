import { PendingStudent } from '../_lib/types';

type Props = {
  selectedBuilding: string;
  students: PendingStudent[];
  onClose: () => void;
};

export function CallListModal({ selectedBuilding, students, onClose }: Props) {
  return (
    <div className="mb-modal" onClick={onClose}>
      <div className="mb-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="hd">
          <div className="nm">Call List</div>
          <div className="sub">
            【{selectedBuilding}】{students.length}名 が未受取です
          </div>
        </div>

        <div className="bd">
          {students.map((student, index) => (
            <div className="mb-person" key={`${student.phone || student.name}-${index}`}>
              <div>
                <span className="nm">{student.name} 様</span>
                {student.classText && <span className="cls">{student.classText}</span>}
              </div>
              <div className="items">
                {student.items.map((item, i) => (
                  <div key={i}>・{item}</div>
                ))}
              </div>

              {student.phone ? (
                <a className="mb-tel" href={`tel:${student.phone.replace(/[^0-9+]/g, '')}`}>
                  {student.phone} に発信
                </a>
              ) : (
                <div className="mb-tel off">電話番号が未登録です</div>
              )}
            </div>
          ))}
        </div>

        <div className="ft">
          <button className="nt-btn" onClick={onClose}>
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
}
