'use client';

import { useRef, useState } from 'react';
import type { Swiper as SwiperType } from 'swiper';
import { useRouter } from 'next/navigation';
import { useOrder } from '@/context/OrderContext';
import { Schedule } from '@/utils/schedule';
import { Bento } from '../../_lib/menu';
import { Slide } from '../_lib/types';
import { useT } from '@/app/_lib/i18n/useT';

/**
 * お品書きのスワイプ選択・カートへの確定。
 */
export function useMenuSlides(bentos: Bento[], schedule: Schedule | null, isoDate: string) {
  const t = useT();

  const router = useRouter();
  const { cartItems, userInfo, addToCart, clearCart } = useOrder();

  const [showRandom, setShowRandom] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const swiperRef = useRef<SwiperType | null>(null);

  const slides: Slide[] = [
    ...bentos.map((b) => ({ kind: 'bento' as const, bento: b })),
    { kind: 'random' as const },
  ];

  const initialSlide = () => {
    const current = cartItems.find((i) => i.schedule.isoDate === isoDate);
    if (!current) return 0;

    const idx = bentos.findIndex((b) => b.id === current.bento.id);
    return idx >= 0 ? idx : 0;
  };

  const handleConfirm = (bento: Bento) => {
    if (!schedule) return;

    clearCart();
    addToCart(schedule, bento, 1);

    const hasProfile = Boolean(
      userInfo?.name &&
        userInfo?.phoneNumber &&
        userInfo?.department &&
        userInfo?.grade &&
        userInfo?.className
    );

    router.push(hasProfile ? '/confirm' : '/register');
  };

  const handleCtaClick = () => {
    const active = slides[activeIndex];
    if (!active) return;

    if (active.kind === 'random') {
      setShowRandom(true);
    } else {
      handleConfirm(active.bento);
    }
  };

  const activeSlide = slides[activeIndex];
  const ctaLabel =
    activeSlide?.kind === 'random' ? t('おまかせで決める') : t('カートに入れる');

  const onSwiper = (swiper: SwiperType) => {
    swiperRef.current = swiper;
    setActiveIndex(swiper.activeIndex);
  };

  const onSlideChange = (swiper: SwiperType) => setActiveIndex(swiper.activeIndex);

  const jumpToSlide = (index: number) => swiperRef.current?.slideTo(index);

  return {
    slides,
    activeIndex,
    initialSlide,
    onSwiper,
    onSlideChange,
    jumpToSlide,
    showRandom,
    setShowRandom,
    handleConfirm,
    handleCtaClick,
    ctaLabel,
  };
}
