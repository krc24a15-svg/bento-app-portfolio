import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { sendAnnouncementPush } from '@/lib/push';

// お知らせの内容を、通知を許可している全員にアプリ通知（Web Push）で送る。
//
// 新規追加時は自動で1回通知が飛ぶ（app/admin/api/announcements/route.ts の POST）。
// こちらは、それとは別に**手で送り直したい**とき用（文面を直した、
// 届いていない人がいそうなので念のため送り直す、など）。
//
// 同じお知らせを送り直しても、tag をお知らせの id に固定しているので
// 端末側では通知が上書きされる（何通も並ばない）。

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const id = String(body.id ?? '').trim();

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'お知らせIDが指定されていません。' },
        { status: 400 }
      );
    }

    const { data: announcement, error: findError } = await supabaseAdmin
      .from('announcements')
      .select('id, title, text')
      .eq('id', id)
      .maybeSingle();

    if (findError) {
      console.error('お知らせの取得エラー:', findError);
      return NextResponse.json(
        { success: false, error: 'お知らせの取得に失敗しました。' },
        { status: 500 }
      );
    }

    if (!announcement || !announcement.text?.trim()) {
      return NextResponse.json(
        { success: false, error: '対象のお知らせが見つかりませんでした。' },
        { status: 404 }
      );
    }

    const pushResult = await sendAnnouncementPush(announcement);

    if ('error' in pushResult) {
      return NextResponse.json({ success: false, error: pushResult.error }, { status: 500 });
    }

    const { result } = pushResult;

    if (result.deviceCount === 0 && result.failures === 0) {
      return NextResponse.json({
        success: true,
        message: '通知を許可している端末が無いため、届いた先はありません。',
        deviceCount: 0,
        failedCount: 0,
      });
    }

    if (result.deviceCount === 0) {
      return NextResponse.json({
        success: false,
        error: `送信に失敗しました（${result.failures}件）。VAPID鍵の設定を確認してください。`,
        deviceCount: 0,
        failedCount: result.failures,
      });
    }

    return NextResponse.json({
      success: true,
      message:
        `${result.deviceCount}台の端末に通知を送信しました。` +
        (result.failures > 0 ? `\n送信失敗: ${result.failures}件` : '') +
        (result.staleCount > 0 ? `\n失効した通知先 ${result.staleCount}件を削除しました。` : ''),
      deviceCount: result.deviceCount,
      failedCount: result.failures,
      staleCount: result.staleCount,
    });
  } catch (e) {
    console.error('お知らせ通知エラー:', e);
    return NextResponse.json(
      { success: false, error: '通知の送信に失敗しました。' },
      { status: 500 }
    );
  }
}
