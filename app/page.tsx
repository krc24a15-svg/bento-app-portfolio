'use client';

import { SPLASH_CSS } from './_lib/splashPageCss';
import { useSplashRedirect, FADE_MS } from './_hooks/useSplashRedirect';
import { SplashHero } from './_components/SplashHero';
import { caveat, cinzel, yomogi } from './fonts';


export default function SplashPage() {
  const { drawn, leaving } = useSplashRedirect();

  return (
    <div
      className={`tp-root ${caveat.variable} ${yomogi.variable} ${cinzel.variable}${leaving ? ' tp-leaving' : ''}`}
      style={{ ['--fade' as string]: `${FADE_MS}ms` }}
    >
      <style dangerouslySetInnerHTML={{ __html: SPLASH_CSS }} />

      <div className={`tp-app${drawn ? ' tp-drawn' : ''}`}>
        <SplashHero />
      </div>
    </div>
  );
}
