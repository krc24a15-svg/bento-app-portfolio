'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useOrder, CartItem } from '@/context/OrderContext';
import { markJustOrdered } from '@/app/_lib/surveyFlag';
import { SPLASH_MS, FADE_MS } from '../_lib/constants';
import { getClosedBuildings } from '../_lib/buildingRules';
import { useT } from '@/app/_lib/i18n/useT';

export type DateGroup = { isoDate: string; label: string; items: CartItem[] };

/**
 * 一意なキーを作る。
 *
 * crypto.randomUUID() は安全なコンテキスト（HTTPS）でないと使えない。
 * 本番はHTTPSだが、ローカルの `npm run dev`（HTTP）では無いため、
 * 無い場合は getRandomValues で代わりに作る。
 */
function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * 注文確認〜確定の状態とロジック。
 *
 * 確定は /api/orders 経由（金額はサーバーでDBから引き直す）。
 * 成功したら独立した完了ページ（/thanks）は挟まず、この画面の上に
 * スプラッシュを重ねてから /dashboard へ移す。
 */
export function useConfirmOrder() {
  const t = useT();

  const router = useRouter();
  const {
    cartItems,
    userInfo,
    building,
    setBuilding,
    clearOrder,
    replacingOrderId,
    setReplacingOrderId,
  } = useOrder();

  // この確認画面を開いている間ずっと同じキー。
  // 送信が失敗して「もう一度」押した場合も再利用することで、
  // 電波障害などで前の送信がサーバーには実は届いていた場合に、
  // 同じ注文が2件できるのを防ぐ（sql/27_order_idempotency_key.sql参照）。
  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedBuilding, setSelectedBuilding] = useState<string>(building);
  const [justOrdered, setJustOrdered] = useState(false);
  const [leavingSplash, setLeavingSplash] = useState(false);

  // お品書きで選んだ号館が変わったら、こちらの選択も合わせる。
  // 描画の途中で前回と比べて直す（effect で setState すると、描画がもう1回余分に走る）
  const [prevBuilding, setPrevBuilding] = useState(building);
  if (building !== prevBuilding) {
    setPrevBuilding(building);
    if (building) setSelectedBuilding(building);
  }

  // スプラッシュを見せたあとダッシュボードへ移す。
  // 先にフェードを始めてから移動する。いきなり push すると
  // 画面がぷつっと切り替わって見える。
  useEffect(() => {
    if (!justOrdered) return;

    const fadeTimer = window.setTimeout(() => setLeavingSplash(true), SPLASH_MS - FADE_MS);
    const goTimer = window.setTimeout(() => router.push('/dashboard'), SPLASH_MS);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(goTimer);
    };
  }, [justOrdered, router]);

  const handleSelectBuilding = (b: string) => {
    if (closedBuildings.includes(b)) return;
    setSelectedBuilding(b);
    setBuilding(b);
  };

  const backToMenuHref = cartItems[0]
    ? `/menu/${cartItems[0].schedule.isoDate}`
    : '/dashboard';

  // 明細は受取日ごとにまとめる。
  // 予約は1日分ずつ確定するので通常は1グループだが、
  // 日付を見出しに出すことで「いつの分を確定しようとしているか」が必ず分かる。
  const itemsByDate = useMemo(
    () =>
      cartItems
        .reduce<DateGroup[]>((groups, item) => {
          const found = groups.find((g) => g.isoDate === item.schedule.isoDate);
          if (found) {
            found.items.push(item);
          } else {
            groups.push({
              isoDate: item.schedule.isoDate,
              label: item.schedule.date,
              items: [item],
            });
          }
          return groups;
        }, [])
        .sort((a, b) => a.isoDate.localeCompare(b.isoDate)),
    [cartItems]
  );

  // 受取日に受け取りが無い号館（金曜の5号館）。
  // 前回の号館を覚えているので、いつも5号館の人が金曜に来ると
  // 5号館が選ばれたまま始まってしまう。その場合は未選択に戻して選び直してもらう。
  const closedBuildings = getClosedBuildings(itemsByDate.map((g) => g.isoDate));
  const pickedBuilding = closedBuildings.includes(selectedBuilding) ? '' : selectedBuilding;

  const handleCompleteOrder = async () => {
    if (!userInfo) {
      alert(t('注文者情報が見つかりません。登録画面に戻って入力してください。'));
      router.push('/register');
      return;
    }

    setIsSubmitting(true);

    try {
      setBuilding(pickedBuilding);

      // DBへの書き込みはサーバー側（/api/orders）に集約している。
      // ブラウザから直接Supabaseを叩くと、金額の改ざんや
      // 他人のデータへのアクセスを防げないため。
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user: {
            name: userInfo.name,
            phoneNumber: userInfo.phoneNumber,
            department: userInfo.department,
            grade: userInfo.grade,
            className: userInfo.className,
          },
          items: cartItems.map((item) => ({
            bentoId: item.bento.id,
            quantity: item.count,
            pickupDate: item.schedule.isoDate,
          })),
          pickupLocation: pickedBuilding,
          idempotencyKey: idempotencyKeyRef.current,
        }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || t('注文処理に失敗しました。'));
      }

      // 「メニューを選び直す」で来た場合は、ここで初めて元の予約を消す。
      // 先に消してしまうと、途中でやめたときに予約が消えたままになる。
      //
      // 新しい予約はもう作れているので、ここで失敗しても
      // 「予約が2件ある」で済む。0件になるより明らかにましなので、
      // 処理は止めずに知らせるだけにする。
      if (replacingOrderId) {
        try {
          const delRes = await fetch(
            `/api/orders?id=${encodeURIComponent(replacingOrderId)}` +
              `&phone=${encodeURIComponent(userInfo.phoneNumber || '')}`,
            { method: 'DELETE' }
          );
          const delJson = await delRes.json().catch(() => ({}));

          if (!delRes.ok || !delJson.success) {
            throw new Error(delJson.error || t('前の予約の取り消しに失敗しました。'));
          }
        } catch (e) {
          console.error('前の予約の取り消しに失敗:', e);
          alert(
            t('新しい予約は完了しましたが、前の予約を取り消せませんでした。') +
              '\n' +
              t('予約の確認画面から、いらないほうをキャンセルしてください。')
          );
        } finally {
          setReplacingOrderId(null);
        }
      }

      clearOrder();

      // ダッシュボードへ戻ったときに改善アンケートを出すための合図。
      // 予約の確認をしに来ただけの人には出さない。
      markJustOrdered();

      // 独立した完了ページは挟まない。この場でスプラッシュを見せてから
      // ダッシュボードへ移す（上のuseEffectが2.5秒後に遷移させる）。
      setJustOrdered(true);
    } catch (error) {
      console.error('注文処理に失敗しました', error);
      // 締切超過や提供停止など、理由がある失敗はそのまま伝える
      alert(t(error instanceof Error ? error.message : '注文処理に失敗しました。'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // 号館が選ばれていないと確定できない。
  // 受取口で「どこで受け取るか分からない予約」が出るのを防ぐため。
  const canSubmit = cartItems.length > 0 && pickedBuilding !== '' && !isSubmitting;

  return {
    userInfo,
    replacingOrderId,
    selectedBuilding: pickedBuilding,
    closedBuildings,
    handleSelectBuilding,
    itemsByDate,
    backToMenuHref,
    isSubmitting,
    canSubmit,
    handleCompleteOrder,
    justOrdered,
    leavingSplash,
  };
}

export type ConfirmOrderState = ReturnType<typeof useConfirmOrder>;
