import { BOARD_CSS } from '@/app/_lib/board';
import { CHALK_FLOWER_CSS, ChalkFlowerCorner } from '@/app/_components/ChalkFlowerCorner';
import { HOWTO_CSS } from '@/app/_lib/howtoCss';
import { caveat, cinzel, yomogi, zenKaku } from '@/app/fonts';
import { PAGE_CSS } from './_lib/pageCss';


const MOBILE_URL = 'https://bento.example.com/admin/mobile';

export const metadata = {
  title: '受取口のはじめかた',
  description: '受取口のスマホを、最初の1回だけ準備する手順です。',
};

const STEPS = [
  {
    title: 'スマホで受取口の画面を開く',
    body: (
      <>
        下のボタンから開けます。
        <br />
        <b>ID とパスワード</b>を聞かれたら、渡されたものを入れてください。
      </>
    ),
  },
  {
    title: 'ホーム画面に追加する',
    body: (
      <>
        <b>iPhone</b>：画面の下にある共有マーク →「ホーム画面に追加」
        <br />
        <b>Android</b>：画面の右上の「⋮」→「ホーム画面に追加」
      </>
    ),
  },
  {
    title: 'アイコンから開く',
    body: (
      <>
        「受取口」という名前のアイコンができます。
        <br />
        昼休みは、これを押すだけで受け渡しの画面が出ます。
      </>
    ),
  },
];

export default function PickupSetupPage() {
  return (
    <div className={`board ${caveat.variable} ${yomogi.variable} ${zenKaku.variable} ${cinzel.variable}`}>
      <style
        dangerouslySetInnerHTML={{ __html: BOARD_CSS + CHALK_FLOWER_CSS + HOWTO_CSS + PAGE_CSS }}
      />

      <div className="board-app sn-app sn-app-add">
        <ChalkFlowerCorner position="tl" />

        <div className="sn-body sn-body-add">
          <p className="su-eyebrow">受取口の先生へ</p>
          <h1 className="sn-h">
            はじめかた
            <span className="su-sub">最初の1回だけ</span>
          </h1>
          <p className="sn-lead-add">
            お弁当を渡すときに使う画面を、スマホに入れておく準備です。3分で終わります。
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
            一度ログインすれば、しばらく聞かれません。
            <b>アイコンから開いたときに毎回パスワードを聞かれる</b>ようなら、
            作った生徒に伝えてください。
          </p>

          <a className="su-cta" href={MOBILE_URL}>
            受取口の画面をひらく
          </a>

          <p className="su-url">{MOBILE_URL}</p>
        </div>
      </div>
    </div>
  );
}
