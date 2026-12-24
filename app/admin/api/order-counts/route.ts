import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getTodayIsoInJst } from '@/utils/schedule';

// GET — 今日から先の、受取日ごとの予約件数
//
// 販売カレンダーで「休みにする」「献立がずれる」日に予約が入っていないかを、
// 保存の前に知らせるために使う。中身は要らないので、受取日だけ読んで数える。
// /admin の下なので、管理画面と同じ鍵（proxy.ts）がかかる。
export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from('orders')
      .select('pickup_date')
      .gte('pickup_date', getTodayIsoInJst());

    if (error) {
      console.error('予約件数の取得エラー:', error);
      return NextResponse.json(
        { success: false, error: '予約件数を読み込めませんでした。' },
        { status: 500 }
      );
    }

    const counts: Record<string, number> = {};
    for (const row of data ?? []) {
      const date = String(row.pickup_date);
      counts[date] = (counts[date] ?? 0) + 1;
    }

    return NextResponse.json({ success: true, counts });
  } catch (e) {
    console.error('予約件数の取得エラー:', e);
    return NextResponse.json(
      { success: false, error: '予約件数を読み込めませんでした。' },
      { status: 500 }
    );
  }
}
