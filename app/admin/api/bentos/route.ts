import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import {
  MAX_SLOTS_PER_GROUP,
  MIN_SLOTS_PER_GROUP,
  readSlotsPerGroup,
} from '@/lib/slotsPerGroup';

// ============================================================
// 弁当マスタ・献立配置の管理API
//
// bentos:
//   「弁当そのもの」を管理する
//
// menu_slots:
//   「A1〜E4のどの枠に、どの弁当を置くか」を管理する
//
// /admin/* は proxy.ts の Basic認証配下
// ============================================================

const GROUPS = ['A', 'B', 'C', 'D', 'E'] as const;

// 1献立あたりの枚数は固定値ではなく設定値。lib/slotsPerGroup.ts を参照。
// （この route.ts からは GET/POST などしか export できないので、
//   共通の関数はそちらに置いてある）

// 写真の置き場。image/route.ts と同じバケットを指すこと。
const BUCKET = 'bento-images';

/**
 * この弁当が置かれている献立の枠を「A1・C3」の形で返す。
 * どこにも置かれていなければ空文字。
 *
 * 削除（DELETE）と廃止（PATCH で is_available:false）の両方で使う。
 * どちらも「枠に置いたまま実行すると、生徒のお品書きから
 * 黙って1品消える」という同じ事故につながるため。
 */
async function assignedSlotLabel(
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
    label: (data ?? [])
      .map((row) => `${row.group_code}${row.slot_no}`)
      .join('・'),
    error: false,
  };
}

/**
 * 公開URLから、バケット内のファイル名を取り出す。
 *
 * 保存してあるのは
 *   https://xxxx.supabase.co/storage/v1/object/public/bento-images/bento-<id>-<時刻>.jpg
 * という形の公開URL。消すにはバケット内のパス（最後の bento-....jpg）が要る。
 *
 * 03_seed.sql で入れた古い弁当は '/images/a1.jpg' のような
 * public/ 直下の静的ファイルを指している。これはリポジトリの一部なので消さない。
 * バケット名が含まれないURLは null を返して、消す対象から外す。
 */
function storageObjectPath(imageUrl: string | null): string | null {
  if (!imageUrl) return null;

  const marker = `/${BUCKET}/`;
  const at = imageUrl.indexOf(marker);

  if (at < 0) return null;

  const path = imageUrl.slice(at + marker.length).split('?')[0];

  return path || null;
}

type BentoRow = {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
  is_available: boolean;
};

type MenuSlotRow = {
  id: string;
  group_code: string;
  slot_no: number;
  bento_id: string;
  bento: BentoRow | null;
};

// ============================================================
// GET
// A〜E × 4枠の現在の献立配置 + 登録済み弁当一覧を取得
// ============================================================

