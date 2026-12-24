import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BOARD_CSS } from '@/app/_lib/board';
import { CHALK_FLOWER_CSS, ChalkFlowerCorner } from '@/app/_components/ChalkFlowerCorner';
import { caveat, cinzel, yomogi, zenKaku } from '@/app/fonts';
import { headers } from 'next/headers';
import {
  FIRST_PICKUP_DATE,
  GATE_HEADER,
  isBeforeOpen,
  OPEN_DATE,
  OPEN_DATE_LABEL,
} from '@/lib/openDate';
import { PAGE_CSS } from './_lib/pageCss';


export const metadata = {
  title: 'BENTO DIRECT',
  description: `${OPEN_DATE_LABEL} から予約できます。`,
};

// 日付をまたいだ瞬間に開けたいので、毎回サーバーで判定する
export const dynamic = 'force-dynamic';

/** 「10/3（土）」の形。曜日は日本時間で数える */
function withWeekday(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const weekday = ['日', '月', '火', '水', '木', '金', '土'][
    new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  ];
  return `${m}/${d}（${weekday}）`;
}

export default async function SoonPage() {
  // 開ける日を過ぎたら、この画面は用済み。お品書きへ送る。
  // ホーム画面に追加した人がこのURLを覚えていても、そのまま使えるようにするため。
  //
  // ただし送り返すのは、**自分でこのアドレスを開いた人だけ**。
  // proxy.ts が差し替えた場合（目印つき）は送り返さない。
  // 送り返すと、開ける日の境目で差し替えとぶつかって輪になる。
  const rewritten = (await headers()).get(GATE_HEADER) === '1';

  if (!rewritten && !isBeforeOpen()) {
    redirect('/');
  }

  return (
    <div className={`board ${caveat.variable} ${yomogi.variable} ${zenKaku.variable} ${cinzel.variable}`}>
      <style dangerouslySetInnerHTML={{ __html: BOARD_CSS + CHALK_FLOWER_CSS + PAGE_CSS }} />

      <div className="board-app sn-app">
        <ChalkFlowerCorner position="tl" />

        <div className="sn-body">
          <p className="sn-name">BENTO DIRECT</p>

          <h1 className="sn-when">
            <span className="d">{withWeekday(OPEN_DATE)}</span>
            から
            <br />
            予約できます
          </h1>

          <p className="sn-lead">
            <span className="nb">
              受け取りは <b>{withWeekday(FIRST_PICKUP_DATE)}</b> から
            </span>
            <br />
            いまはまだ準備中です。
            <br />
            もうしばらくお待ちください。
          </p>

          <div className="sn-div" aria-hidden="true" />

          <p className="sn-tip">
            いまのうちに<b>ホーム画面に追加</b>しておくと、
            <br />
            初日からアイコンですぐ開けます。
          </p>

          <Link className="board-cta sn-cta" href="/soon/add">
            ホーム画面への追加のしかた
          </Link>
        </div>
      </div>
    </div>
  );
}
