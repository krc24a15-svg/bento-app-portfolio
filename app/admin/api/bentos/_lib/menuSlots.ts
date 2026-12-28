import { supabaseAdmin } from '@/lib/supabaseAdmin';
import {
  MAX_SLOTS_PER_GROUP,
  MIN_SLOTS_PER_GROUP,
  readSlotsPerGroup,
} from '@/lib/slotsPerGroup';
import { BENTO_COLUMNS, GROUPS, isGroupCode, type BentoRow } from './bentoRules';
import { fail, ok } from './respond';

// 献立の枠（menu_slots）：「A1〜E4 のどの枠に、どの弁当を置くか」

type MenuSlotRow = {
  id: string;
  group_code: string;
  slot_no: number;
  bento_id: string;
  bento: BentoRow | null;
};

/**
 * この弁当が置かれている献立の枠を「A1・C3」の形で返す。
 * どこにも置かれていなければ空文字。
 *
 * 削除（DELETE）と廃止（PATCH で is_available:false）の両方で使う。
 * どちらも「枠に置いたまま実行すると、生徒のお品書きから
 * 黙って1品消える」という同じ事故につながるため。
 */
export async function assignedSlotLabel(
  bentoId: string
): Promise<{ label: string; error: boolean }> {
  const { data, error } = await supabaseAdmin
    .from('menu_slots')
    .select('group_code, slot_no')
    .eq('bento_id', bentoId)
    .order('group_code', { ascending: true })
    .order('slot_no', { ascending: true });

  if (error) {
    console.error('献立配置の確認エラー:', error);
    return { label: '', error: true };
  }

  return {
    label: (data ?? []).map((row) => `${row.group_code}${row.slot_no}`).join('・'),
    error: false,
  };
}

/** GET：A〜E × いまの枚数の献立配置と、登録済みの弁当の一覧 */
export async function listMenu() {
  try {
    const { data: menuData, error: menuError } = await supabaseAdmin
      .from('menu_slots')
      .select(`id, group_code, slot_no, bento_id, bento:bentos ( ${BENTO_COLUMNS} )`)
      .order('group_code', { ascending: true })
      .order('slot_no', { ascending: true });

    if (menuError) {
      console.error('献立配置の取得エラー:', menuError);
      return fail('献立配置の取得に失敗しました。', 500);
    }

    const { data: bentoData, error: bentoError } = await supabaseAdmin
      .from('bentos')
      .select(BENTO_COLUMNS)
      .order('name', { ascending: true });

    if (bentoError) {
      console.error('弁当マスタの取得エラー:', bentoError);
      return fail('弁当マスタの取得に失敗しました。', 500);
    }

    const rows = (menuData ?? []) as unknown as MenuSlotRow[];
    const bentos = (bentoData ?? []) as BentoRow[];

    // 「A〜E × いまの枚数」の枠を必ず返す。
    //
    // 画面はここで返した数だけ枠を描く。
    // 枚数を減らしたとき、menu_slots に古い行（例：枚数4なのに A5）が
    // 残っていると、管理画面には出ないのに生徒のお品書きには出る、
    // という食い違いが起きる。
    // 減らすときにその行を消すのは slot-count/route.ts の役目。
    const slotsPerGroup = await readSlotsPerGroup();
    const slotNumbers = Array.from({ length: slotsPerGroup }, (_, i) => i + 1);
    const bySlot = new Map(rows.map((row) => [`${row.group_code}${row.slot_no}`, row]));

    const slots = GROUPS.flatMap((group) =>
      slotNumbers.map((slot) => {
        const row = bySlot.get(`${group}${slot}`);
        const bento = row?.bento ?? null;

        return {
          groupCode: group,
          slotNo: slot,
          // menu_slots 側のID
          menuSlotId: row?.id ?? null,
          // 実際の弁当のID
          bentoId: bento?.id ?? null,
          name: bento?.name ?? '',
          price: bento?.price ?? 400,
          imageUrl: bento?.image_url ?? null,
          isAvailable: bento?.is_available ?? false,
          assigned: Boolean(row?.bento_id),
        };
      })
    );

    return ok({
      slotsPerGroup,
      minSlotsPerGroup: MIN_SLOTS_PER_GROUP,
      maxSlotsPerGroup: MAX_SLOTS_PER_GROUP,
      slots,
      bentos,
    });
  } catch (e) {
    console.error('弁当情報の取得エラー:', e);
    return fail('弁当情報の取得に失敗しました。', 500);
  }
}

/**
 * PUT：枠に弁当を置く。
 *
 *   body: { groupCode: "A", slotNo: 1, bentoId: "..." }
 *
 * その枠に行があれば差し替え、無ければ作る。
 */
export async function assignSlot(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));

    const groupCode = String(body.groupCode ?? '').trim().toUpperCase();
    const slotNo = Number(body.slotNo);
    const bentoId = String(body.bentoId ?? '').trim();

    if (!isGroupCode(groupCode)) {
      return fail('グループは A〜E で指定してください。', 400);
    }

    // 上限は固定の4ではなく、いまの設定値。
    // 設定より大きい枠に保存できてしまうと、管理画面に出ない配置が
    // 生徒のお品書きにだけ現れる。
    const slotsPerGroup = await readSlotsPerGroup();

    if (!Number.isInteger(slotNo) || slotNo < 1 || slotNo > slotsPerGroup) {
      return fail(`枠は 1〜${slotsPerGroup} で指定してください。`, 400);
    }

    if (!bentoId) {
      return fail('弁当を指定してください。', 400);
    }

    const { data: bento, error: bentoError } = await supabaseAdmin
      .from('bentos')
      .select('id')
      .eq('id', bentoId)
      .maybeSingle();

    if (bentoError) {
      console.error('弁当の検索エラー:', bentoError);
      return fail('弁当の確認に失敗しました。', 500);
    }

    if (!bento) {
      return fail('指定された弁当が存在しません。', 400);
    }

    const { data: existing, error: findError } = await supabaseAdmin
      .from('menu_slots')
      .select('id')
      .eq('group_code', groupCode)
      .eq('slot_no', slotNo)
      .maybeSingle();

    if (findError) {
      console.error('献立配置の検索エラー:', findError);
      return fail('献立配置の検索に失敗しました。', 500);
    }

    // その枠に行があれば差し替える
    if (existing) {
      const { error } = await supabaseAdmin
        .from('menu_slots')
        .update({ bento_id: bentoId, updated_at: new Date().toISOString() })
        .eq('id', existing.id);

      if (error) {
        console.error('献立配置の更新エラー:', error);
        return fail('献立配置の更新に失敗しました。', 500);
      }

      return ok({ menuSlotId: existing.id, bentoId });
    }

    // 無ければ作る
    const { data: created, error: insertError } = await supabaseAdmin
      .from('menu_slots')
      .insert({ group_code: groupCode, slot_no: slotNo, bento_id: bentoId })
      .select('id')
      .single();

    if (insertError) {
      console.error('献立配置の作成エラー:', insertError);
      return fail('献立配置の作成に失敗しました。', 500);
    }

    return ok({ menuSlotId: created.id, bentoId });
  } catch (e) {
    console.error('献立配置の保存エラー:', e);
    return fail('献立配置の保存に失敗しました。', 500);
  }
}
