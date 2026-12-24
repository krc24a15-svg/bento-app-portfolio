'use client';

import { useEffect, useRef, useState } from 'react';
import type { Swiper as SwiperType } from 'swiper';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { generateUpcomingSchedules, isOrderable, Schedule } from '@/utils/schedule';
import { fetchMenuOverrides } from '@/app/_lib/menuOverrides';
import { fetchBentoGroups, Bento } from '@/app/menu/_lib/menu';
import { DbOrder } from '@/app/dashboard/_lib/types';
import { getClosedBuildings, isBuildingOpenOn } from '@/app/confirm/_lib/buildingRules';
import { CHANGED_FLASH_KEY } from '../_lib/constants';
import { useT } from '@/app/_lib/i18n/useT';
import { useIsClient, useStoredJson } from '@/app/_lib/browserStore';

/**
 * 予約の変更画面の状態とロジック。
 *
 *   loading  … 読み込み中
 *   ready    … 変更できる
 *   noPhone  … この端末に登録情報が無い（本人を確かめられない）
 *   notFound … 予約が見つからない（キャンセル済み・受取済み・別の人の予約など）
 *   closed   … 締切を過ぎた／その日は販売が無い
 */
export type ChangeStatus = 'loading' | 'ready' | 'noPhone' | 'notFound' | 'closed';

export function useChangeOrder(orderId: string) {
  const t = useT();

  const router = useRouter();

  // 本人確認に使う電話番号は、端末に保存した登録情報から取る。
  // サーバーで描くときはまだ分からないので「読み込み中」、ブラウザで保存が無ければ「未登録」。
  const savedUser = useStoredJson<{ phoneNumber?: string }>('local', 'bento_user_info');
  const isClient = useIsClient();
  const phone = savedUser?.phoneNumber ?? '';
  const [loadStatus, setLoadStatus] = useState<ChangeStatus>('loading');
  const status: ChangeStatus = isClient && !phone ? 'noPhone' : loadStatus;
  const [order, setOrder] = useState<DbOrder | null>(null);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [bentos, setBentos] = useState<Bento[]>([]);

  // 選んでいるお弁当（スライドの位置）と号館
  const [activeIndex, setActiveIndex] = useState(0);
  const [initialIndex, setInitialIndex] = useState(0);
  const [building, setBuilding] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const swiperRef = useRef<SwiperType | null>(null);

  useEffect(() => {
    if (!phone) return;
    const savedPhone = phone;
    // 読み込みの途中で画面を離れたら、結果を入れない
    let ignore = false;
    const setStatus = (next: ChangeStatus) => {
      if (!ignore) setLoadStatus(next);
    };

    const load = async () => {
      try {
        // 献立の指定は休業日とセットで渡す（片方だけだと違う献立が並ぶ）
        const [ordersRes, groups, closed, overrides] = await Promise.all([
          fetch(`/api/orders?phone=${encodeURIComponent(savedPhone)}`),
          fetchBentoGroups(),
          supabase.from('closed_dates').select('date'),
          fetchMenuOverrides(),
        ]);

        const json = await ordersRes.json().catch(() => ({}));
        if (ignore) return;
        const found = ((json.orders as DbOrder[] | undefined) ?? []).find(
          (o) => String(o.id) === orderId
        );

        if (!found || found.status === 'completed') {
          setStatus('notFound');
          return;
        }

        setOrder(found);

        if (!isOrderable(found.pickup_date)) {
          setStatus('closed');
          return;
        }

        const closedList =
          !closed.error && closed.data ? closed.data.map((row: { date: string }) => row.date) : [];

        // その日の献立は、お品書きと同じ関数で決める（ずれると違う弁当が並ぶ）
        const day =
          generateUpcomingSchedules(closedList, overrides).find(
            (s) => s.isoDate === found.pickup_date && s.isAvailable
          ) ?? null;

        if (!day) {
          setStatus('closed');
          return;
        }

        const list = groups[day.group] ?? [];
        // いま予約しているお弁当から始める。
        // 廃止などでその日の並びに無ければ先頭から。
        const current = list.findIndex((b) => b.id === found.bento_id);

        setSchedule(day);
        setBentos(list);
        // 金曜の5号館のように、その日に受け取りが無い号館で入っている予約
        // （決まりができる前の予約）は、未選択から選び直してもらう
        setBuilding(
          isBuildingOpenOn(found.pickup_location, found.pickup_date) ? found.pickup_location : ''
        );
        setInitialIndex(current >= 0 ? current : 0);
        setActiveIndex(current >= 0 ? current : 0);
        setStatus('ready');
      } catch (e) {
        console.error('予約の変更画面の読み込みエラー:', e);
        setStatus('notFound');
      }
    };

    load();
    return () => {
      ignore = true;
    };
  }, [orderId, phone]);

  const activeBento = bentos[activeIndex] ?? null;

  // その日に受け取りが無い号館（金曜の5号館）
  const closedBuildings = order ? getClosedBuildings([order.pickup_date]) : [];

  // 何か変えたか。どちらも元のままなら保存ボタンは押せない。
  // 号館が未選択（上の選び直し）のあいだも押せない
  const changed = Boolean(
    order &&
      activeBento &&
      building !== '' &&
      (activeBento.id !== order.bento_id || building !== order.pickup_location)
  );

  const onSwiper = (swiper: SwiperType) => {
    swiperRef.current = swiper;
    setActiveIndex(swiper.activeIndex);
  };

  const onSlideChange = (swiper: SwiperType) => setActiveIndex(swiper.activeIndex);

  const jumpToSlide = (index: number) => swiperRef.current?.slideTo(index);

  const save = async () => {
    if (!order || !activeBento || !changed || saving) return;

    setSaving(true);
    setError(null);

    try {
      const res = await fetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: order.id,
          phone,
          bentoId: activeBento.id,
          pickupLocation: building,
        }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || t('変更に失敗しました。'));
      }

      // ダッシュボードに戻ったら「変更しました」を出す
      try {
        sessionStorage.setItem(CHANGED_FLASH_KEY, '予約を変更しました。');
      } catch {
        // 保存できない環境でも、変更そのものは済んでいる
      }

      router.push('/dashboard');
    } catch (e) {
      // 失敗の理由（締切を過ぎた・選べない弁当など）はこの画面の中で伝える
      setError(t(e instanceof Error ? e.message : '変更に失敗しました。'));
      setSaving(false);
    }
  };

  return {
    status,
    order,
    schedule,
    bentos,
    currentBentoId: order?.bento_id ?? null,
    activeIndex,
    initialIndex,
    onSwiper,
    onSlideChange,
    jumpToSlide,
    building,
    setBuilding,
    closedBuildings,
    changed,
    saving,
    error,
    save,
  };
}

export type ChangeOrderState = ReturnType<typeof useChangeOrder>;
