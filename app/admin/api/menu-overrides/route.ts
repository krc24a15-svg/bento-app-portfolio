import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

// 日付ごとの献立の指定（sql/29_menu_overrides.sql）。
//
// 読むだけなら誰でもできる（生徒のお品書きも読む）が、
// 書き換えはここを通す。service_role はサーバー側にしか無いので、
// ブラウザから直接DBを書き換えることはできない。
//
// 画面は app/admin/desktop/_components/SalesCalendarTab.tsx（販売カレンダー）。

const GROUPS = ['A', 'B', 'C', 'D', 'E'];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// GET — 指定の一覧（新しい日が先）
export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('menu_overrides')
    .select('date, group_code, note, updated_at')
    .order('date', { ascending: false });

  if (error) {
    console.error('献立指定の取得エラー:', error);
    return NextResponse.json(
      { success: false, error: '献立の指定を読み込めませんでした。' },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true, overrides: data ?? [] });
}

// POST — 1日ぶんの指定を入れる・書き換える
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const date = String(body.date ?? '').trim();
    const groupCode = String(body.groupCode ?? '').trim().toUpperCase();
    const note = String(body.note ?? '').trim();

    if (!ISO_DATE.test(date)) {
      return NextResponse.json(
        { success: false, error: '日付の形式が正しくありません。' },
        { status: 400 }
      );
    }

    if (!GROUPS.includes(groupCode)) {
      return NextResponse.json(
        { success: false, error: '献立は A〜E から選んでください。' },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from('menu_overrides')
      .upsert(
        { date, group_code: groupCode, note: note || null },
        { onConflict: 'date' }
      )
      .select('date, group_code, note, updated_at')
      .single();

    if (error) {
      console.error('献立指定の保存エラー:', error);
      return NextResponse.json(
        { success: false, error: '献立の指定を保存できませんでした。' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, override: data });
  } catch (e) {
    console.error('献立指定の保存エラー:', e);
    return NextResponse.json(
      { success: false, error: '献立の指定を保存できませんでした。' },
      { status: 500 }
    );
  }
}

// DELETE — 指定を取り消す（その日は自動の巡回に戻る）
export async function DELETE(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const date = String(body.date ?? '').trim();

    if (!ISO_DATE.test(date)) {
      return NextResponse.json(
        { success: false, error: '日付の形式が正しくありません。' },
        { status: 400 }
      );
    }

    const { error } = await supabaseAdmin
      .from('menu_overrides')
      .delete()
      .eq('date', date);

    if (error) {
      console.error('献立指定の削除エラー:', error);
      return NextResponse.json(
        { success: false, error: '献立の指定を取り消せませんでした。' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('献立指定の削除エラー:', e);
    return NextResponse.json(
      { success: false, error: '献立の指定を取り消せませんでした。' },
      { status: 500 }
    );
  }
}
