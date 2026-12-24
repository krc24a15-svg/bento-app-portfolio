'use client';

import { useParams, useRouter } from 'next/navigation';
import { RandomPicker } from '../_components/RandomPicker';
import { useDayMenu } from './_hooks/useDayMenu';
import { useMenuNotice } from './_hooks/useMenuNotice';
import { useMenuSlides } from './_hooks/useMenuSlides';
import { PageShell } from './_components/PageShell';
import { LoadingScreen } from './_components/LoadingScreen';
import { NoAvailabilityScreen } from './_components/NoAvailabilityScreen';
import { DayHeroNav } from './_components/DayHeroNav';
import { BentoSwiperSection } from './_components/BentoSwiperSection';
import { MenuNoticeModal } from './_components/MenuNoticeModal';
import { MenuCtaButton } from './_components/MenuCtaButton';
import { MenuHeading } from './_components/MenuHeading';
import { MenuBuildingPicker } from './_components/MenuBuildingPicker';
import { useMenuBuilding } from './_hooks/useMenuBuilding';
import { useT } from '@/app/_lib/i18n/useT';
import { LangToggle } from '@/app/_components/LangToggle';
import { ChalkBirdRow } from '@/app/_components/ChalkBirdRow';

import { useLang } from '@/app/_lib/i18n/LangContext';


// 1日分のお品書き（黒板）。

export default function MenuOfDayPage() {
  const t = useT();

  const lang = useLang();


  const router = useRouter();
  const params = useParams<{ date: string }>();
  const isoDate = params.date;

  const { loading, schedules, schedule, availableSchedules, prevSchedule, nextSchedule, bentos } =
    useDayMenu(isoDate);

  const { notices, dismissNotice, dismissAll } = useMenuNotice();

  const { building, setBuilding, closedBuildings, buildingChosen } = useMenuBuilding(isoDate);

  const {
    slides,
    activeIndex,
    initialSlide,
    onSwiper,
    onSlideChange,
    jumpToSlide,
    showRandom,
    setShowRandom,
    handleConfirm,
    handleCtaClick,
    ctaLabel,
  } = useMenuSlides(bentos, schedule, isoDate);

  // ロード中
  if (loading || schedules === null) {
    return (
      <PageShell>
        <LoadingScreen />
      </PageShell>
    );
  }

  // 予約可能日が1つも無い（探索範囲が休業日で埋まっている場合）
  if (availableSchedules.length === 0) {
    return (
      <PageShell>
        <NoAvailabilityScreen onGoHome={() => router.push('/dashboard')} />
      </PageShell>
    );
  }

  // スケジュール外の日付でリダイレクト待ち
  if (!schedule) {
    return null;
  }

  return (
    <PageShell
      overlay={
        <>
          <MenuNoticeModal notices={notices} onDismiss={dismissNotice} onDismissAll={dismissAll} />

          {showRandom && bentos.length > 0 && (
            <RandomPicker
              bentos={bentos}
              schedule={schedule}
              onDecide={(bento) => {
                setShowRandom(false);
                handleConfirm(bento);
              }}
              onClose={() => setShowRandom(false)}
            />
          )}

        </>
      }
    >
      <div className="board-head">
        <button className="board-back" onClick={() => router.push('/dashboard')}>
          <span className="ar" aria-hidden>
            ←
          </span>
          {t('予約一覧')}
        </button>


        <a
          className="board-help"
          href={lang === 'en' ? '/manual/student-en.html' : '/manual/student.html'}
          aria-label={t('使い方をみる')}
        >
          ?
        </a>

        <LangToggle />
      </div>

      <div className="md-sec">
        <DayHeroNav
          schedule={schedule}
          prevSchedule={prevSchedule}
          nextSchedule={nextSchedule}
          onNavigate={(target) => router.push(`/menu/${target}`)}
        />

        {/* md-headrow が日付との間隔を持つ。
            以前はここに区切りの線と小鳥・木の絵があり、その余白ぶんで離れていた。 */}
        <MenuHeading group={schedule.group} />

        <BentoSwiperSection
          schedule={schedule}
          hasBentos={bentos.length > 0}
          slides={slides}
          activeIndex={activeIndex}
          initialSlide={initialSlide}
          onSwiper={onSwiper}
          onSlideChange={onSlideChange}
          onThumbClick={jumpToSlide}
        />
      </div>

      <MenuBuildingPicker
        selectedBuilding={building}
        onSelect={setBuilding}
        closedBuildings={closedBuildings}
      />

      <ChalkBirdRow />

      <MenuCtaButton
        hasBentos={bentos.length > 0}
        buildingChosen={buildingChosen}
        ctaLabel={ctaLabel}
        onClick={handleCtaClick}
      />
    </PageShell>
  );
}
