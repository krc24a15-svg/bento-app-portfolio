import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import {
  MAX_SLOTS_PER_GROUP,
  MIN_SLOTS_PER_GROUP,
  SLOTS_KEY,
  clampSlots,
  readSlotsPerGroup,
} from '@/lib/slotsPerGroup';

// ============================================================
// 1つの献立に出す弁当の枚数
//
//   PUT /admin/api/bentos/slot-count   { "count": 5 }
//
// 枚数は A〜E で共通。
//
// /admin/* は proxy.ts の Basic認証配下
// ============================================================

export async function PUT(request: Request) {
  try {
    const body =
      await request.json().catch(() => ({}));

    const count = Number(body.count);

    // ----------------------------------------------------------
    // 入力チェック
    //
    // clampSlots は範囲外を黙って丸めるので、保存前にここで弾く。
    // 「6を入れたのに5で保存された」を起こさないため。
    // ----------------------------------------------------------

    if (
      !Number.isInteger(count) ||
      count < MIN_SLOTS_PER_GROUP ||
      count > MAX_SLOTS_PER_GROUP
    ) {
      return NextResponse.json(
        {
          success: false,
          error: `枚数は ${MIN_SLOTS_PER_GROUP}〜${MAX_SLOTS_PER_GROUP} で指定してください。`,
        },
        { status: 400 }
      );
    }

    const before = await readSlotsPerGroup();

    // ----------------------------------------------------------
    // 減らす場合は、はみ出す配置を先に消す
    //
    // 生徒のお品書き（app/menu/_lib/menu.ts）は menu_slots の行を
    // そのまま読む。枚数の設定は見ていない。
    // なので枚数を 5 → 4 に減らしても、A5 の行が残っていれば
    // **生徒には5品出たままになる。**
    // 管理画面には4枠しか出ないので、気づく手段が無い。
    //
    // 「設定を変えたのに表示が変わらない」を作らないよう、ここで消す。
    // 消えるのは配置（menu_slots の行）だけで、弁当そのものは残る。
    // ----------------------------------------------------------

    let removed = 0;

    if (count < before) {
      const { data, error } = await supabaseAdmin
        .from('menu_slots')
        .delete()
        .gt('slot_no', count)
        .select('id');

      if (error) {
        console.error('はみ出した配置の削除エラー:', error);

        return NextResponse.json(
          {
            success: false,
            error:
              '枠を減らす処理に失敗しました。枚数は変えていません。',
          },
          { status: 500 }
        );
      }

      removed = (data ?? []).length;
    }

    // ----------------------------------------------------------
    // 枚数を保存
    // ----------------------------------------------------------

    const { error: saveError } = await supabaseAdmin
      .from('system_settings')
      .upsert(
        {
          key: SLOTS_KEY,
          value: count,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' }
      );

    if (saveError) {
      console.error('枚数設定の保存エラー:', saveError);

      return NextResponse.json(
        {
          success: false,
          error:
            '枚数の保存に失敗しました。' +
            'sql/18_slots_per_group.sql を実行済みか確認してください。',
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      slotsPerGroup: clampSlots(count),
      // 減らしたときに外した配置の数。画面で知らせる。
      removed,
    });
  } catch (e) {
    console.error('枚数設定の保存エラー:', e);

    return NextResponse.json(
      {
        success: false,
        error: '枚数の保存に失敗しました。',
      },
      { status: 500 }
    );
  }
}