export async function GET() {
  try {
    // ----------------------------------------------------------
    // ① 献立配置を取得
    // ----------------------------------------------------------

    const { data: menuData, error: menuError } =
      await supabaseAdmin
        .from('menu_slots')
        .select(`
          id,
          group_code,
          slot_no,
          bento_id,
          bento:bentos (
            id,
            name,
            price,
            image_url,
            is_available
          )
        `)
        .order('group_code', { ascending: true })
        .order('slot_no', { ascending: true });

    if (menuError) {
      console.error('献立配置の取得エラー:', menuError);

      return NextResponse.json(
        {
          success: false,
          error: '献立配置の取得に失敗しました。',
        },
        { status: 500 }
      );
    }

    // ----------------------------------------------------------
    // ② 登録済み弁当を取得
    // ----------------------------------------------------------

    const { data: bentoData, error: bentoError } =
      await supabaseAdmin
        .from('bentos')
        .select(`
          id,
          name,
          price,
          image_url,
          is_available
        `)
        .order('name', { ascending: true });

    if (bentoError) {
      console.error('弁当マスタの取得エラー:', bentoError);

      return NextResponse.json(
        {
          success: false,
          error: '弁当マスタの取得に失敗しました。',
        },
        { status: 500 }
      );
    }

    const rows =
      (menuData ?? []) as unknown as MenuSlotRow[];

    const bentos =
      (bentoData ?? []) as BentoRow[];

    // ----------------------------------------------------------
    // ③ 「A〜E × いまの枚数」の枠を必ず返す
    //
    // 画面はここで返した数だけ枠を描く。
    // 枚数を減らしたとき、menu_slots に古い行（例：枚数4なのに A5）が
    // 残っていると、管理画面には出ないのに生徒のお品書きには出る、
    // という食い違いが起きる。
    // 減らすときにその行を消すのは slot-count/route.ts の役目。
    // ----------------------------------------------------------

    const slotsPerGroup = await readSlotsPerGroup();

    const slotNumbers = Array.from(
      { length: slotsPerGroup },
      (_, i) => i + 1
    );

    const bySlot = new Map(
      rows.map((row) => [
        `${row.group_code}${row.slot_no}`,
        row,
      ])
    );

    const slots = GROUPS.flatMap((group) =>
      slotNumbers.map((slot) => {
        const row = bySlot.get(
          `${group}${slot}`
        );

        const bento = row?.bento ?? null;

        return {
          groupCode: group,
          slotNo: slot,

          // menu_slots側のID
          menuSlotId: row?.id ?? null,

          // 実際の弁当のID
          bentoId: bento?.id ?? null,

          name: bento?.name ?? '',
          price: bento?.price ?? 400,
          imageUrl: bento?.image_url ?? null,
          isAvailable:
            bento?.is_available ?? false,

          assigned: Boolean(row?.bento_id),
        };
      })
    );

    return NextResponse.json({
      success: true,
      slotsPerGroup,
      minSlotsPerGroup: MIN_SLOTS_PER_GROUP,
      maxSlotsPerGroup: MAX_SLOTS_PER_GROUP,
      slots,
      bentos,
    });
  } catch (e) {
    console.error('弁当情報の取得エラー:', e);

    return NextResponse.json(
      {
        success: false,
        error: '弁当情報の取得に失敗しました。',
      },
      { status: 500 }
    );
  }
}

// ============================================================
// POST
// 新しい弁当を登録する
//
// body:
// {
//   name: "新しい弁当",
//   price: 400,
//   isAvailable: true
// }
// ============================================================

