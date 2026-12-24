'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Schedule } from '@/utils/schedule';

// カートに入れる弁当
export interface Bento {
  id: string;
  name: string;
  price: number;
  image: string;
}

export interface CartItem {
  id: string; // 識別用ID (日付 + 弁当ID)
  schedule: Schedule;
  bento: Bento;
  count: number;
}

export interface UserInfo {
  name: string;
  phoneNumber: string;
  department: string;
  grade: string;
  className: string;
}

// ★ 管理者画面で必要なユーザー情報・号館を含めた「確定注文データ」の型
export interface OrderHistoryItem extends CartItem {
  userInfo: UserInfo | null;
  building: string;
  orderedAt: string;
}

interface OrderContextType {
  cartItems: CartItem[];
  userInfo: UserInfo | null;
  building: string;
  orderHistory: OrderHistoryItem[]; // ★ 型を変更
  /**
   * 「メニューを選び直す」で置き換えようとしている予約のID。
   *
   * 以前は選び直しを始めた時点で元の予約を消していたため、
   * 途中でやめると予約が消えたままになっていた。
   * 消すのは新しい予約が確定してから（/confirm）にして、
   * その間はここに「あとで消す相手」を覚えておく。
   *
   * わざと端末に保存しない。再読み込みで消えれば、
   * 元の予約が残るだけで済む（安全側に倒れる）。
   */
  replacingOrderId: string | null;
  addToCart: (schedule: Schedule, bento: Bento, count: number) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  setUserInfo: (info: UserInfo) => void;
  setBuilding: (building: string) => void;
  setReplacingOrderId: (orderId: string | null) => void;
  clearOrder: () => void;
  cancelOrder: (id: string) => void;
}

const OrderContext = createContext<OrderContextType | undefined>(undefined);

export function OrderProvider({ children }: { children: React.ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [building, setBuilding] = useState<string>('');
  const [orderHistory, setOrderHistory] = useState<OrderHistoryItem[]>([]);
  const [replacingOrderId, setReplacingOrderId] = useState<string | null>(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('bento_user_info');
    if (savedUser) {
      try {
        setUserInfo(JSON.parse(savedUser));
      } catch (e) {
        console.error('Failed to parse user info', e);
      }
    }

    const savedHistory = localStorage.getItem('bento_order_history');
    if (savedHistory) {
      try {
        setOrderHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error('Failed to parse order history', e);
      }
    }
  }, []);

  const addToCart = (schedule: Schedule, bento: Bento, count: number) => {
    const itemId = `${schedule.date}-${bento.id}`;
    
    setCartItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.id === itemId);
      
      if (existingIndex > -1) {
        return prev.map((item, index) => {
          if (index === existingIndex) {
            return {
              ...item,
              count: item.count + count,
            };
          }
          return item;
        });
      }
      
      return [...prev, { id: itemId, schedule, bento, count }];
    });
  };

  const removeFromCart = (id: string) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  };

  // 予約リストを空にする（確定はしない）。
  // 1回の予約は1日分だけにしたので、別の受取日に切り替えるときに使う。
  const clearCart = () => {
    setCartItems([]);
  };

  // ★ 注文確定時に userInfo と building を埋め込んで保存する！
  const clearOrder = () => {
    setOrderHistory((prev) => {
      const newOrders: OrderHistoryItem[] = cartItems.map((item) => ({
        ...item,
        userInfo,
        building,
        orderedAt: new Date().toISOString(),
      }));

      const newHistory = [...prev, ...newOrders];
      localStorage.setItem('bento_order_history', JSON.stringify(newHistory));
      return newHistory;
    });
    setCartItems([]);
  };

  const cancelOrder = (id: string) => {
    setOrderHistory((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      localStorage.setItem('bento_order_history', JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <OrderContext.Provider
      value={{
        cartItems,
        userInfo,
        building,
        orderHistory,
        replacingOrderId,
        addToCart,
        removeFromCart,
        clearCart,
        setUserInfo,
        setBuilding,
        setReplacingOrderId,
        clearOrder,
        cancelOrder,
      }}
    >
      {children}
    </OrderContext.Provider>
  );
}

export function useOrder() {
  const context = useContext(OrderContext);
  if (!context) {
    throw new Error('useOrder must be used within an OrderProvider');
  }
  return context;
}