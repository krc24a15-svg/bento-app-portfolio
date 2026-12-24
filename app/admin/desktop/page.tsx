'use client';

import { useState } from 'react';
import { BentoMaster } from '../_components/BentoMaster';
import { NATURAL_CSS } from '@/app/_lib/natural';
import { cormorant, zenKaku } from '@/app/fonts';
import { PAGE_CSS } from './_lib/pageCss';
import { getTodayJST } from './_lib/dateHelpers';
import { Tab, OrderPage } from './_lib/types';
import { useAdminOrders } from './_hooks/useAdminOrders';
import { useSalesCalendar } from './_hooks/useSalesCalendar';
import { useSelectedPickupDate } from './_hooks/useSelectedPickupDate';
import { useAnnouncement } from './_hooks/useAnnouncement';
import { PickupDatePicker } from './_components/PickupDatePicker';
import { AdminTabNav } from './_components/AdminTabNav';
import { OrderPageNav } from './_components/OrderPageNav';
import { OrderSummaryTab } from './_components/OrderSummaryTab';
import { OrderFaxTab } from './_components/OrderFaxTab';
import { StudentsTab } from './_components/StudentsTab';
import { AnnouncementTab } from './_components/AnnouncementTab';
import { SalesCalendarTab } from './_components/SalesCalendarTab';
import { ADMIN_THEME_CSS } from './_lib/adminTheme';
import { SurveyTab } from './_components/SurveyTab';

export default function AdminDesktopPage() {
  const calendarState = useSalesCalendar();
  const { selectedDate, setSelectedDate, availableDates } =
    useSelectedPickupDate(calendarState.closedDates);
  const ordersState = useAdminOrders(selectedDate);
  const announcement = useAnnouncement();

  const [activeTab, setActiveTab] = useState<Tab>('students');
  const [orderPage, setOrderPage] = useState<OrderPage>('total');

  const todayStr = getTodayJST();

  const datePicker = (
    <div className="no-print">
      <PickupDatePicker
        loading={ordersState.loading}
        orders={ordersState.orders}
        availableDates={availableDates}
        selectedDate={selectedDate}
        onSelect={setSelectedDate}
      />
    </div>
  );

  return (
    <div className={`nt ${cormorant.variable} ${zenKaku.variable}`}>
      <style dangerouslySetInnerHTML={{ __html: NATURAL_CSS + PAGE_CSS + ADMIN_THEME_CSS }} />

      <div className="ad-layout">
        <AdminTabNav
          activeTab={activeTab}
          onChange={setActiveTab}
          unsaved={calendarState.hasPending ? ['calendar'] : []}
        />

        <main className="ad-wrap">
          {/* 受取日は「予約者一覧」と「注文管理」の中だけに出す。
              以前は全部のタブの上に出ていて、お知らせや販売カレンダーにも
              受取日が関係あるように見えていた。
              予約者一覧では見出しの下に置く（StudentsTab に渡す）。 */}
          {/* 注文管理：見出し → 受取日 → 発注集計／FAX送信票の切り替え → 中身。
              画面の名前を一番上に置く */}
          {activeTab === 'orders' && (
            <div className="nt-h no-print">
              <h2>注文管理</h2>
            </div>
          )}
          {activeTab === 'orders' && datePicker}

          {/* 受け取れる日が無いときは、理由（datePicker の中）だけを出す */}
          {activeTab === 'orders' && selectedDate && (
            <OrderPageNav orderPage={orderPage} onChange={setOrderPage} />
          )}

          {activeTab === 'orders' && selectedDate && orderPage === 'total' && (
            <OrderSummaryTab
              selectedDate={selectedDate}
              bentoSummary={ordersState.bentoSummary}
            />
          )}

          {activeTab === 'orders' && selectedDate && orderPage === 'fax' && (
            <OrderFaxTab
              selectedDate={selectedDate}
              bentoSummary={ordersState.bentoSummary}
              totalCount={ordersState.totalCount}
            />
          )}

          {activeTab === 'students' && (
            <StudentsTab
              selectedDate={selectedDate}
              datePicker={datePicker}
              filteredHistory={ordersState.filteredHistory}
              bentoSummary={ordersState.bentoSummary}
              onOrderCanceled={ordersState.refetch}
            />
          )}

          {activeTab === 'notice' && <AnnouncementTab announcement={announcement} />}

          {activeTab === 'calendar' && (
            <SalesCalendarTab state={calendarState} todayStr={todayStr} />
          )}

          {activeTab === 'slots' && <BentoMaster page="slots" />}
          {activeTab === 'bentos' && <BentoMaster page="bentos" />}

          {activeTab === 'survey' && <SurveyTab />}
        </main>
      </div>
    </div>
  );
}
