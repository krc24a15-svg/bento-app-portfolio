'use client';

import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperType } from 'swiper';
import 'swiper/css';
import { Bento } from '@/app/menu/_lib/menu';
import { BentoSlideCard } from '@/app/menu/[date]/_components/BentoSlideCard';
import { useT } from '@/app/_lib/i18n/useT';

type Props = {
  bentos: Bento[];
  /** いま予約しているお弁当。これに「現在選択中」を付ける */
  currentBentoId: string | null;
  activeIndex: number;
  initialIndex: number;
  onSwiper: (swiper: SwiperType) => void;
  onSlideChange: (swiper: SwiperType) => void;
  onThumbClick: (index: number) => void;
};

// その日のお弁当の一覧。お品書きと同じく横にめくって選ぶ。
// 変更画面では「おまかせ」は出さない（決まっているものの中から選び直す画面なので）。
export function ChangeBentoSwiper({
  bentos,
  currentBentoId,
  activeIndex,
  initialIndex,
  onSwiper,
  onSlideChange,
  onThumbClick,
}: Props) {
  const t = useT();

  if (bentos.length === 0) {
    return <div className="md-empty">{t('この日のメニューはまだ登録されていません')}</div>;
  }

  return (
    <>
      <Swiper
        className="md-swiper"
        onSwiper={onSwiper}
        initialSlide={initialIndex}
        spaceBetween={16}
        simulateTouch
        grabCursor
        onSlideChange={onSlideChange}
      >
        {/* 同じ弁当が同じ献立の複数の枠に入ることがあるので、key は並び順も混ぜる */}
        {bentos.map((bento, i) => (
          <SwiperSlide key={`${bento.id}-${i}`}>
            <div className="ch-slide">
              {bento.id === currentBentoId && <span className="ch-now">{t('現在選択中')}</span>}
              <BentoSlideCard bento={bento} />
            </div>
          </SwiperSlide>
        ))}
      </Swiper>

      <div className="md-thumbs">
        {bentos.map((bento, i) => {
          const on = i === activeIndex;
          const isNow = bento.id === currentBentoId;

          return (
            <button
              key={`${bento.id}-${i}`}
              className={`md-thumb${on ? ' on' : ''}`}
              aria-label={isNow ? t('{name}（現在選択中）', { name: bento.name }) : bento.name}
              aria-current={on ? 'true' : undefined}
              onClick={() => onThumbClick(i)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={bento.image} alt="" aria-hidden />
              {isNow && <span className="ch-nowmark">{t('現在')}</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}
