import { MobileMode } from '../_hooks/useMobileMode';

type Props = {
  onSelect: (mode: MobileMode) => void;
};

const MODES: { key: MobileMode; en: string; jp: string; go: string }[] = [
  {
    key: 'sort',
    en: 'SORTING',
    jp: '号館仕分け',
    go: '本日分を仕分ける ›',
  },
  {
    key: 'receive',
    en: 'PICK UP DESK',
    jp: '受取作業',
    go: '担当の号館をえらぶ ›',
  },
];

/**
 * 受取口のスマホ画面の入口。
 *
 * 仕分けは昼前に1回、受取は昼休みのあいだずっと、と作業が分かれている。
 * 以前は受取作業の画面しか無く、号館を選ぶところから始まっていた。
 */
export function ModePickerScreen({ onSelect }: Props) {
  return (
    <div className="mb-pick">
      <div className="nt-h">
        <span className="e">PICK UP DESK</span>
        <h2>どちらの作業？</h2>
        <p>いまからやる作業をえらんでください。</p>
      </div>

      {MODES.map((m) => (
        <button key={m.key} className="mb-hall" onClick={() => onSelect(m.key)}>
          <div>
            <div className="lb">{m.en}</div>
            <div className="nm">{m.jp}</div>
          </div>
          <div className="go">{m.go}</div>
        </button>
      ))}

      <a className="mb-sheetlink" href="/admin/manual/pickup.html" target="_blank" rel="noreferrer">
        使い方をみる
      </a>
    </div>
  );
}
