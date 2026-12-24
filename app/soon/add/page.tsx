import Link from 'next/link';
import { BOARD_CSS } from '@/app/_lib/board';
import { CHALK_FLOWER_CSS, ChalkFlowerCorner } from '@/app/_components/ChalkFlowerCorner';
import { caveat, cinzel, yomogi, zenKaku } from '@/app/fonts';
import { HOWTO_CSS } from '@/app/_lib/howtoCss';
import { PAGE_CSS } from '../_lib/pageCss';


export const metadata = {
  title: 'ホーム画面に追加',
  description: 'BENTO DIRECT をホーム画面に追加する手順です。',
};

const STEPS = [
  {
    title: '共有ボタンを押す',
    body: (
      <>
        <b>iPhone</b>：画面の下にある共有マーク
        <br />
        <b>Android</b>：画面の右上の「⋮」
      </>
    ),
  },
  {
    title: '「ホーム画面に追加」を押す',
    body: <>Android では「アプリをインストール」と出ることもあります。</>,
  },
  {
    title: 'アイコンから開く',
    body: <>次からは、ホーム画面のアイコンを押すだけで開けます。</>,
  },
];

export default function AddToHomePage() {
  return (
    <div className={`board ${caveat.variable} ${yomogi.variable} ${zenKaku.variable} ${cinzel.variable}`}>
      <style dangerouslySetInnerHTML={{ __html: BOARD_CSS + CHALK_FLOWER_CSS + PAGE_CSS + HOWTO_CSS }} />

      <div className="board-app sn-app sn-app-add">
        <ChalkFlowerCorner position="tl" />

        <div className="sn-body sn-body-add">
          <h1 className="sn-h">ホーム画面に追加</h1>
          <p className="sn-lead sn-lead-add">
            一度入れておけば、次からはアイコンを押すだけで開けます。
          </p>

          <ol className="sn-steps">
            {STEPS.map((step, i) => (
              <li key={step.title}>
                <span className="n">{i + 1}</span>
                <div className="t">
                  <b>{step.title}</b>
                  <p>{step.body}</p>
                </div>
              </li>
            ))}
          </ol>

          <p className="sn-note">
            iPhone は、ホーム画面から開いたときに<b>最初の1回だけ</b>名前の入力が必要です。
          </p>

          <Link className="sn-back" href="/soon">
            ← もどる
          </Link>
        </div>
      </div>
    </div>
  );
}
