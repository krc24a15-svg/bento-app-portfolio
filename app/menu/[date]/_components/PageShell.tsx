import { BOARD_CSS } from '@/app/_lib/board';
import { NOTICE_CSS } from '@/app/_lib/notice';
import { caveat, yomogi, zenKaku } from '@/app/fonts';
import { PAGE_CSS } from '../_lib/pageCss';
// 花の絵は外したが、CSSは小鳥が使い回しているので読み込みは残す
import { CHALK_FLOWER_CSS } from '@/app/_components/ChalkFlowerCorner';

type Props = {
  children: React.ReactNode;
  overlay?: React.ReactNode;
};

// 画面の骨組み。
//
// 中身は必ず .board-app の中へ入れること。
// 黒板の枠（幅480px・下地のグラデーション・チョークのざらつき）は
// すべて .board-app が持っているので、直接 .board の下に置くと
// 画面幅いっぱいに広がって罫線だけが残る見た目になる。
//
// 画面に固定するもの（下部ボタン・おまかせ）は overlay に渡す。
// .board の外に出すと CSS変数（--chalk など）が届かず、枠線が既定の黒になる。
export function PageShell({ children, overlay }: Props) {
  return (
    <div className={`board ${caveat.variable} ${yomogi.variable} ${zenKaku.variable}`}>
      <style dangerouslySetInnerHTML={{ __html: BOARD_CSS + NOTICE_CSS + PAGE_CSS + CHALK_FLOWER_CSS }} />
      <div className="board-app">

        {children}
      </div>
      {overlay}
    </div>
  );
}
