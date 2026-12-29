'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useOrder } from '@/context/OrderContext';
import { isOrderable } from '@/utils/schedule';
import { CanceledOrder, DbOrder } from '../_lib/types';
import { CHANGED_FLASH_KEY } from '@/app/change/[orderId]/_lib/constants';
import { useT } from '@/app/_lib/i18n/useT';
import { useStoredString, writeStored } from '@/app/_lib/browserStore';

/** 読み込めなかった理由。blocked は電話番号の総当たり対策で止められているとき（429） */
export type OrdersLoadError = 'failed' | 'blocked';

class RequestOrdersError extends Error {
  constructor(message: string, readonly reason: OrdersLoadError) {
    super(message);
  }
}

/**
 * 自分の予約を取ってくるだけ。画面の状態には触らない（失敗したら例外を投げる）。
 * 予約の照会はサーバー側（/api/orders）経由。
 * ブラウザから直接DBを引くと、他人の予約まで取得できてしまうため。
 */
async function requestMyOrders(
  phone: string
): Promise<{ orders: DbOrder[]; cancellations: CanceledOrder[] }> {
  const res = await fetch(`/api/orders?phone=${encodeURIComponent(phone)}`);
  const json = await res.json().catch(() => ({}));

  if (!res.ok || !json.success) {
    throw new RequestOrdersError(
      json.error || '予約情報の取得に失敗しました。',
      res.status === 429 ? 'blocked' : 'failed'
    );
  }
  return {
    orders: (json.orders as DbOrder[]) || [],
    cancellations: (json.cancellations as CanceledOrder[]) || [],
  };
}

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
  // 最初から電話番号が分かっているときは、最初から「読み込んでいます」
  const [loadingOrders, setLoadingOrders] = useState(Boolean(userInfo?.phoneNumber));
  // 読み込めなかったとき。黙っていると、空の一覧が「まだ予約がありません」に見えて
  // 二重に注文されるおそれがあるので、画面に出す（次に読み込めたら消える）
  const [loadError, setLoadError] = useState<OrdersLoadError | null>(null);

  const [manageOrder, setManageOrder] = useState<DbOrder | null>(null);

  // キャンセルの確認と結果。
  //
  // 以前は confirm() / alert() を使っていたが、スマホで「押しても何も
  // 起きない」ことがあった。ブラウザの標準ダイアログは、LINEなどの
  // アプリ内ブラウザや、一度「今後表示しない」を選ばれた環境では
  // 出ないまま false が返るため、押しても無反応にしか見えない。
  // 画面の中で確認を取れば、どの環境でも同じように動く。
  const [cancelStep, setCancelStep] = useState<'idle' | 'ask' | 'working'>('idle');
  const [flashState, setFlashState] = useState<string | null>(null);

  // 変更画面（/change）で保存して戻ってきたときの一言。
  // 一時保存（sessionStorage）から読み、×で閉じたときに消す。
  const changedMessage = useStoredString('session', CHANGED_FLASH_KEY);
  const flash = flashState ?? (changedMessage ? t(changedMessage) : null);
  const setFlash = useCallback((message: string | null) => {
    setFlashState(message);
    writeStored('session', CHANGED_FLASH_KEY, null);
  }, []);

  const [lookupPhone, setLookupPhone] = useState('');
  // 画面を読み込み直さずに来たとき（予約の確定のあとなど）は、最初からユーザー情報が読めている。
  // そのときは最初からその電話番号で始める（下の「前回と比べる」は、変わったときにしか働かないため）
  const [activePhone, setActivePhone] = useState<string | null>(userInfo?.phoneNumber ?? null);

  // 保存してあるユーザー情報が読めたら、その電話番号で照会する。
  // 電話番号が変わったら「読み込んでいます」を出す。
  // どちらも描画の途中で前回と比べて直す（effect で setState すると、描画がもう1回余分に走る）
  const [prevUserInfo, setPrevUserInfo] = useState(userInfo);
  if (userInfo !== prevUserInfo) {
    setPrevUserInfo(userInfo);
    if (userInfo?.phoneNumber) setActivePhone(userInfo.phoneNumber);
  }
  const [prevActivePhone, setPrevActivePhone] = useState(activePhone);
  if (activePhone !== prevActivePhone) {
    setPrevActivePhone(activePhone);
    if (activePhone) setLoadingOrders(true);
    setLoadError(null);
  }

  const REFRESH_INTERVAL_MS = 10_000;

  // 電話番号が決まったら読み込み、そのあとは10秒ごとと、アプリに戻ってきたときに読み込み直す。
  // 自動の読み込み直しでは「読み込んでいます」を出さない（見ている最中に画面がちらつくため）。
  // 電話番号が変わった・画面を離れたあとに届いた古い結果は入れない。
  useEffect(() => {
    if (!activePhone) return;
    let ignore = false;

    const load = (first: boolean) => {
      requestMyOrders(activePhone)
        .then((result) => {
          if (ignore) return;
          setDbOrders(result.orders);
          setCanceled(result.cancellations);
          setLoadError(null);
        })
        .catch((e) => {
          console.error('注文履歴の取得エラー:', e);
          if (!ignore) setLoadError(e instanceof RequestOrdersError ? e.reason : 'failed');
        })
        .finally(() => {
          if (!ignore && first) setLoadingOrders(false);
        });
    };

    load(true);
    const interval = setInterval(() => load(false), REFRESH_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') load(false);
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      ignore = true;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [activePhone]);

  // キャンセルのあとなどに読み込み直す
  const fetchOrders = useCallback(async (phone: string) => {
    try {
      const result = await requestMyOrders(phone);
      setDbOrders(result.orders);
      setCanceled(result.cancellations);
      setLoadError(null);
    } catch (e) {
      console.error('注文履歴の取得エラー:', e);
      setLoadError(e instanceof RequestOrdersError ? e.reason : 'failed');
    }
  }, []);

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
    loadError,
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
