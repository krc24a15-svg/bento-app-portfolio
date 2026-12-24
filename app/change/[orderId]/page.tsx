'use client';

import { useParams, useRouter } from 'next/navigation';
import { DayHeroNav } from '@/app/menu/[date]/_components/DayHeroNav';
import { MenuHeading } from '@/app/menu/[date]/_components/MenuHeading';
import { useChangeOrder } from './_hooks/useChangeOrder';
import { ChangePageShell } from './_components/ChangePageShell';
import { ChangeBentoSwiper } from './_components/ChangeBentoSwiper';
import { ChangeBuildingPicker } from './_components/ChangeBuildingPicker';
import { ChangeSaveButton } from './_components/ChangeSaveButton';
import { ChangeStatusScreen } from './_components/ChangeStatusScreen';
import { useT } from '@/app/_lib/i18n/useT';
import { LangToggle } from '@/app/_components/LangToggle';
import { ChalkBirdRow } from '@/app/_components/ChalkBirdRow';


export default function ChangeOrderPage() {
  const t = useT();

  const router = useRouter();
  const params = useParams<{ orderId: string }>();
  const change = useChangeOrder(params.orderId);

  const backButton = (
    <div className="board-head">
      <button className="board-back" onClick={() => router.push('/dashboard')}>
        <span className="ar" aria-hidden>
          ←
        </span>
        {t('もどる')}
      </button>

      <LangToggle />
    </div>
  );

  if (change.status !== 'ready' || !change.schedule) {
    return (
      <ChangePageShell>
        {backButton}
        <ChangeStatusScreen
          status={change.status === 'ready' ? 'loading' : change.status}
          pickupDate={change.order?.pickup_date ?? null}
        />
      </ChangePageShell>
    );
  }

  return (
    <ChangePageShell>
      {backButton}

      <div className="md-sec">
        <p className="ch-mode">{t('予約の変更')}</p>

        {/* 予約している日だけを出す。前後の日のボタンは出さない（見えない形で場所だけ残る） */}
        <DayHeroNav
          schedule={change.schedule}
          prevSchedule={null}
          nextSchedule={null}
          onNavigate={() => {}}
        />

        <MenuHeading group={change.schedule.group} />

        <ChangeBentoSwiper
          bentos={change.bentos}
          currentBentoId={change.currentBentoId}
          activeIndex={change.activeIndex}
          initialIndex={change.initialIndex}
          onSwiper={change.onSwiper}
          onSlideChange={change.onSlideChange}
          onThumbClick={change.jumpToSlide}
        />

        <ChangeBuildingPicker
          selectedBuilding={change.building}
          onSelect={change.setBuilding}
          closedBuildings={change.closedBuildings}
        />

        {change.error && <p className="ch-err">{change.error}</p>}
      </div>

      <ChalkBirdRow />

      <ChangeSaveButton changed={change.changed} saving={change.saving} onSave={change.save} />

    </ChangePageShell>
  );
}
