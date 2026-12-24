import { BOARD_CSS } from '@/app/_lib/board';
import { caveat, yomogi, zenKaku } from '@/app/fonts';
import { PAGE_CSS as MENU_CSS } from '@/app/menu/[date]/_lib/pageCss';
import { CHANGE_CSS } from '../_lib/pageCss';
import { CHALK_FLOWER_CSS } from '@/app/_components/ChalkFlowerCorner';

type Props = {
  children: React.ReactNode;
  overlay?: React.ReactNode;
};

// 予約の変更画面の骨組み。お品書きの PageShell と同じ作りに、
// 黒板のオレンジの重ね（.ch-tint）を足したもの。
//
// 画面に固定するもの（下の保存ボタン）は overlay に渡す。
// .board の外に出すと CSS変数（--chalk など）が届かない。
export function ChangePageShell({ children, overlay }: Props) {
  return (
    <div className={`board ${caveat.variable} ${yomogi.variable} ${zenKaku.variable}`}>
      <style
        dangerouslySetInnerHTML={{ __html: BOARD_CSS + MENU_CSS + CHALK_FLOWER_CSS + CHANGE_CSS }}
      />
      <div className="board-app">
        <div className="ch-tint" aria-hidden />

        {children}
      </div>
      {overlay}
    </div>
  );
}
