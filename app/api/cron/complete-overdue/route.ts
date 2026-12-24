import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getTodayIsoInJst } from '@/utils/schedule';


function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    // 開発中は未設定でも試せるようにする。本番で未設定のまま公開されるのが一番危ないので、そこは止める。
    return process.env.NODE_ENV !== 'production';
  }

  return request.headers.get('authorization') === `Bearer ${secret}`;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ success: false, error: '認証に失敗しました。' }, { status: 401 });
  }

  try {
    const today = getTodayIsoInJst();

    // 「受取日を含めて2日」は赤い未受取として残す。締めるのはそれより前のぶん
    const closeBefore = (() => {
      const d = new Date(`${today}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() - 1);
      return d.toISOString().slice(0, 10);
    })();

    // pickup_date は 'YYYY-MM-DD' なので文字列比較でそのまま前後判定できる。
    const { data, error } = await supabaseAdmin
      .from('orders')
      .update({ status: 'completed', received_at: new Date().toISOString() })
      .eq('status', 'pending')
      .lt('pickup_date', closeBefore)
      .select('id');

    if (error) {
      console.error('期限切れ予約の自動完了エラー:', error);
      return NextResponse.json(
        { success: false, error: '自動完了処理に失敗しました。' },
        { status: 500 }
      );
    }

    const completedCount = data?.length ?? 0;

    return NextResponse.json({
      success: true,
      message: `受取日（${today}より前）を過ぎた未受取 ${completedCount}件を受け取り済みにしました。`,
      completedCount,
      timestamp: new Date().toISOString(),
    });
  } catch (e) {
    console.error('期限切れ予約の自動完了エラー:', e);
    return NextResponse.json(
      { success: false, error: '自動完了処理に失敗しました。' },
      { status: 500 }
    );
  }
}
