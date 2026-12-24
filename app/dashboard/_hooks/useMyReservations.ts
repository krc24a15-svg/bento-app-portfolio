'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useOrder } from '@/context/OrderContext';
import { isOrderable } from '@/utils/schedule';
import { CanceledOrder, DbOrder } from '../_lib/types';
import { CHANGED_FLASH_KEY } from '@/app/change/[orderId]/_lib/constants';
import { useT } from '@/app/_lib/i18n/useT';

/**
 * 自分の予約一覧の照会・変更・キャンセル。
 *
 * 照会に使う電話番号は、端末に保存があればそれを使う。
 * 無ければ（別のブラウザ・アプリで開いた場合）入力してもらうまで待つ
 * （ここで入れた電話番号は端末には保存しない、その場かぎりの照会）。
 *
 * QRコードでの受け渡しは廃止した。受渡担当は一覧の名前検索・予約番号の
 * 手入力で照会するので、ここでは予約番号を確認用に小さく表示するのみ。
 */
export function useMyReservations() {
  const t = useT();

  const router = useRouter();
  const { userInfo } = useOrder();

  const [dbOrders, setDbOrders] = useState<DbOrder[]>([]);
  // キャンセルの控え（直近1日）。押し間違いにその場で気づけるよう、しばらく残す
  const [canceled, setCanceled] = useState<CanceledOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [manageOrder, setManageOrder] = useState<DbOrder | null>(null);

  // キャンセルの確認と結果。
  //
  // 以前は confirm() / alert() を使っていたが、スマホで「押しても何も
  // 起きない」ことがあった。ブラウザの標準ダイアログは、LINEなどの
  // アプリ内ブラウザや、一度「今後表示しない」を選ばれた環境では
  // 出ないまま false が返るため、押しても無反応にしか見えない。
  // 画面の中で確認を取れば、どの環境でも同じように動く。
  const [cancelStep, setCancelStep] = useState<'idle' | 'ask' | 'working'>('idle');
  const [flash, setFlash] = useState<string | null>(null);

  const [lookupPhone, setLookupPhone] = useState('');
  const [activePhone, setActivePhone] = useState<string | null>(null);

  useEffect(() => {
    if (userInfo?.phoneNumber) setActivePhone(userInfo.phoneNumber);
  }, [userInfo]);

  // 変更画面（/change）で保存して戻ってきたときの一言。読んだら消す
  useEffect(() => {
    try {
      const message = sessionStorage.getItem(CHANGED_FLASH_KEY);
      if (message) {
        setFlash(t(message));
        sessionStorage.removeItem(CHANGED_FLASH_KEY);
      }
    } catch {
      // 読めない環境では出さないだけ
    }
  }, []);

  // 予約の照会はサーバー側（/api/orders）経由。
  // ブラウザから直接DBを引くと、他人の予約まで取得できてしまうため。
  //
  // showLoading はtrueのときだけ「読み込んでいます」を出す。
  // 自動更新（下のpolling）のたびに出すと、受取口で見ている最中に
  // 画面がちらつくため、裏の再取得では出さない。
  const fetchOrders = useCallback(async (phone: string, showLoading = true) => {
    try {
      if (showLoading) setLoadingOrders(true);
      const res = await fetch(`/api/orders?phone=${encodeURIComponent(phone)}`);
      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || t('予約情報の取得に失敗しました。'));
      }

      setDbOrders((json.orders as DbOrder[]) || []);
      setCanceled((json.cancellations as CanceledOrder[]) || []);
    } catch (e) {
      console.error('注文履歴の取得エラー:', e);
    } finally {
      if (showLoading) setLoadingOrders(false);
    }
  }, []);

  const REFRESH_INTERVAL_MS = 10_000;

  useEffect(() => {
    if (activePhone) fetchOrders(activePhone);
  }, [activePhone, fetchOrders]);

  useEffect(() => {
    if (!activePhone) return;

    const interval = setInterval(() => fetchOrders(activePhone, false), REFRESH_INTERVAL_MS);

    const onVisible = () => {
      if (document.visibilityState === 'visible') fetchOrders(activePhone, false);
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [activePhone, fetchOrders]);

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const phone = lookupPhone.trim();
    if (!phone) return;
    setActivePhone(phone);
  };

  const retryWithDifferentPhone = () => {
    setActivePhone(null);
    setDbOrders([]);
  };

  const deleteOrder = async (orderId: string) => {
    const res = await fetch(
      `/api/orders?id=${encodeURIComponent(orderId)}&phone=${encodeURIComponent(
        activePhone || ''
      )}`,
      { method: 'DELETE' }
    );
    const json = await res.json().catch(() => ({}));

    if (!res.ok || !json.success) {
      throw new Error(json.error || t('キャンセルに失敗しました。'));
    }
  };

  const handleReselect = (order: DbOrder) => {
    if (!isOrderable(order.pickup_date)) {
      // 締切後は変更できない。
      // alert() は使わない。アプリ内ブラウザや「今後表示しない」を選ばれた環境では
      // 出ないまま進むので、押しても無反応にしか見えない（過去にキャンセルで起きた）。
      // 理由は画面の中（ポップアップ）で出す。
      setManageOrder(order);
      setCancelStep('idle');
      return;
    }
    setManageOrder(null);
    router.push(`/change/${encodeURIComponent(order.id)}`);
  };

  const handleCancel = async (orderId: string) => {
    setCancelStep('working');

    try {
      await deleteOrder(orderId);
      setManageOrder(null);
      setCancelStep('idle');
      setFlash(t('予約をキャンセルしました。'));
      if (activePhone) fetchOrders(activePhone);
    } catch (e) {
      console.error('キャンセル処理エラー:', e);
      setCancelStep('idle');
      setFlash(t(e instanceof Error ? e.message : 'キャンセルの処理に失敗しました。'));
    }
  };

  // 一覧の［キャンセル］から。確認のポップアップを直接開く。
  const askCancel = (order: DbOrder) => {
    setManageOrder(order);
    setCancelStep('ask');
  };

  // ポップアップを閉じるときは確認の途中状態も戻す。
  // 残しておくと、次に開いたときいきなり確認画面が出てしまう。
  const closeManage = () => {
    setManageOrder(null);
    setCancelStep('idle');
  };

  return {
    dbOrders,
    canceled,
    loadingOrders,
    hasReservation: dbOrders.length > 0,
    activePhone,
    isOwnPhoneKnown: Boolean(userInfo?.phoneNumber),
    lookupPhone,
    setLookupPhone,
    handleLookupSubmit,
    retryWithDifferentPhone,
    manageOrder,
    setManageOrder,
    cancelStep,
    setCancelStep,
    handleReselect,
    askCancel,
    handleCancel,
    closeManage,
    flash,
    setFlash,
  };
}

export type MyReservationsState = ReturnType<typeof useMyReservations>;
