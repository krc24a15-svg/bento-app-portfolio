import type { Metadata } from 'next';
import './globals.css';
import { OrderProvider } from '@/context/OrderContext';
import { LangProvider } from '@/app/_lib/i18n/LangContext';
import { getSeasonName, SEASON_BOOTSTRAP_SCRIPT } from '@/utils/season';

export const metadata: Metadata = {
  title: 'BENTO DIRECT',
  description: '学内お弁当予約システム',
  // ホーム画面に追加してアプリとして起動できるようにする。
  // iOS はこの形で起動した時だけ通知（Web Push）が使えるため必須。
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    title: 'BENTO DIRECT',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: '/icon-192.png',
    apple: '/apple-touch-icon.png',
  },
};

export const viewport = {
  // 黒板の下地に合わせる。ここが明るいと、アプリとして起動したときに
  // 上下の帯だけ浮いて見える。
  themeColor: '#1f2022',

  viewportFit: 'cover' as const,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // ここで決めた季節が全ページに効く。
    // 静的出力だとビルド時の季節で固定されるので、下のスクリプトが
    // 最初のペイント前に実際の日付で上書きする。
    <html lang="ja" data-theme={getSeasonName()} suppressHydrationWarning>
      <body className="bg-theme-bg text-white">
        <script dangerouslySetInnerHTML={{ __html: SEASON_BOOTSTRAP_SCRIPT }} />
        <LangProvider>
          <OrderProvider>{children}</OrderProvider>
        </LangProvider>
      </body>
    </html>
  );
}
