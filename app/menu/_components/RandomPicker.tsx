'use client';

﻿'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Bento } from '../_lib/menu';
import type { Schedule } from '@/utils/schedule';
import { useT } from '@/app/_lib/i18n/useT';
import { translateDate } from '@/app/_lib/dateLabel';


const CSS = `
.rp-back{position:fixed;inset:0;z-index:80;background:rgba(8,9,10,.88);
  display:flex;align-items:center;justify-content:center;padding:20px;
  font-family:var(--hand)}
.rp-back *{box-sizing:border-box;margin:0;padding:0}
.rp-card{width:100%;max-width:320px;border:1.6px solid rgba(242,239,230,.24);border-radius:6px;
  background:linear-gradient(170deg,#1f2022,#131415);padding:22px 20px;text-align:center;
  color:#f2efe6;box-shadow:0 24px 60px rgba(0,0,0,.7)}
.rp-date{font-family:var(--hand);font-size:30px;font-weight:700;
  color:#e8c86a;line-height:1}
.rp-lb{font-size:11px;letter-spacing:.28em;color:rgba(242,239,230,.74);margin-top:5px}

.rp-ph{width:150px;height:150px;border-radius:4px;overflow:hidden;margin:16px auto 0;
  background:#fff;box-shadow:0 12px 30px rgba(0,0,0,.6),0 0 0 1.5px rgba(242,239,230,.28)}
.rp-ph img{width:100%;height:100%;object-fit:cover;display:block;transition:opacity .2s}
.rp-ph.spin img{opacity:.72}

/* 品名はお品書きのカードと同じゴシックにそろえる */
.rp-name{font-family:var(--gothic);
  font-size:16px;font-weight:700;line-height:1.5;margin-top:14px;min-height:48px;
  display:flex;align-items:center;justify-content:center}
.rp-price{font-family:var(--hand);font-size:30px;font-weight:700;
  color:#e8c86a;line-height:1;margin-top:2px}

.rp-acts{display:grid;gap:8px;margin-top:18px}
.rp-b{font-family:var(--hand);font-weight:700;border:0;border-radius:3px;padding:14px;font-size:15.5px;
  cursor:pointer;letter-spacing:.08em;line-height:1.35}
.rp-b:disabled{opacity:.4;cursor:default}
/* 「これで確定する」は、お品書きの「カートに入れる」と同じ木のボタン。
   同じ「この弁当で進む」操作なので、見た目もそろえる（board.ts の .board-ctawrap .board-cta）。
   ここは黒板の上ではなく暗い幕の上なので、木の板だけを持ってきている。 */
.rp-main{border-radius:8px;padding:16px;
  font-family:var(--gothic);font-size:19px;font-weight:900;letter-spacing:.14em;
  color:#3b2311;
  background:
    linear-gradient(180deg,rgba(255,244,222,.26) 0%,rgba(255,244,222,.06) 42%,rgba(40,20,6,.2) 100%),
    linear-gradient(0deg,rgba(58,32,12,.12),rgba(58,32,12,.12)),
    url('/images/wood-plank-h.jpg') center / auto 180% repeat-x;
  text-shadow:0 -1px 0 rgba(30,14,2,.55),0 1px 0 rgba(255,236,205,.6);
  box-shadow:
    inset 0 1px 0 rgba(255,246,228,.45),
    inset 0 -2px 0 rgba(40,20,6,.28),
    0 4px 0 #5b3a1d,
    0 9px 20px rgba(0,0,0,.55)}
.rp-main:not(:disabled):active{transform:translateY(3px);
  box-shadow:inset 0 1px 0 rgba(255,246,228,.35),inset 0 -2px 0 rgba(40,20,6,.28),
    0 1px 0 #5b3a1d,0 4px 10px rgba(0,0,0,.5)}
.rp-again{background:transparent;color:#8fbf7a;border:1.4px solid rgba(143,191,122,.5)}
.rp-close{background:transparent;color:rgba(242,239,230,.74);border:1.4px solid rgba(242,239,230,.24)}
.rp-again:not(:disabled):active,.rp-close:active{transform:scale(.95)}

@media (prefers-reduced-motion:reduce){.rp-back *{transition-duration:.01ms!important}}
`;

interface RandomPickerProps {
  bentos: Bento[];
  schedule: Schedule;
  onDecide: (bento: Bento) => void;
  onClose: () => void;
}

export function RandomPicker({ bentos, schedule, onDecide, onClose }: RandomPickerProps) {
  const t = useT();

  const [index, setIndex] = useState(0);
  const [spinning, setSpinning] = useState(true);
  const timer = useRef<number | null>(null);

  const spin = useCallback(() => {
    if (bentos.length === 0) return;

    setSpinning(true);
    let step = 0;
    const total = 14 + Math.floor(Math.random() * 8);

    const tick = () => {
      setIndex((prev) => (prev + 1) % bentos.length);
      step++;

      if (step >= total) {
        setSpinning(false);
        return;
      }
      // だんだん遅くして、止まる瞬間に間を作る
      timer.current = window.setTimeout(tick, 55 + step * 16);
    };

    tick();
  }, [bentos.length]);

  useEffect(() => {
    spin();
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [spin]);

  const bento = bentos[index];
  if (!bento) return null;

  return (
    <div className="rp-back">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div className="rp-card">
        <div className="rp-date">{translateDate(schedule.date, t)}</div>
        <div className="rp-lb">{spinning ? t('えらんでいます') : t('この日はこれ')}</div>

        <div className={`rp-ph${spinning ? ' spin' : ''}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={bento.image} alt={bento.name} />
        </div>

        <div className="rp-name">{bento.name}</div>
        <div className="rp-price">¥{bento.price.toLocaleString()}</div>

        <div className="rp-acts">
          <button className="rp-b rp-main" onClick={() => onDecide(bento)} disabled={spinning}>
            {t('これで確定する')}
          </button>

          <button className="rp-b rp-again" onClick={spin} disabled={spinning}>
            {t('もう一回')}
          </button>

          <button className="rp-b rp-close" onClick={onClose}>
            {t('自分で選ぶ')}
          </button>
        </div>
      </div>
    </div>
  );
}
