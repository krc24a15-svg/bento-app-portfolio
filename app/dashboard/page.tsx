'use client';

import { useRouter } from 'next/navigation';
import { PushOptIn } from '@/app/_components/PushOptIn';
import { BOARD_CSS } from '@/app/_lib/board';
import { CHALK_FLOWER_CSS, ChalkFlowerCorner } from '@/app/_components/ChalkFlowerCorner';
import { caveat, yomogi, zenKaku } from '@/app/fonts';
import { PAGE_CSS } from './_lib/pageCss';
import { useResetOrderFlowOnEntry } from './_hooks/useResetOrderFlowOnEntry';
import { useNoticeBanner } from './_hooks/useNoticeBanner';
import { useNextPickupDay } from './_hooks/useNextPickupDay';
import { useMyReservations } from './_hooks/useMyReservations';
import { useSurveyPrompt } from './_hooks/useSurveyPrompt';
import { NoticeBanner } from './_components/NoticeBanner';
import { NoticeTicker } from './_components/NoticeTicker';
import { OrderLookupForm } from './_components/OrderLookupForm';
import { ReservationList } from './_components/ReservationList';
import { CanceledList } from './_components/CanceledList';
import { ManageOrderModal } from './_components/ManageOrderModal';
import { FlashMessage } from './_components/FlashMessage';
import { SurveyModal } from './_components/SurveyModal';
import { useT } from '@/app/_lib/i18n/useT';

// 予約の確認画面（黒板）。アプリの中で唯一「予約の状態」を見る場所。
//
//   ・自分の予約一覧（端末に保存された電話番号、または入力した電話番号で照会）
//   ・予約の変更・キャンセル（締切まで）
//   ・お知らせの表示
//   ・通知の許可
//   ・注文を始める（/menu/[直近の受取日] へ）
//
// QRコードでの受け渡しは廃止した。受渡担当は一覧の名前検索・予約番号の
// 手入力で照会するので、ここでは予約番号を確認用に小さく表示するのみ。
//
// 別のブラウザ・アプリ（LINE/Safari/PWAは保存領域が別々）で開いた場合、
// 端末に保存された電話番号が無いことがある。その場合は照会欄を出し、
// 入力された電話番号でその場だけ照会する（端末には保存しない）。

export default function HomePage() {
  const t = useT();

  const router = useRouter();

  useResetOrderFlowOnEntry();
  const { important, ticker, dismissNotice, dismissMany } = useNoticeBanner();
  const { nextDay } = useNextPickupDay();
  const reservations = useMyReservations();
  const survey = useSurveyPrompt(reservations.activePhone);

  return (
    <div className={`board ${caveat.variable} ${yomogi.variable} ${zenKaku.variable}`}>
      <style dangerouslySetInnerHTML={{ __html: BOARD_CSS + PAGE_CSS + CHALK_FLOWER_CSS }} />

      <div className="board-app db-app">
        <ChalkFlowerCorner position="tr" />
        <ChalkFlowerCorner position="bl" />

        <div className="db-sec">
          <div className="board-sech">
            <h2>My Order</h2>
            <span>{t('ごよやく')}</span>
          </div>

          <div className="board-divwrap">
            <svg className="board-div" preserveAspectRatio="none" viewBox="0 0 300 10">
              <path d="M2,6 Q80,1 150,6 T298,4" />
            </svg>
          </div>

          {/* 帯は縦に並べる。上から順に：
              　1. やってもらう作業（ホーム画面に追加／通知をオン）
              　2. 学校からのお知らせ
              1は済めば自動的に消えるので、最終的にはお知らせだけが残る。
              条件によって出る数が変わる（0〜2本）。 */}

          {/* 1. 通知の許可案内。
              許可済み・非対応なら何も出ない。
              端末の状態で内容が変わる（iPhoneでホーム画面未追加なら「追加して」、
              追加済みなら「通知をオン」）。同時に出るのは常に1つ。 */}
          <PushOptIn />

          {important.map((item, i) => (
            <NoticeBanner
              key={String(item.id ?? i)}
              notice={item}
              onDismiss={() => dismissNotice(item)}
            />
          ))}

          <NoticeTicker notices={ticker} onDismissAll={() => dismissMany(ticker)} />

          {!reservations.activePhone ? (
            <OrderLookupForm
              lookupPhone={reservations.lookupPhone}
              onChangePhone={reservations.setLookupPhone}
              onSubmit={reservations.handleLookupSubmit}
            />
          ) : reservations.loadingOrders ? (
            <p className="db-loading">{t('予約を読み込んでいます...')}</p>
          ) : (
            <>
              {reservations.loadError && (
                <div className="db-loaderr" role="alert">
                  <b>
                    {reservations.loadError === 'blocked'
                      ? t('いま予約を確認できません。10分ほどたってから開き直してください。')
                      : t('予約を読み込めませんでした。電波の良いところで、もう一度開いてください。')}
                  </b>
                  {reservations.dbOrders.length > 0 && (
                    <span>{t('下の表示は、前に読み込んだときのものです。')}</span>
                  )}
                </div>
              )}
              {/* 読み込めていないのに「まだ予約がありません」と出すと、二重に注文されかねない */}
              {!(reservations.loadError && reservations.dbOrders.length === 0) && (
                <ReservationList
                  orders={reservations.dbOrders}
                  onEdit={reservations.handleReselect}
                  onCancel={reservations.askCancel}
                />
              )}
            </>
          )}

          {/* 直近1日のキャンセル。押し間違いにその場で気づけるように残す */}
          <CanceledList canceled={reservations.canceled} />

          {/* 保存済みではなく、その場で照会した場合だけ出す逃げ道 */}
          {reservations.activePhone && !reservations.isOwnPhoneKnown && (
            <button
              type="button"
              className="db-retry"
              onClick={reservations.retryWithDifferentPhone}
            >
              {t('違う電話番号で調べ直す')}
            </button>
          )}

       </div>
      </div>

      <div className="board-ctawrap is-fixed">
        <button
          className={`board-cta${nextDay ? '' : ' is-off'}`}
          aria-disabled={!nextDay}
          onClick={nextDay ? () => router.push(`/menu/${nextDay.isoDate}`) : undefined}
        >
          <svg className="box" preserveAspectRatio="none" viewBox="0 0 300 62">
            <rect x="2" y="2" width="296" height="58" />
          </svg>
          {nextDay ? t('注文を始める') : t('いま予約できる日がありません')}
        </button>
      </div>

      {/* キャンセルの確認。
          「変更」は一覧のボタンから直接お品書きへ進むので、ここは通らない。
          締切後に「変更」を押したときだけ、理由を出すためにここが開く。 */}
      {reservations.manageOrder && (
        <ManageOrderModal
          order={reservations.manageOrder}
          cancelStep={reservations.cancelStep}
          onClose={reservations.closeManage}
          onConfirmCancel={reservations.handleCancel}
        />
      )}

      {/* 改善アンケート。予約を確定して戻ってきたときだけ出る。
          2回以上注文していて、まだ答えていない人に限る（/api/survey）。 */}
      {survey.open && <SurveyModal survey={survey} />}

      <FlashMessage message={reservations.flash} onDismiss={() => reservations.setFlash(null)} />
    </div>
  );
}
