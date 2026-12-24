import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

// 改善アンケートの集計（事務向け）。
// /admin/* は Basic認証 の内側なので、このルートも保護される。

type SurveyRow = {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  user: { name: string; department: string | null; grade: string | null } | null;
};

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from('surveys')
      .select(`
        id,
        rating,
        comment,
        created_at,
        user:users ( name, department, grade )
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('アンケートの取得エラー:', error);
      return NextResponse.json(
        { success: false, error: 'データ取得に失敗しました。' },
        { status: 500 }
      );
    }

    const rows = (data ?? []) as unknown as SurveyRow[];

    // 1〜5それぞれの件数。1件も無い評価も 0 として残す
    // （グラフの目盛りが答えの数で変わってしまうため）。
    const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const r of rows) {
      if (r.rating >= 1 && r.rating <= 5) distribution[r.rating] += 1;
    }

    const total = rows.length;
    const average =
      total > 0 ? rows.reduce((sum, r) => sum + r.rating, 0) / total : null;

    return NextResponse.json({
      success: true,
      total,
      average,
      distribution,
      responses: rows,
    });
  } catch (e) {
    console.error('アンケートの取得エラー:', e);
    return NextResponse.json(
      { success: false, error: 'データ取得に失敗しました。' },
      { status: 500 }
    );
  }
}
