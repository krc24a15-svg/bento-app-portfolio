import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { isMaintenanceOn, MAINTENANCE_GATE_HEADER } from '@/lib/maintenanceMode';

// メンテナンス中の1枚。proxy.ts がメンテナンスモードON中にここへ差し替える。
// 考え方は app/soon/page.tsx（開ける前の1枚）と同じ。

export const metadata = {
  title: 'メンテナンス中 | BENTO DIRECT',
};

// メンテナンスの状態はDBにあるので、毎回サーバーで判定する
export const dynamic = 'force-dynamic';

export default async function MaintenancePage() {
  // proxy.ts が差し替えたのではなく、自分でこのアドレスを開いた場合は
  // 今の状態を見て判断する（メンテ終了後にブックマークから開かれても詰まないように）
  const rewritten = (await headers()).get(MAINTENANCE_GATE_HEADER) === '1';

  if (!rewritten && !(await isMaintenanceOn())) {
    redirect('/');
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#131415',
        color: '#f2efe6',
        fontFamily: '"Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif',
        lineHeight: 1.9,
        textAlign: 'center',
        padding: '0 24px',
      }}
    >
      <div style={{ maxWidth: 420 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>ただいまメンテナンス中です</h1>
        <p style={{ fontSize: 14.5, color: 'rgba(242,239,230,.72)', marginTop: 14 }}>
          しばらくしてから、もう一度お試しください。
        </p>
      </div>
    </div>
  );
}
