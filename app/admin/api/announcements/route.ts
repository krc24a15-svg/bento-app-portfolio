import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { sendAnnouncementPush } from '@/lib/push';
import { isNoticeActive } from '@/app/_lib/notice';


const TEXT_MAX = 400;
/** タイトルの上限。DBにも同じ check 制約がある（sql/30_announcement_title.sql） */
const TITLE_MAX = 40;

type Body = {
  id?: string;
  title?: string;
  text?: string;
  enabled?: boolean;
  startDate?: string | null;
  endDate?: string | null;
  priority?: string;
};

/** 重要度。想定外の値が来たら通常に倒す（DB側にも check 制約がある） */
const PRIORITIES = ['high', 'normal', 'low'] as const;

function parseJst(value: string, endOfDay: boolean): Date {
  const s = value.trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return new Date(`${s}T${endOfDay ? '23:59:59' : '00:00:00'}+09:00`);
  }

  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)) {
    return new Date(`${s}:00+09:00`);
  }

  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(s)) {
    return new Date(`${s}+09:00`);
  }

  return new Date(s);
}

/** 入力を整える。問題があれば error に文言を入れて返す。 */
function buildPayload(body: Body): { error?: string; value?: Record<string, unknown> } {
  const title = String(body.title ?? '').trim();
  const text = String(body.text ?? '').trim();

  if (!title) return { error: 'タイトルを入力してください。' };
  if (title.length > TITLE_MAX) {
    return { error: `タイトルは${TITLE_MAX}文字までで入力してください。` };
  }

  if (!text) return { error: 'お知らせ文を入力してください。' };
  if (text.length > TEXT_MAX) {
    return { error: `お知らせ文は${TEXT_MAX}文字までで入力してください。` };
  }

  const start = body.startDate ? parseJst(body.startDate, false) : null;
  const end = body.endDate ? parseJst(body.endDate, true) : null;

  if (start && Number.isNaN(start.getTime())) return { error: '掲載開始の日時が不正です。' };
  if (end && Number.isNaN(end.getTime())) return { error: '掲載終了の日時が不正です。' };

  // 期間が逆だと、保存はできるのに一度も表示されない。
  // 気づきようがないので、ここで止める。
  if (start && end && start.getTime() > end.getTime()) {
    return { error: '掲載終了が掲載開始より前になっています。' };
  }

  const priority = PRIORITIES.includes(body.priority as (typeof PRIORITIES)[number])
    ? body.priority
    : 'normal';

  return {
    value: {
      title,
      text,
      enabled: Boolean(body.enabled),
      start_date: start ? start.toISOString() : null,
      end_date: end ? end.toISOString() : null,
      priority,
      updated_at: new Date().toISOString(),
    },
  };
}

// ============================================================
// GET — お知らせの一覧
//
// 新しい順。管理画面はこの順で並べる。
// ============================================================

const DELETE_AFTER_DAYS = 7;

export async function GET() {
  try {
    // 一覧を出す前に、終わって1週間たったものを片付ける。
    // サーバーの定期実行（cron）を用意しなくても、管理画面でこのタブを開くたびに片付く。
    // 誰も開かないあいだは残るが、生徒には期間外なので出ておらず実害は無い。
    const cutoff = new Date(Date.now() - DELETE_AFTER_DAYS * 24 * 60 * 60 * 1000).toISOString();
    const { data: removed, error: cleanupError } = await supabaseAdmin
      .from('announcements')
      .delete()
      .not('end_date', 'is', null)
      .lt('end_date', cutoff)
      .select('id');

    if (cleanupError) {
      // 片付けに失敗しても一覧は出す（消えないだけで、表示には影響しない）
      console.error('期限切れのお知らせの削除エラー:', cleanupError);
    } else if (removed && removed.length > 0) {
      console.log(`期間が終わって${DELETE_AFTER_DAYS}日たったお知らせを${removed.length}件削除しました`);
    }

    const { data, error } = await supabaseAdmin
      .from('announcements')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('お知らせの取得エラー:', error);
      return NextResponse.json(
        { success: false, error: 'お知らせの取得に失敗しました。' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, announcements: data ?? [] });
  } catch (e) {
    console.error('お知らせの取得エラー:', e);
    return NextResponse.json(
      { success: false, error: 'お知らせの取得に失敗しました。' },
      { status: 500 }
    );
  }
}