export async function POST(request: Request) {
  try {
    const body =
      await request.json().catch(() => ({}));

    const name = String(
      body.name ?? ''
    ).trim();

    const rawPrice = Number(
      body.price ?? 400
    );

    const isAvailable =
      body.isAvailable === undefined
        ? true
        : Boolean(body.isAvailable);

    // ----------------------------------------------------------
    // 入力チェック
    // ----------------------------------------------------------

    if (!name) {
      return NextResponse.json(
        {
          success: false,
          error: 'お弁当の名前を入力してください。',
        },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(rawPrice) ||
      rawPrice < 0
    ) {
      return NextResponse.json(
        {
          success: false,
          error: '値段を正しく入力してください。',
        },
        { status: 400 }
      );
    }

    const price = Math.floor(rawPrice);

    // ----------------------------------------------------------
    // 新規弁当を作成
    // ----------------------------------------------------------

    const { data, error } =
      await supabaseAdmin
        .from('bentos')
        .insert({
          name,
          price,
          is_available: isAvailable,
        })
        .select(`
          id,
          name,
          price,
          image_url,
          is_available
        `)
        .single();

    if (error) {
      console.error(
        '弁当の新規登録エラー:',
        error
      );

      return NextResponse.json(
        {
          success: false,
          error: '弁当の登録に失敗しました。',
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      bento: data,
    });
  } catch (e) {
    console.error(
      '弁当の新規登録エラー:',
      e
    );

    return NextResponse.json(
      {
        success: false,
        error: '弁当の登録に失敗しました。',
      },
      { status: 500 }
    );
  }
}

// ============================================================
// DELETE
// 登録済みの弁当を消す
//
//   DELETE /admin/api/bentos?bentoId=...
//
// 【消せない場合がある】
//
// 弁当は2か所から参照されている。
//
//   menu_slots.bento_id … A1〜E4のどの枠に置いてあるか
//   orders.bento_id     … 誰がいつ注文したか（過去のぶんも残っている）
//
// どちらも「消していいもの」ではないので、参照が残っていたら
// 消さずに 409 を返し、何が残っているかを画面に出す。
//
// とくに orders は要注意。01_schema.sql の時点では
// orders.bento_id が on delete cascade なので、
// ここで確認せずに弁当を消すと**過去の注文が黙って一緒に消える**。
// 16_orders_fk_restrict.sql を流せばDB側でも止まるが、
// 流す前でも事故らないよう、まずこのAPIで止める。
// ============================================================

export async function DELETE(request: Request) {
  try {
    const bentoId = String(
      new URL(request.url).searchParams.get('bentoId') ?? ''
    ).trim();

    if (!bentoId) {
      return NextResponse.json(
        {
          success: false,
          error: '弁当IDが指定されていません。',
        },
        { status: 400 }
      );
    }

    // ----------------------------------------------------------
    // 対象を取る
    // ----------------------------------------------------------

    const {
      data: bento,
      error: findError,
    } = await supabaseAdmin
      .from('bentos')
      .select('id, name, image_url')
      .eq('id', bentoId)
      .maybeSingle();

    if (findError) {
      console.error('弁当の検索エラー:', findError);

      return NextResponse.json(
        {
          success: false,
          error: '弁当の確認に失敗しました。',
        },
        { status: 500 }
      );
    }

    if (!bento) {
      return NextResponse.json(
        {
          success: false,
          error: '指定された弁当が存在しません。',
        },
        { status: 404 }
      );
    }

    // ----------------------------------------------------------
    // ① 献立の枠に置かれていないか
    // ----------------------------------------------------------

    const used = await assignedSlotLabel(bentoId);

    if (used.error) {
      return NextResponse.json(
        {
          success: false,
          error: '献立配置の確認に失敗しました。',
        },
        { status: 500 }
      );
    }

    if (used.label) {
      return NextResponse.json(
        {
          success: false,
          // 断った理由。画面の［廃止＆削除］が、廃止に切り替えるかどうかの判断に使う
          reason: 'slot',
          error:
            `この弁当は献立 ${used.label} に置かれているので消せません。` +
            '「献立の組み合わせ」で別の弁当に変えてから、もう一度お試しください。',
        },
        { status: 409 }
      );
    }

    // ----------------------------------------------------------
    // ② 注文が残っていないか
    //
    // 過去の注文も含めて数える。売った記録は消せない。
    // ----------------------------------------------------------

    const {
      count: orderCount,
      error: orderError,
    } = await supabaseAdmin
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('bento_id', bentoId);

    if (orderError) {
      console.error('注文の確認エラー:', orderError);

      return NextResponse.json(
        {
          success: false,
          error: '注文の確認に失敗しました。',
        },
        { status: 500 }
      );
    }

    if ((orderCount ?? 0) > 0) {
      return NextResponse.json(
        {
          success: false,
          // 注文の記録がある。画面の［廃止＆削除］は、この場合に廃止へ切り替える
          reason: 'orders',
          error:
            `この弁当には注文が ${orderCount} 件あるので消せません。` +
            '消すと、その注文が「何の弁当だったか」まで分からなくなります。' +
            'もう売らない弁当なら「廃止にする」を使ってください。一覧から片付きます。',
        },
        { status: 409 }
      );
    }

    // ----------------------------------------------------------
    // ③ 写真を消す
    //
    // ここで失敗しても弁当の削除は続ける。
    // 参照されなくなったファイルが残るだけで、実害が無いため。
    // （逆に、弁当だけ残して写真を消すと画面が壊れる）
    // ----------------------------------------------------------

    const objectPath = storageObjectPath(bento.image_url);

    if (objectPath) {
      const { error: removeError } = await supabaseAdmin.storage
        .from(BUCKET)
        .remove([objectPath]);

      if (removeError) {
        console.error('写真の削除エラー:', removeError);
      }
    }

    // ----------------------------------------------------------
    // ④ 弁当を消す
    // ----------------------------------------------------------

    const { error: deleteError } = await supabaseAdmin
      .from('bentos')
      .delete()
      .eq('id', bentoId);

    if (deleteError) {
      console.error('弁当の削除エラー:', deleteError);

      return NextResponse.json(
        {
          success: false,
          error: '弁当の削除に失敗しました。',
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      bentoId,
      name: bento.name,
    });
  } catch (e) {
    console.error('弁当の削除エラー:', e);

    return NextResponse.json(
      {
        success: false,
        error: '弁当の削除に失敗しました。',
      },
      { status: 500 }
    );
  }
}

// ============================================================
// PUT
// A1〜E4の枠に弁当を割り当てる
//
// body:
// {
//   groupCode: "A",
//   slotNo: 1,
//   bentoId: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
// }
// ============================================================

export async function PUT(request: Request) {
  try {
    const body =
      await request.json().catch(() => ({}));

    const groupCode = String(
      body.groupCode ?? ''
    )
      .trim()
      .toUpperCase();

    const slotNo = Number(
      body.slotNo
    );

    const bentoId = String(
      body.bentoId ?? ''
    ).trim();

    // ----------------------------------------------------------
    // 入力チェック
    // ----------------------------------------------------------

    if (
      !GROUPS.includes(
        groupCode as (typeof GROUPS)[number]
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            'グループは A〜E で指定してください。',
        },
        { status: 400 }
      );
    }

    // 上限は固定の4ではなく、いまの設定値。
    // 設定より大きい枠に保存できてしまうと、管理画面に出ない配置が
    // 生徒のお品書きにだけ現れる。
    const slotsPerGroup =
      await readSlotsPerGroup();

    if (
      !Number.isInteger(slotNo) ||
      slotNo < 1 ||
      slotNo > slotsPerGroup
    ) {
      return NextResponse.json(
        {
          success: false,
          error: `枠は 1〜${slotsPerGroup} で指定してください。`,
        },
        { status: 400 }
      );
    }

    if (!bentoId) {
      return NextResponse.json(
        {
          success: false,
          error: '弁当を指定してください。',
        },
        { status: 400 }
      );
    }

    // ----------------------------------------------------------
    // 弁当が存在するか確認
    // ----------------------------------------------------------

    const {
      data: bento,
      error: bentoError,
    } = await supabaseAdmin
      .from('bentos')
      .select('id')
      .eq('id', bentoId)
      .maybeSingle();

    if (bentoError) {
      console.error(
        '弁当の検索エラー:',
        bentoError
      );

      return NextResponse.json(
        {
          success: false,
          error: '弁当の確認に失敗しました。',
        },
        { status: 500 }
      );
    }

    if (!bento) {
      return NextResponse.json(
        {
          success: false,
          error:
            '指定された弁当が存在しません。',
        },
        { status: 400 }
      );
    }

    // ----------------------------------------------------------
    // 既存の配置を確認
    // ----------------------------------------------------------

    const {
      data: existing,
      error: findError,
    } = await supabaseAdmin
      .from('menu_slots')
      .select('id')
      .eq('group_code', groupCode)
      .eq('slot_no', slotNo)
      .maybeSingle();

    if (findError) {
      console.error(
        '献立配置の検索エラー:',
        findError
      );

      return NextResponse.json(
        {
          success: false,
          error:
            '献立配置の検索に失敗しました。',
        },
        { status: 500 }
      );
    }

    // ----------------------------------------------------------
    // 既存なら更新
    // ----------------------------------------------------------

    if (existing) {
      const { error } =
        await supabaseAdmin
          .from('menu_slots')
          .update({
            bento_id: bentoId,
            updated_at:
              new Date().toISOString(),
          })
          .eq('id', existing.id);

      if (error) {
        console.error(
          '献立配置の更新エラー:',
          error
        );

        return NextResponse.json(
          {
            success: false,
            error:
              '献立配置の更新に失敗しました。',
          },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        menuSlotId: existing.id,
        bentoId,
      });
    }

    // ----------------------------------------------------------
    // なければ新規作成
    // ----------------------------------------------------------

    const {
      data: created,
      error: insertError,
    } = await supabaseAdmin
      .from('menu_slots')
      .insert({
        group_code: groupCode,
        slot_no: slotNo,
        bento_id: bentoId,
      })
      .select('id')
      .single();

    if (insertError) {
      console.error(
        '献立配置の作成エラー:',
        insertError
      );

      return NextResponse.json(
        {
          success: false,
          error:
            '献立配置の作成に失敗しました。',
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      menuSlotId: created.id,
      bentoId,
    });
  } catch (e) {
    console.error(
      '献立配置の保存エラー:',
      e
    );

    return NextResponse.json(
      {
        success: false,
        error:
          '献立配置の保存に失敗しました。',
      },
      { status: 500 }
    );
  }
}

// ============================================================
// PATCH
// 登録済み弁当そのものを編集する
//
// body:
// {
//   bentoId: "...",
//   name: "新しい名前",
//   price: 450,
//   isAvailable: true
// }
//
// name / price / isAvailable は必要なものだけ送ってOK
// ============================================================

export async function PATCH(request: Request) {
  try {
    const body =
      await request.json().catch(() => ({}));

    const bentoId = String(
      body.bentoId ?? ''
    ).trim();

    if (!bentoId) {
      return NextResponse.json(
        {
          success: false,
          error: '弁当IDが指定されていません。',
        },
        { status: 400 }
      );
    }

    // ----------------------------------------------------------
    // 更新対象を作る
    // ----------------------------------------------------------

    const payload: {
      name?: string;
      price?: number;
      is_available?: boolean;
      updated_at: string;
    } = {
      updated_at:
        new Date().toISOString(),
    };

    if (body.name !== undefined) {
      const name = String(
        body.name
      ).trim();

      if (!name) {
        return NextResponse.json(
          {
            success: false,
            error:
              'お弁当の名前を入力してください。',
          },
          { status: 400 }
        );
      }

      payload.name = name;
    }

    if (body.price !== undefined) {
      const rawPrice = Number(
        body.price
      );

      if (
        !Number.isFinite(rawPrice) ||
        rawPrice < 0
      ) {
        return NextResponse.json(
          {
            success: false,
            error:
              '値段を正しく入力してください。',
          },
          { status: 400 }
        );
      }

      payload.price =
        Math.floor(rawPrice);
    }

    // 廃止（is_available:false）は専用のDB関数（retire_bento）に任せる。
    //
    //   ・献立の枠（menu_slots）に置かれていれば、今まで通り止める
    //   ・締切（受取日前日13:20）を過ぎた予約はそのまま残す
    //     （生徒はもう自分で変更できないので、実際に渡す弁当が変わっても
    //     予約記録は変えない。受け渡し時の運用に任せる）
    //   ・締切前の予約は、生徒がまだ選び直せるので一括キャンセルする。
    //     件数を確認してから消したいので、まず confirmCancelOrders 無しで
    //     呼んでもらい、対象があれば消さずに件数だけ返す（sql/26参照）。
    //
    // 提供を戻す（isAvailable:true）ときは対象外。今まで通り単純な更新でよい。
    if (body.isAvailable === false) {
      const { data: retireResult, error: retireError } =
        await supabaseAdmin.rpc('retire_bento', {
          p_bento_id: bentoId,
          p_confirm_cancel: Boolean(body.confirmCancelOrders),
        });

      if (retireError) {
        console.error('弁当の廃止エラー:', retireError);
        return NextResponse.json(
          { success: false, error: retireError.message || '廃止処理に失敗しました。' },
          { status: 409 }
        );
      }

      if (retireResult?.needsConfirmation) {
        return NextResponse.json(
          {
            success: false,
            needsConfirmation: true,
            cancellableCount: retireResult.cancellableCount,
            lockedCount: retireResult.lockedCount,
            error:
              `締切前の予約が ${retireResult.cancellableCount} 件あります。` +
              '廃止にすると、これらは一括でキャンセルされます' +
              (retireResult.lockedCount > 0
                ? `（締切を過ぎた ${retireResult.lockedCount} 件はそのまま残ります）。`
                : '。') +
              'よろしければもう一度実行してください。',
          },
          { status: 409 }
        );
      }
    } else if (body.isAvailable !== undefined) {
      payload.is_available = Boolean(body.isAvailable);
    }

    // ----------------------------------------------------------
    // 弁当を更新
    // ----------------------------------------------------------

    const {
      data,
      error,
    } = await supabaseAdmin
      .from('bentos')
      .update(payload)
      .eq('id', bentoId)
      .select(`
        id,
        name,
        price,
        image_url,
        is_available
      `)
      .maybeSingle();

    if (error) {
      console.error(
        '弁当マスタ更新エラー:',
        error
      );

      return NextResponse.json(
        {
          success: false,
          error:
            '弁当の更新に失敗しました。',
        },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        {
          success: false,
          error:
            '指定された弁当が存在しません。',
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      bento: data,
    });
  } catch (e) {
    console.error(
      '弁当マスタ更新エラー:',
      e
    );

    return NextResponse.json(
      {
        success: false,
        error:
          '弁当の更新に失敗しました。',
      },
      { status: 500 }
    );
  }
}
