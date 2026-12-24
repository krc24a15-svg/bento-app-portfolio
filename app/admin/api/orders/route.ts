import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { formatDeadline, isOrderable } from '@/utils/schedule';

// 管理者向けの注文API。
// /admin/* は proxy.ts の Basic認証 配下なので、このルートも保護される。

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const building = url.searchParams.get('building')?.trim();
    const date = url.searchParams.get('date')?.trim();

    let query = supabaseAdmin
      .from('orders')
      .select(`
        id,
        quantity,
        total_price,
        pickup_location,
        pickup_date,
        reservation_code,
        status,
        received_at,
        created_at,
        bento:bentos ( name, price ),
        user:users ( name, phone_number, department, grade, class_name )
      `)
      .order('created_at', { ascending: false });

    if (building) {
      query = query.eq('pickup_location', building);
    }

    if (date) {
      query = query.eq('pickup_date', date);
    }

    const { data, error } = await query;

    if (error) {
      console.error('注文一覧の取得エラー:', error);
      return NextResponse.json(
        { success: false, error: 'データ取得に失敗しました。' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, orders: data ?? [] });
  } catch (e) {
    console.error('注文一覧の取得エラー:', e);
    return NextResponse.json(
      { success: false, error: 'データ取得に失敗しました。' },
      { status: 500 }
    );
  }
}

// 事務からの予約取り消し。
//
// 生徒がスマホを忘れた・壊した等で自分では取り消せないときの救済用。
// 生徒側の取り消し（DELETE /api/orders）と違い、電話番号の一致は求めない
// （/admin/* は Basic認証の内側なので、事務の操作であることは担保されている）。
//
// 締切は生徒側と同じ「前日13:20」で、ここでも必ず確認する。
// 画面側のボタンを隠すだけでは、URLを直接叩かれれば通ってしまう。
// 発注を出したあとに取り消されると弁当が余るので、締切後は事務でも通さない。
export async function DELETE(request: Request) {
  try {
    const orderId = new URL(request.url).searchParams.get('id')?.trim();

    if (!orderId) {
      return NextResponse.json(
        { success: false, error: '予約が指定されていません。' },
        { status: 400 }
      );
    }

    const { data: order, error: findError } = await supabaseAdmin
      .from('orders')
      .select('id, pickup_date, status')
      .eq('id', orderId)
      .maybeSingle();

    if (findError) {
      console.error('予約の検索エラー:', findError);
      return NextResponse.json(
        { success: false, error: '予約の確認に失敗しました。' },
        { status: 500 }
      );
    }

    if (!order) {
      return NextResponse.json(
        { success: false, error: 'この予約は見つかりませんでした。' },
        { status: 404 }
      );
    }

    if (order.status === 'completed') {
      return NextResponse.json(
        { success: false, error: 'すでに受け渡し済みの予約は取り消せません。' },
        { status: 400 }
      );
    }

    if (!isOrderable(order.pickup_date)) {
      return NextResponse.json(
        {
          success: false,
          error: `受付を終了したため取り消せません（締切: ${formatDeadline(
            order.pickup_date
          )}）。`,
        },
        { status: 400 }
      );
    }

    const { error } = await supabaseAdmin.from('orders').delete().eq('id', orderId);

    if (error) {
      console.error('予約の取り消しエラー:', error);
      return NextResponse.json(
        { success: false, error: '予約の取り消しに失敗しました。' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('予約の取り消しエラー:', e);
    return NextResponse.json(
      { success: false, error: '予約の取り消しに失敗しました。' },
      { status: 500 }
    );
  }
}

// 受取ステータスの変更
export async function PATCH(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const orderId: string | undefined = body.orderId;
    const status: string | undefined = body.status;

    if (!orderId || (status !== 'pending' && status !== 'completed')) {
      return NextResponse.json(
        { success: false, error: 'リクエストが不正です。' },
        { status: 400 }
      );
    }

    // status が completed なら現在時刻、pending（未受け取り）に戻すなら null
    const updatePayload = {
      status,
      received_at: status === 'completed' ? new Date().toISOString() : null,
    };

    const { error } = await supabaseAdmin
      .from('orders')
      .update(updatePayload)
      .eq('id', orderId);

    if (error) {
      console.error('ステータス更新エラー:', error);
      return NextResponse.json(
        { success: false, error: 'ステータスの更新に失敗しました。' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('ステータス更新エラー:', e);
    return NextResponse.json(
      { success: false, error: 'ステータスの更新に失敗しました。' },
      { status: 500 }
    );
  }
}