export async function POST(request: Request) {
  try {
    const body: Body = await request.json().catch(() => ({}));
    const { error: inputError, value } = buildPayload(body);

    if (inputError) {
      return NextResponse.json({ success: false, error: inputError }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from('announcements')
      .insert(value!)
      .select()
      .single();

    if (error) {
      console.error('お知らせの追加エラー:', error);
      return NextResponse.json(
        { success: false, error: 'お知らせの追加に失敗しました。' },
        { status: 500 }
      );
    }

    if (isNoticeActive(data)) {
      const pushResult = await sendAnnouncementPush(data);
      if ('error' in pushResult) {
        console.error('新規お知らせの自動通知エラー:', pushResult.error);
      }
    }

    return NextResponse.json({ success: true, announcement: data });
  } catch (e) {
    console.error('お知らせの追加エラー:', e);
    return NextResponse.json(
      { success: false, error: 'お知らせの追加に失敗しました。' },
      { status: 500 }
    );
  }
}

// ============================================================
// PUT — 既存のお知らせを更新
//
// **id は必須。** 以前は id が無ければ新規作成する upsert だったが、
// 複数持てるようになったので「追加」と「更新」は別の口に分けた。
// 混ぜたままだと、更新のつもりが増殖する事故が起きる。
// ============================================================

export async function PUT(request: Request) {
  try {
    const body: Body = await request.json().catch(() => ({}));
    const id = String(body.id ?? '').trim();

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'お知らせIDが指定されていません。' },
        { status: 400 }
      );
    }

    const { error: inputError, value } = buildPayload(body);

    if (inputError) {
      return NextResponse.json({ success: false, error: inputError }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from('announcements')
      .update(value!)
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) {
      console.error('お知らせの保存エラー:', error);
      return NextResponse.json(
        { success: false, error: 'お知らせの保存に失敗しました。' },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { success: false, error: 'このお知らせは見つかりませんでした。' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, announcement: data });
  } catch (e) {
    console.error('お知らせの保存エラー:', e);
    return NextResponse.json(
      { success: false, error: 'お知らせの保存に失敗しました。' },
      { status: 500 }
    );
  }
}


export async function PATCH(request: Request) {
  try {
    const body: Body = await request.json().catch(() => ({}));
    const id = String(body.id ?? '').trim();

    if (!id || typeof body.enabled !== 'boolean') {
      return NextResponse.json(
        { success: false, error: 'お知らせIDと公開の指定が必要です。' },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from('announcements')
      .update({ enabled: body.enabled, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) {
      console.error('お知らせの公開切り替えエラー:', error);
      return NextResponse.json(
        { success: false, error: '公開の切り替えに失敗しました。' },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { success: false, error: 'このお知らせは見つかりませんでした。' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, announcement: data });
  } catch (e) {
    console.error('お知らせの公開切り替えエラー:', e);
    return NextResponse.json(
      { success: false, error: '公開の切り替えに失敗しました。' },
      { status: 500 }
    );
  }
}

// ============================================================
// DELETE — お知らせを消す
//
//   DELETE /admin/api/announcements?id=...
//
// お知らせは他のテーブルから参照されていないので、消しても影響は無い。
// 「しばらく出したくないだけ」なら、消さずに配信をオフにする。
// ============================================================

export async function DELETE(request: Request) {
  try {
    const id = String(
      new URL(request.url).searchParams.get('id') ?? ''
    ).trim();

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'お知らせIDが指定されていません。' },
        { status: 400 }
      );
    }

    const { error } = await supabaseAdmin.from('announcements').delete().eq('id', id);

    if (error) {
      console.error('お知らせの削除エラー:', error);
      return NextResponse.json(
        { success: false, error: 'お知らせの削除に失敗しました。' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, id });
  } catch (e) {
    console.error('お知らせの削除エラー:', e);
    return NextResponse.json(
      { success: false, error: 'お知らせの削除に失敗しました。' },
      { status: 500 }
    );
  }
}
