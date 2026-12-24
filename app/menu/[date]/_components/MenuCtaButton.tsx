'use client';

import { useT } from '@/app/_lib/i18n/useT';

type Props = {
  hasBentos: boolean;
  buildingChosen: boolean;
  ctaLabel: string;
  onClick: () => void;
};

export function MenuCtaButton({ hasBentos, buildingChosen, ctaLabel, onClick }: Props) {
  const t = useT();

  // 押せない理由は1つずつ出す。2つ並べると、どちらを直せばいいか分からない。
  // 弁当が無いのは画面の作り（献立が未登録）、号館は本人の操作なので、
  // 先に画面の問題を知らせる。
  const canPress = hasBentos && buildingChosen;
  const label = !hasBentos
    ? t('お弁当をえらんでください')
    : !buildingChosen
      ? t('号館をえらんでください')
      : ctaLabel;

  return (
    <div className="board-ctawrap">
      <button
        className={`board-cta${canPress ? '' : ' is-off'}`}
        aria-disabled={!canPress}
        onClick={canPress ? onClick : undefined}
      >
        <svg className="box" preserveAspectRatio="none" viewBox="0 0 300 56">
          <rect x="2" y="2" width="296" height="52" />
        </svg>

        {/* 受取日はこのボタンには出さない。
            画面上部に大きく出ているので、ボタンの上に小さく重ねると
            同じ情報が2回並ぶだけになる。 */}
        {label}
      </button>
    </div>
  );
}
