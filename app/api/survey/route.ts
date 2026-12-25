import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { normalizePhone } from '@/lib/userInput';
import { PHONE_BLOCKED_MESSAGE, phoneLookupBlockedFor, recordPhoneMiss } from '@/lib/rateLimit';

// 改善アンケート（生徒側）。
//
// GET  … その人にアンケートを出してよいか
// POST … 回答を保存する
//
// ブラウザから直接DBを触らせない。ここを anon に開けると、
// 誰でも全員ぶんの不満の文面を読めてしまうため（sql/24_surveys.sql）。

/** 何回注文したらアンケートを出すか。 */
const ASK_AFTER_ORDERS = 2;

/** 自由記述の上限。長文を貼られてDBが太るのを防ぐ。 */
const COMMENT_MAX = 500;

// 予約のAPIと同じく、番号が外れた種類を数える（lib/rateLimit.ts）。
// ここは「その番号の人がいるか」が分かってしまうので、総当たりの抜け道にしない。
async function findUserId(typed: string, headers: Headers): Promise<string | null> {
  const phone = normalizePhone(typed);
  if (!phone) return null;

  const candidates = Array.from(new Set([phone, typed].filter(Boolean)));

  const { data, error } = await supabaseAdmin
    .from('users')
    .select('id')
    .in('phone_number', candidates)
    .limit(1);

  if (error) {
    console.error('アンケート：利用者の照会エラー:', error);
    throw error;
  }

  const id = data?.[0]?.id ?? null;
  if (!id) recordPhoneMiss(headers, phone);
  return id;
}

// アンケートを出してよいか
export async function GET(request: Request) {
  try {
    const typed = new URL(request.url).searchParams.get('phone')?.trim() ?? '';

    // 電話番号が分からない＝まだ一度も注文していない。出さない。
    // 総当たりを止めている最中も、お願いごとなので黙って出さない。
    if (!typed || phoneLookupBlockedFor(request.headers) !== null) {
      return NextResponse.json({ success: true, shouldAsk: false });
    }

    const userId = await findUserId(typed, request.headers);

    if (!userId) {
      return NextResponse.json({ success: true, shouldAsk: false });
    }

    // すでに答えている人には二度と出さない。
    const { data: answered, error: answeredError } = await supabaseAdmin
      .from('surveys')
      .select('id')
      .eq('user_id', userId)
      .limit(1);

    if (answeredError) throw answeredError;

    if ((answered?.length ?? 0) > 0) {
      return NextResponse.json({ success: true, shouldAsk: false, answered: true });
    }

    // 注文の回数で判断する。
    // 1回目の直後だと、まだ受け取りまで済んでいないので評価のしようがない。
    const { count, error: countError } = await supabaseAdmin
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId);

    if (countError) throw countError;

    return NextResponse.json({
      success: true,
      shouldAsk: (count ?? 0) >= ASK_AFTER_ORDERS,
      answered: false,
      orderCount: count ?? 0,
    });
  } catch (e) {
    console.error('アンケートの判定エラー:', e);
    // 判定に失敗したときは出さない。
    // お願いごとのポップアップなので、迷ったら邪魔をしないほうに倒す。
    return NextResponse.json({ success: true, shouldAsk: false });
  }
}

// 回答の保存
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));

    const typed = String(body?.phone ?? '').trim();
    const rating = Number(body?.rating);
    const comment = String(body?.comment ?? '').trim();

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { success: false, error: '満足度をえらんでください。' },
        { status: 400 }
      );
    }

    if (comment.length > COMMENT_MAX) {
      return NextResponse.json(
        { success: false, error: `ご意見は${COMMENT_MAX}文字までで入力してください。` },
        { status: 400 }
      );
    }

    if (phoneLookupBlockedFor(request.headers) !== null) {
      return NextResponse.json({ success: false, error: PHONE_BLOCKED_MESSAGE }, { status: 429 });
    }

    const userId = await findUserId(typed, request.headers);

    // 注文したことのある人からしか受け取らない。
    // 誰でも送れると、いくらでも回答を増やせてしまう。
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'ご予約の記録が見つかりませんでした。' },
        { status: 400 }
      );
    }

    // 答え直しは上書き（1人1件。sql/24_surveys.sql）。
    const { error } = await supabaseAdmin.from('surveys').upsert(
      {
        user_id: userId,
        rating,
        comment: comment || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );

    if (error) {
      console.error('アンケートの保存エラー:', error);
      return NextResponse.json(
        { success: false, error: '送信に失敗しました。' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('アンケートの保存エラー:', e);
    return NextResponse.json(
      { success: false, error: '送信に失敗しました。' },
      { status: 500 }
    );
  }
}
