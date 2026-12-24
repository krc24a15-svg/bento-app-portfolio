'use client';

import { CSS } from './_lib/pageCss';
import { Page } from './_lib/types';
import { useBentoMaster } from './_hooks/useBentoMaster';
import { SlotsPage } from './_components/SlotsPage';
import { BentoCatalogPage } from './_components/BentoCatalogPage';

type Props = {
  page: Page;
};

export function BentoMaster({ page }: Props) {
  const state = useBentoMaster();
  const { slots, bentos, loading, message, handleBentoChange, handleSave } = state;

  if (loading && slots.length === 0 && bentos.length === 0) {
    return (
      <>
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
        弁当の情報を読み込んでいます...
      </>
    );
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      {/* 保存や写真登録の結果。どのページでも同じ場所に出す */}
      {message && <div className="bm-msg">{message}</div>}


      {page === 'slots' && (
        <SlotsPage
          slots={slots}
          bentos={bentos}
          busyKey={state.busyKey}
          onBentoChange={handleBentoChange}
          onSave={handleSave}
          slotsPerGroup={state.slotsPerGroup}
          minSlots={state.minSlots}
          maxSlots={state.maxSlots}
          countDraft={state.countDraft}
          onChangeCountDraft={state.setCountDraft}
          losingSlots={state.losingSlots}
          onApplyCount={state.handleSlotCount}
        />
      )}

      {page === 'bentos' && <BentoCatalogPage state={state} />}
    </>
  );
}
