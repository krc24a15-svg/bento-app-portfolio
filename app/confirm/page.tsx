'use client';

import { useRouter } from 'next/navigation';
import { BOARD_CSS } from '@/app/_lib/board';
import {
  CHALK_FLOWER_CSS,
  ChalkFlowerCorner,
} from '@/app/_components/ChalkFlowerCorner';
import { ChalkBirdCorner } from '@/app/_components/ChalkBirdCorner';
import { caveat, yomogi, zenKaku } from '@/app/fonts';
import { PAGE_CSS } from './_lib/pageCss';
import { useConfirmOrder } from './_hooks/useConfirmOrder';
import { CompletionSplash } from './_components/CompletionSplash';
import { CustomerBlock } from './_components/CustomerBlock';
import { OrderSummaryBlock } from './_components/OrderSummaryBlock';
import { useT } from '@/app/_lib/i18n/useT';
import { LangToggle } from '@/app/_components/LangToggle';

// 注文内容の確認（黒板）。
//
// 見た目は bento-design/template/p1.html に合わせている。
//   ・注文者と受取号館の確認
//   ・受取日を見出しにした明細
//   ・確定は /api/orders 経由（金額はサーバーでDBから引き直す）
//
// 確定に成功したら、独立した完了ページ（/thanks）は挟まない。
// 代わりにこの画面の上に2.5秒だけスプラッシュを重ねてから /dashboard へ移す。

export default function ConfirmPage() {
  const t = useT();

  const router = useRouter();
  const {
    userInfo,
    replacingOrderId,
    selectedBuilding,
    itemsByDate,
    backToMenuHref,
    isSubmitting,
    canSubmit,
    handleCompleteOrder,
    justOrdered,
    leavingSplash,
  } = useConfirmOrder();

  return (
    <div className={`board ${caveat.variable} ${yomogi.variable} ${zenKaku.variable}`}>
      <style dangerouslySetInnerHTML={{ __html: BOARD_CSS + PAGE_CSS + CHALK_FLOWER_CSS }} />

      <CompletionSplash visible={justOrdered} leaving={leavingSplash} />

      <div className="board-app">
        <div className="board-head">
          {/* 履歴に頼らず、必ずお品書きへ戻す。
              router.back() だと直前の画面へ戻るので、
              「変更」から /register を通ってきた場合に登録画面へ戻ってしまう。 */}
          <button className="board-back" onClick={() => router.push(backToMenuHref)}>
            <span className="ar" aria-hidden>
              ←
            </span>
            {t('お品書きへ')}
          </button>

          <LangToggle />
        </div>

        <div className="cf-sec">
          <div className="board-sech">
            <h2>Check</h2>
            <span>{t('さいしゅうかくにん')}</span>
          </div>
          <p className="cf-lead">{t('この内容で予約します。よければ下のボタンを押してください。')}</p>

          <div className="board-divwrap">
            <ChalkFlowerCorner position="dl" />
            <ChalkBirdCorner position="dr" />
            <svg className="board-div" preserveAspectRatio="none" viewBox="0 0 300 10">
              <path d="M2,6 Q80,1 150,6 T298,4" />
            </svg>
          </div>

          {/* 前の予約が消えるのは確定したとき。押す前に知らせておく。 */}
          {replacingOrderId && (
            <div className="cf-replacing">
              {t('これは')}<b>{t('予約の変更')}</b>{t('です。下のボタンを押すと、前の予約は取り消されます。')}
              <br />
              {t('やめる場合は、そのまま予約の確認画面に戻れば前の予約が残ります。')}
            </div>
          )}

          <OrderSummaryBlock itemsByDate={itemsByDate} building={selectedBuilding} />
          <CustomerBlock userInfo={userInfo} />

          <div className="cf-foot" />
        </div>

        <div className="board-ctawrap">
          <button
            className={`board-cta${canSubmit ? '' : ' is-off'}`}
            onClick={handleCompleteOrder}
            aria-disabled={!canSubmit}
          >
            <svg className="box" preserveAspectRatio="none" viewBox="0 0 300 62">
              <rect x="2" y="2" width="296" height="58" />
            </svg>
            {isSubmitting ? (
              t('ただいま処理中...')
            ) : itemsByDate.length === 0 ? (
              t('お弁当をえらんでください')
            ) : !selectedBuilding ? (
              t('号館をえらんでください')
            ) : (
              // 受取号館はボタンではなく明細の中に出す。
              // ボタンは押した結果だけを言い切る。
              t('この内容で予約する')
            )}
          </button>
        </div>
      </div>

    </div>
  );
}
