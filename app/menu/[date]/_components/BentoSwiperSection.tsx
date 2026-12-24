'use client';

import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperType } from 'swiper';
import 'swiper/css';
import { Schedule } from '@/utils/schedule';
import { Slide } from '../_lib/types';
import { BentoSlideCard } from './BentoSlideCard';
import { RandomSlideCard } from './RandomSlideCard';
import { useT } from '@/app/_lib/i18n/useT';
import { translateDate } from '@/app/_lib/dateLabel';

type Props = {
  schedule: Schedule;
  hasBentos: boolean;
  slides: Slide[];
  activeIndex: number;
  initialSlide: () => number;
  onSwiper: (swiper: SwiperType) => void;
  onSlideChange: (swiper: SwiperType) => void;
  onThumbClick: (index: number) => void;
};

export function BentoSwiperSection({
  schedule,
  hasBentos,
  slides,
  activeIndex,
  initialSlide,
  onSwiper,
  onSlideChange,
  onThumbClick,
}: Props) {
  const t = useT();

  if (!hasBentos) {
    return <div className="md-empty">{t('{date} のメニューはまだ登録されていません', { date: translateDate(schedule.date, t) })}</div>;
  }

  return (
    <>
      <Swiper
        className="md-swiper"
        onSwiper={onSwiper}
        initialSlide={initialSlide()}
        spaceBetween={16}
        simulateTouch
        grabCursor
        onSlideChange={onSlideChange}
      >
        {/* key に弁当のIDだけを使わないこと。
            同じ弁当を同じグループの複数の枠に置けるので
            （例：A1とA3が同じ弁当）、その日の並びに
            同じIDが2回現れる。並び順を混ぜてユニークにする。 */}
        {slides.map((slide, i) => (
          <SwiperSlide key={slide.kind === 'bento' ? `${slide.bento.id}-${i}` : 'random'}>
            {slide.kind === 'bento' ? <BentoSlideCard bento={slide.bento} /> : <RandomSlideCard />}
          </SwiperSlide>
        ))}
      </Swiper>

      <div className="md-thumbs">
        {slides.map((slide, i) => {
          const on = i === activeIndex;
          const isBento = slide.kind === 'bento';

          return (
            <button
              key={isBento ? `${slide.bento.id}-${i}` : 'random'}
              className={`md-thumb${on ? ' on' : ''}${isBento ? '' : ' wood'}`}
              aria-label={isBento ? slide.bento.name : t('おまかせ')}
              aria-current={on ? 'true' : undefined}
              onClick={() => onThumbClick(i)}
            >
              {!isBento ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="q" src="/images/random.svg" alt="" aria-hidden />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={slide.bento.image} alt="" aria-hidden />
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}
