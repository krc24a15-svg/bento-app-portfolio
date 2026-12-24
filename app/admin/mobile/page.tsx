'use client';

import { NATURAL_CSS } from '@/app/_lib/natural';
import { cormorant, zenKaku } from '@/app/fonts';
import { PAGE_CSS } from './_lib/pageCss';
import { useBuildingOrders } from './_hooks/useBuildingOrders';
import { useSortSheet } from './_hooks/useSortSheet';
import { useMobileMode } from './_hooks/useMobileMode';
import { useOrderScanner } from './_hooks/useOrderScanner';
import { useOrderFilter } from './_hooks/useOrderFilter';
import { useRemindStudents } from './_hooks/useRemindStudents';
import { useKeepAwake } from './_hooks/useKeepAwake';
import { BuildingPickerScreen } from './_components/BuildingPickerScreen';
import { SortSheetScreen } from './_components/SortSheetScreen';
import { ModePickerScreen } from './_components/ModePickerScreen';
import { MobileHeader } from './_components/MobileHeader';
import { ReceiveActions } from './_components/ReceiveActions';
import { ManualCodeLookup } from './_components/ManualCodeLookup';
import { BentoFilterChips } from './_components/BentoFilterChips';
import { OrderCardList } from './_components/OrderCardList';
import { CallListModal } from './_components/CallListModal';
import { ScannedOrderModal } from './_components/ScannedOrderModal';

// 受取口の現場管理（ナチュラル）。
//
// 見た目は bento-design/template/p4.html に合わせている。
// 昼休みに片手で使う画面なので、押す場所を大きく、状態の色を強くしている。

export default function AdminMobilePage() {
  const { mode, setMode } = useMobileMode();
  const buildingOrders = useBuildingOrders();
  const sortSheet = useSortSheet(mode === 'sort');
  const {
    selectedBuilding,
    setSelectedBuilding,
    orders,
    loading,
    todayIso,
    todayLabel,
    handleToggleComplete,
    visibleOrders,
    totalCount,
    completedCount,
    pendingCount,
    scannedOrder,
    setScannedOrder,
  } = buildingOrders;

  const { scannerError, manualId, setManualId, submitManualCode } = useOrderScanner(
    orders,
    selectedBuilding,
    setScannedOrder
  );

  const { bentoFilter, setBentoFilter, bentoCounts, filteredOrders } = useOrderFilter(visibleOrders);

  const { pendingStudents, showCallList, setShowCallList, sendingPush, handleSendPush } =
    useRemindStudents(visibleOrders, selectedBuilding, todayIso);

  // 受け渡しのあいだ画面を消さない。使えない端末・HTTPSでないときは false
  const awake = useKeepAwake(mode === 'receive' && !!selectedBuilding);

  // 入口 → 作業をえらぶ → （受取作業なら）号館をえらぶ → 受渡の画面。
  // 仕分けは号館を選ばない。全号館ぶんをまとめて見る作業なので。
  if (mode !== 'receive' || !selectedBuilding) {
    return (
      <div className={`nt ${cormorant.variable} ${zenKaku.variable}`}>
        <style dangerouslySetInnerHTML={{ __html: NATURAL_CSS + PAGE_CSS }} />
        <div className="mb">
          {mode === null && <ModePickerScreen onSelect={setMode} />}

          {mode === 'sort' && (
            <SortSheetScreen sortSheet={sortSheet} onBack={() => setMode(null)} />
          )}

          {mode === 'receive' && (
            <BuildingPickerScreen
              heading="担当の号館は？"
              lead="受け渡しを担当する号館をえらんでください。"
              goLabel="受渡をはじめる ›"
              onSelect={setSelectedBuilding}
              onBack={() => setMode(null)}
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`nt ${cormorant.variable} ${zenKaku.variable}`}>
      <style dangerouslySetInnerHTML={{ __html: NATURAL_CSS + PAGE_CSS }} />

      <div className="mb">
        <MobileHeader
          selectedBuilding={selectedBuilding}
          onChangeBuilding={() => setSelectedBuilding(null)}
        />

        <ReceiveActions
          todayLabel={todayLabel}
          awake={awake}
          pendingCount={pendingCount}
          completedCount={completedCount}
          totalCount={totalCount}
          pendingStudentCount={pendingStudents.length}
          sendingPush={sendingPush}
          onSendPush={handleSendPush}
          onShowCallList={() => setShowCallList(true)}
        />

        <div className="mb-body">
          <ManualCodeLookup
            manualId={manualId}
            onChangeManualId={setManualId}
            onSubmit={submitManualCode}
            scannerError={scannerError}
          />

          <BentoFilterChips
            bentoFilter={bentoFilter}
            onChange={setBentoFilter}
            bentoCounts={bentoCounts}
            totalCount={totalCount}
          />

          <OrderCardList
            loading={loading}
            orders={filteredOrders}
            todayIso={todayIso}
            onToggleComplete={handleToggleComplete}
          />
        </div>
      </div>

      {showCallList && (
        <CallListModal
          selectedBuilding={selectedBuilding}
          students={pendingStudents}
          onClose={() => setShowCallList(false)}
        />
      )}

      {scannedOrder && (
        <ScannedOrderModal
          order={scannedOrder}
          todayIso={todayIso}
          todayLabel={todayLabel}
          onClose={() => setScannedOrder(null)}
          onToggleComplete={handleToggleComplete}
        />
      )}
    </div>
  );
}
