import { useEffect } from 'react';
import { useOrder } from '@/context/OrderContext';

/**
 * 注文の流れから出たときの後片付け。
 *
 * ・選び途中の弁当（cartItems）
 *     /menu/[date] から /confirm へ渡すための一時的なもので、予約（DB）とは別物。
 *     確定せずに離脱すると残り続け、予約を消したあとも
 *     「◯月◯日で選んでいた内容」として顔を出して混乱のもとになる。
 * ・選び直しの予定（replacingOrderId）
 *     捨てないと、次に何か予約したときに関係のない古い予約を消してしまう。
 *     捨てれば元の予約が残るだけで済む（安全側に倒れる）。
 *
 * この画面に来た＝注文の流れから出た、とみなして両方捨てる。
 */
export function useResetOrderFlowOnEntry() {
  const { cartItems, clearCart, replacingOrderId, setReplacingOrderId } = useOrder();

  useEffect(() => {
    if (cartItems.length > 0) clearCart();
    if (replacingOrderId) setReplacingOrderId(null);
    // 入った時に1度だけ。以降の増減は注文の流れ側の責任。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
