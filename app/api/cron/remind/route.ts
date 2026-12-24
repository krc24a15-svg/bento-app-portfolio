import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { configureWebPush, sendPushToRecipients, type PushRecipient } from '@/lib/push';
import { getTodayIsoInJst } from '@/utils/schedule';

// 受取日当日の朝に自動で送る「今日が受取日です」通知。
//
// Vercel Cron から毎朝(JST 7:00 = vercel.jsonでは UTC 22:00)にGETで呼ばれる想定。
// 呼び出し元がVercel自身であることは CRON_SECRET で確認する（Vercelがcron実行時に
// Authorization: Bearer <CRON_SECRET> を自動で付けてくれる）。
//
// `/remind`（担当者が手で送る、昼休みの「まだ取りに来ていない人」への催促）とは別物。
// tagも分けてあるので、昼の催促がこちらを上書きして消すことはない。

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

  return `本日は ${items} のお受け取り日です。${place}受取カウンターでお受け取りください。`;
}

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
    const configError = configureWebPush();
    if (configError) {
      return NextResponse.json({ success: false, error: configError }, { status: 500 });
    }

    const pickupDate = getTodayIsoInJst();

    const { data, error } = await supabaseAdmin
      .from('orders')
      .select(`
        id,
        quantity,
        pickup_location,
        status,
        bento:bentos ( name ),
        user:users ( name, phone_number )
      `)
      .eq('status', 'pending')
      .eq('pickup_date', pickupDate);

    if (error) {
      console.error('本日分の注文取得エラー:', error);
      return NextResponse.json(
        { success: false, error: '本日分の注文取得に失敗しました。' },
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

    // 1人が複数件予約していることがあるので、生徒単位にまとめて1通だけ送る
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
        message: `本日（${pickupDate}）の予約はありません。`,
        pendingCount: 0,
        sentCount: 0,
        failedCount: 0,
      });
    }

    const recipients: PushRecipient[] = students.map((student) => ({
      name: student.name,
      phoneNumber: student.phoneNumber,
      title: `${student.name} 様｜本日はお弁当のお受け取り日です`,
      body: buildBody(student),
      tag: 'bento-morning',
    }));

    const result = await sendPushToRecipients(recipients);

    return NextResponse.json({
      success: result.failures.length === 0,
      message:
        `本日（${pickupDate}）の予約 ${rows.length}件（${students.length}名）のうち ` +
        `${result.sentCount}名（${result.deviceCount}台）に通知を送信しました。`,
      pendingCount: rows.length,
      recipientCount: students.length,
      sentCount: result.sentCount,
      deviceCount: result.deviceCount,
      notSubscribedCount: result.notSubscribed.length,
      failedCount: result.failures.length,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('朝の自動通知エラー:', error);
    return NextResponse.json(
      { success: false, error: '朝の自動通知処理に失敗しました。' },
      { status: 500 }
    );
  }
}
