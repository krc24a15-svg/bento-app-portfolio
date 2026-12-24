import type { Metadata } from 'next';

// 受取口の画面だけ、別のマニフェストを読ませる。
//
// ホーム画面に追加したとき、生徒用（public/manifest.json）のままだと
// start_url が "/" なので、アイコンから開くと生徒のお品書きが出てしまう。
// 受取口用（public/manifest-pickup.json）は start_url を /admin/mobile にしてある。
//
// iPhone は「ホーム画面に追加」で開いたとき、Basic認証を起動のたびに聞くことがある。
// 聞かれるのが面倒なときは、Safariのタブで開いたままにしてもらう。
export const metadata: Metadata = {
  title: '受取口',
  manifest: '/manifest-pickup.json',
  appleWebApp: {
    capable: true,
    title: '受取口',
    statusBarStyle: 'default',
  },
};

export default function AdminMobileLayout({ children }: { children: React.ReactNode }) {
  return children;
}
