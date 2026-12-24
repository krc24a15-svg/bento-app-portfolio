import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

// 休業日・販売停止日の一覧取得
export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from('closed_dates')
      .select('date')
      .order('date', { ascending: true });

    if (error) {
      console.error('休業日一覧の取得エラー:', error);
      return NextResponse.json(
        { success: false, error: 'データ取得に失敗しました。' },
        { status: 500 }
      );
    }

    const dates = data.map((item) => item.date);

    return NextResponse.json({ success: true, closedDates: dates });
  } catch (e) {
    console.error('休業日一覧の取得エラー:', e);
    return NextResponse.json(
      { success: false, error: 'データ取得に失敗しました。' },
      { status: 500 }
    );
  }
}

// 休業日・販売停止日の切り替え（追加/削除）
//
// 個別の1日切り替え（{date}）と、月の平日をまとめて操作する
// 一括切り替え（{bulk: true, dates: [...], isClosed}）の両方を受け付ける。
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));

    // ------------------------------------------------------------
    // 一括操作
    // ------------------------------------------------------------
    if (body.bulk === true) {
      const dates: string[] = Array.isArray(body.dates)
        ? body.dates.filter((d: unknown): d is string => typeof d === 'string' && d.length > 0)
        : [];

      if (dates.length === 0) {
        return NextResponse.json(
          { success: false, error: '日付を1つ以上指定してください。' },
          { status: 400 }
        );
      }

      const isClosed = Boolean(body.isClosed);

      if (isClosed) {
        // まとめて休業日にする。重複（既に休業日）は無視する。
        const { error } = await supabaseAdmin
          .from('closed_dates')
          .upsert(
            dates.map((date) => ({ date })),
            { onConflict: 'date', ignoreDuplicates: true }
          );

        if (error) throw error;
      } else {
        // まとめて営業日に戻す
        const { error } = await supabaseAdmin
          .from('closed_dates')
          .delete()
          .in('date', dates);

        if (error) throw error;
      }

      return NextResponse.json({ success: true, action: isClosed ? 'closed' : 'opened' });
    }

    // ------------------------------------------------------------
    // 個別の1日切り替え
    // ------------------------------------------------------------
    const date: string | undefined = body.date;

    if (!date) {
      return NextResponse.json(
        { success: false, error: '日付が指定されていません。' },
        { status: 400 }
      );
    }

    // 既に登録されているかチェック
    const { data: existing } = await supabaseAdmin
      .from('closed_dates')
      .select('id')
      .eq('date', date)
      .maybeSingle();

    if (existing) {
      // 登録済みなら削除（停止解除）
      const { error: deleteError } = await supabaseAdmin
        .from('closed_dates')
        .delete()
        .eq('id', existing.id);

      if (deleteError) throw deleteError;

      return NextResponse.json({ success: true, action: 'removed' });
    } else {
      // 未登録なら挿入（停止設定）
      const { error: insertError } = await supabaseAdmin
        .from('closed_dates')
        .insert([{ date }]);

      if (insertError) throw insertError;

      return NextResponse.json({ success: true, action: 'added' });
    }
  } catch (e) {
    console.error('休業日の更新エラー:', e);
    return NextResponse.json(
      { success: false, error: '休業日の更新に失敗しました。' },
      { status: 500 }
    );
  }
}