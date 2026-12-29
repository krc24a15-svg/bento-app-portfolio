import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { normalizePhone } from '@/lib/userInput';
import { isCrossSiteWrite } from '@/lib/sameOrigin';
import { PHONE_BLOCKED_MESSAGE, phoneLookupBlockedFor } from '@/lib/rateLimit';

// 生徒が「通知を許可」した時に、ブラウザが発行した購読情報を保存する。
// 端末＋ブラウザごとに endpoint が一意なので、それをキーに upsert する。

type SubscribeBody = {
  phoneNumber?: string;
  subscription?: {
    endpoint?: string;
    keys?: { p256dh?: string; auth?: string };
  };
};

export async function POST(request: Request) {
  // この入口は proxy.ts の見張りの外にあるので、ここで直接確かめる。
  // 登録すると、その番号の受取通知（弁当名・受取場所）が届くようになるため、
  // ほかのサイトから送らされた登録と、総当たりで止めている最中の登録は断る。
  if (isCrossSiteWrite(request.method, request.headers)) {
    return NextResponse.json(
      { success: false, error: 'ほかのサイトからの送信は受け付けていません。' },
      { status: 403 }
    );
  }

  const retryAfter = phoneLookupBlockedFor(request.headers);
  if (retryAfter !== null) {
    return NextResponse.json(
      { success: false, error: PHONE_BLOCKED_MESSAGE },
      { status: 429, headers: { 'Retry-After': String(retryAfter) } }
    );
  }

  try {
    const body: SubscribeBody = await request.json().catch(() => ({}));

    // users.phone_number と同じ形（数字だけ）にそろえる。
    // ずれると、予約はあるのに通知だけ届かない状態になる。
    const phoneNumber = normalizePhone(body.phoneNumber);
    const endpoint = body.subscription?.endpoint;
    const p256dh = body.subscription?.keys?.p256dh;
    const auth = body.subscription?.keys?.auth;

    if (!phoneNumber) {
      return NextResponse.json(
        { success: false, error: '電話番号が未登録です。先に登録画面から登録してください。' },
        { status: 400 }
      );
    }

    if (!endpoint || !p256dh || !auth) {
      return NextResponse.json(
        { success: false, error: '購読情報が不完全です。' },
        { status: 400 }
      );
    }

    const { error } = await supabaseAdmin.from('push_subscriptions').upsert(
      {
        phone_number: phoneNumber,
        endpoint,
        p256dh,
        auth,
        user_agent: request.headers.get('user-agent') ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'endpoint' }
    );

    if (error) {
      console.error('購読情報の保存エラー:', error);
      return NextResponse.json(
        { success: false, error: '通知設定の保存に失敗しました。' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('購読処理エラー:', e);
    return NextResponse.json(
      { success: false, error: '通知設定の処理に失敗しました。' },
      { status: 500 }
    );
  }
}

// 通知を切った時に購読を削除する
export async function DELETE(request: Request) {
  if (isCrossSiteWrite(request.method, request.headers)) {
    return NextResponse.json({ success: false }, { status: 403 });
  }

  try {
    const body: SubscribeBody = await request.json().catch(() => ({}));
    const endpoint = body.subscription?.endpoint;

    if (!endpoint) {
      return NextResponse.json({ success: false, error: 'endpoint がありません。' }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from('push_subscriptions')
      .delete()
      .eq('endpoint', endpoint);

    if (error) {
      console.error('購読解除エラー:', error);
      return NextResponse.json({ success: false }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('購読解除エラー:', e);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
