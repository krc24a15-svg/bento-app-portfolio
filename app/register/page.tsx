'use client';

import { useRouter } from 'next/navigation';
import { BOARD_CSS } from '@/app/_lib/board';
import { caveat, yomogi, zenKaku } from '@/app/fonts';
import { PAGE_CSS } from './_lib/pageCss';
import { CHALK_FLOWER_CSS } from '@/app/_components/ChalkFlowerCorner';
import { useRegisterForm } from './_hooks/useRegisterForm';
import { RegisterFormFields } from './_components/RegisterFormFields';
import { useT } from '@/app/_lib/i18n/useT';
import { LangToggle } from '@/app/_components/LangToggle';

// 注文者情報の入力（黒板）。
//
// 見た目は bento-design/template/p1.html に合わせている。
// 入力内容は端末に保存し、次回以降は初期値として出す。機能は変えていない。

export default function RegisterPage() {
  const t = useT();

  const router = useRouter();
  const form = useRegisterForm();

  return (
    <div className={`board ${caveat.variable} ${yomogi.variable} ${zenKaku.variable}`}>
      <style dangerouslySetInnerHTML={{ __html: BOARD_CSS + PAGE_CSS + CHALK_FLOWER_CSS }} />

      <div className="board-app">
        <div className="board-head">
          <button className="board-back" onClick={() => router.back()}>
            <span className="ar" aria-hidden>
              ←
            </span>
            {t('もどる')}
          </button>

          <LangToggle />
        </div>

        <RegisterFormFields form={form} />

        <div className="board-ctawrap">
          <button
            className={`board-cta${form.filled ? '' : ' is-off'}`}
            onClick={form.handleSubmit}
            aria-disabled={!form.filled}
          >
            <svg className="box" preserveAspectRatio="none" viewBox="0 0 300 56">
              <rect x="2" y="2" width="296" height="52" />
            </svg>
            {form.filled ? t('確認画面へすすむ') : t('すべて入力してください')}
          </button>
        </div>
      </div>

    </div>
  );
}
