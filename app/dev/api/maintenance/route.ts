import { NextResponse } from 'next/server';
import { isMaintenanceOn, setMaintenanceMode } from '@/lib/maintenanceMode';

// メンテナンスモードのON/OFF。proxy.ts の /dev 専用の鍵で保護されている
// （このルート自体には認証チェックを置かない。admin/api/* 配下と同じ考え方）。

export async function GET() {
  try {
    const enabled = await isMaintenanceOn();
    return NextResponse.json({ success: true, enabled });
  } catch (e) {
    console.error('メンテナンス状態取得エラー:', e);
    return NextResponse.json(
      { success: false, error: '状態の取得に失敗しました。' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const enabled = Boolean(body.enabled);

    await setMaintenanceMode(enabled);

    return NextResponse.json({ success: true, enabled });
  } catch (e) {
    console.error('メンテナンス切り替えエラー:', e);
    return NextResponse.json(
      { success: false, error: '切り替えに失敗しました。' },
      { status: 500 }
    );
  }
}
