import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { configureWebPush, sendPushToRecipients, type PushRecipient } from '@/lib/push';
import { getTodayIsoInJst } from '@/utils/schedule';


// 1人が複数件予約していることがあるので、生徒単位にまとめて1通だけ送る
type PendingStudent = {
  name: string;
  phoneNumber: string;
  pickupLocation: string | null;
  items: Array<{ bentoName: string; quantity: number }>;
};

function buildBody(student: PendingStudent): string {
  const place = student.pickupLocation ? `${student.pickupLocation}の` : '';
  const items = student.items
    .map((item) => `${item.bentoName} ×${item.quantity}`)
    .join('、');

  return `${items} がまだ受け取られていません。${place}受取カウンターまでお越しください。`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { building } = body; // 例: "5号館"（指定がなければ全号館）

    // 受取日。指定が無ければ本日ぶんに絞る。
    //
    // 以前はここに日付の条件が無く、`status = 'pending'` だけで拾っていた。
    // そのため「明日の予約を入れただけの生徒」にまで
    // 『まだ受け取られていません。受取カウンターまでお越しください』が飛んでいた。
    // 催促が意味を持つのは当日ぶんだけなので、既定を本日にしてある。
    const pickupDate =
      typeof body.pickupDate === 'string' && body.pickupDate.trim()
        ? body.pickupDate.trim()
        : getTodayIsoInJst();


    const configError = configureWebPush();
    if (configError) {
      return NextResponse.json({ success: false, error: configError }, { status: 500 });
    }

    // 1. 未受取の注文を取得
    let query = supabaseAdmin
      .from('orders')
      .select(`
        id,
        quantity,
        pickup_location,
        status,
        bento:bentos ( name ),
        user:users ( name, phone_number )
      `)
      .eq('status', 'pending');

    query = query.eq('pickup_date', pickupDate);

    if (building) {
      query = query.eq('pickup_location', building);
    }

    const { data, error } = await query;

    if (error) {
      console.error('未受取者の取得エラー:', error);
      return NextResponse.json(
        { success: false, error: '未受取データの取得に失敗しました。' },
        { status: 500 }
      );
    }

    const rows = (data ?? []) as unknown as Array<{
      id: string;
      quantity: number;
      pickup_location: string | null;
      bento: { name: string } | null;
      user: { name: string; phone_number: string | null } | null;
    }>;

    // 2. 生徒単位にまとめる（電話番号が通知先の紐付けキー）
    const studentMap = new Map<string, PendingStudent>();

    for (const row of rows) {
      const phoneNumber = row.user?.phone_number?.trim() ?? '';
      const name = row.user?.name ?? '';
      const key = phoneNumber || `nophone:${name}`;

      const item = { bentoName: row.bento?.name ?? '', quantity: row.quantity };
      const existing = studentMap.get(key);

      if (existing) {
        existing.items.push(item);
      } else {
        studentMap.set(key, {
          name,
          phoneNumber,
          pickupLocation: row.pickup_location,
          items: [item],
        });
      }
    }

    const students = Array.from(studentMap.values());

    if (students.length === 0) {
      return NextResponse.json({
        success: true,
        message: `${building ? `【${building}】` : '全号館'}${
          `（${pickupDate}）`
        }に未受取の予約はありません。`,
        pendingCount: 0,
        sentCount: 0,
        failedCount: 0,
      });
    }

    // 3. 送信
    const recipients: PushRecipient[] = students.map((student) => ({
      name: student.name,
      phoneNumber: student.phoneNumber,
      title: `${student.name} 様｜お弁当のお受け取りをお願いします`,
      body: buildBody(student),
      tag: 'bento-remind',
    }));

    const result = await sendPushToRecipients(recipients);

    const notes = [
      result.notSubscribed.length > 0
        ? `通知未設定のため届いていません: ${result.notSubscribed.join('、')}`
        : '',
      result.failures.length > 0
        ? `送信失敗: ${result.failures.map((f) => `${f.name}(${f.reason})`).join(' / ')}`
        : '',
      result.staleCount > 0 ? `失効した通知先 ${result.staleCount}件を削除しました。` : '',
    ].filter(Boolean);

    return NextResponse.json({
      success: result.failures.length === 0,
      message:
        `${building ? `【${building}】` : '全号館'}${
          `・${pickupDate}`
        }の未受取 ${rows.length}件（${students.length}名）のうち ` +
        `${result.sentCount}名（${result.deviceCount}台）に通知を送信しました。` +
        (notes.length > 0 ? `\n${notes.join('\n')}` : ''),
      pendingCount: rows.length,
      recipientCount: students.length,
      sentCount: result.sentCount,
      deviceCount: result.deviceCount,
      notSubscribedCount: result.notSubscribed.length,
      failedCount: result.failures.length,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('リマインド送信エラー:', error);
    return NextResponse.json(
      { success: false, error: 'リマインド処理に失敗しました。' },
      { status: 500 }
    );
  }
}
