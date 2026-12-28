import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { BENTO_COLUMNS, BUCKET, parsePrice, storageObjectPath } from './bentoRules';
import { assignedSlotLabel } from './menuSlots';
import { fail, ok } from './respond';

// 弁当マスタ（bentos）：「弁当そのもの」の登録・編集・削除

/**
 * POST：新しい弁当を登録する。
 *
 *   body: { name: "新しい弁当", price: 400, isAvailable: true }
 */
export async function createBento(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));

    const name = String(body.name ?? '').trim();
    const price = parsePrice(body.price ?? 400);
    const isAvailable = body.isAvailable === undefined ? true : Boolean(body.isAvailable);

    if (!name) {
      return fail('お弁当の名前を入力してください。', 400);
    }

    if (price === null) {
      return fail('値段を正しく入力してください。', 400);
    }

    const { data, error } = await supabaseAdmin
      .from('bentos')
      .insert({ name, price, is_available: isAvailable })
      .select(BENTO_COLUMNS)
      .single();

    if (error) {
      console.error('弁当の新規登録エラー:', error);
      return fail('弁当の登録に失敗しました。', 500);
    }

    return ok({ bento: data });
  } catch (e) {
    console.error('弁当の新規登録エラー:', e);
    return fail('弁当の登録に失敗しました。', 500);
  }
}

/**
 * PATCH：登録済みの弁当を編集する。
 *
 *   body: { bentoId: "...", name: "新しい名前", price: 450, isAvailable: true }
 *
 * name / price / isAvailable は、変えるものだけ送ればよい。
 */
export async function updateBento(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));

    const bentoId = String(body.bentoId ?? '').trim();

    if (!bentoId) {
      return fail('弁当IDが指定されていません。', 400);
    }

    const payload: {
      name?: string;
      price?: number;
      is_available?: boolean;
      updated_at: string;
    } = { updated_at: new Date().toISOString() };

    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (!name) return fail('お弁当の名前を入力してください。', 400);
      payload.name = name;
    }

    if (body.price !== undefined) {
      const price = parsePrice(body.price);
      if (price === null) return fail('値段を正しく入力してください。', 400);
      payload.price = price;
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
      const { data: retireResult, error: retireError } = await supabaseAdmin.rpc('retire_bento', {
        p_bento_id: bentoId,
        p_confirm_cancel: Boolean(body.confirmCancelOrders),
      });

      if (retireError) {
        console.error('弁当の廃止エラー:', retireError);
        return fail(retireError.message || '廃止処理に失敗しました。', 409);
      }

      if (retireResult?.needsConfirmation) {
        const { cancellableCount, lockedCount } = retireResult;
        return fail(
          `締切前の予約が ${cancellableCount} 件あります。` +
            '廃止にすると、これらは一括でキャンセルされます' +
            (lockedCount > 0 ? `（締切を過ぎた ${lockedCount} 件はそのまま残ります）。` : '。') +
            'よろしければもう一度実行してください。',
          409,
          { needsConfirmation: true, cancellableCount, lockedCount }
        );
      }
    } else if (body.isAvailable !== undefined) {
      payload.is_available = Boolean(body.isAvailable);
    }

    const { data, error } = await supabaseAdmin
      .from('bentos')
      .update(payload)
      .eq('id', bentoId)
      .select(BENTO_COLUMNS)
      .maybeSingle();

    if (error) {
      console.error('弁当マスタ更新エラー:', error);
      return fail('弁当の更新に失敗しました。', 500);
    }

    if (!data) {
      return fail('指定された弁当が存在しません。', 404);
    }

    return ok({ bento: data });
  } catch (e) {
    console.error('弁当マスタ更新エラー:', e);
    return fail('弁当の更新に失敗しました。', 500);
  }
}

/**
 * DELETE：登録済みの弁当を消す。
 *
 *   DELETE /admin/api/bentos?bentoId=...
 *
 * 【消せない場合がある】
 *
 * 弁当は2か所から参照されている。
 *
 *   menu_slots.bento_id … A1〜E4のどの枠に置いてあるか
 *   orders.bento_id     … 誰がいつ注文したか（過去のぶんも残っている）
 *
 * どちらも「消していいもの」ではないので、参照が残っていたら
 * 消さずに 409 を返し、何が残っているかを画面に出す。
 *
 * とくに orders は要注意。01_schema.sql の時点では
 * orders.bento_id が on delete cascade なので、
 * ここで確認せずに弁当を消すと**過去の注文が黙って一緒に消える**。
 * 16_orders_fk_restrict.sql を流せばDB側でも止まるが、
 * 流す前でも事故らないよう、まずこのAPIで止める。
 */
export async function deleteBento(request: Request) {
  try {
    const bentoId = String(new URL(request.url).searchParams.get('bentoId') ?? '').trim();

    if (!bentoId) {
      return fail('弁当IDが指定されていません。', 400);
    }

    const { data: bento, error: findError } = await supabaseAdmin
      .from('bentos')
      .select('id, name, image_url')
      .eq('id', bentoId)
      .maybeSingle();

    if (findError) {
      console.error('弁当の検索エラー:', findError);
      return fail('弁当の確認に失敗しました。', 500);
    }

    if (!bento) {
      return fail('指定された弁当が存在しません。', 404);
    }

    // ① 献立の枠に置かれていないか
    const used = await assignedSlotLabel(bentoId);

    if (used.error) {
      return fail('献立配置の確認に失敗しました。', 500);
    }

    if (used.label) {
      return fail(
        `この弁当は献立 ${used.label} に置かれているので消せません。` +
          '「献立の組み合わせ」で別の弁当に変えてから、もう一度お試しください。',
        409,
        // 断った理由。画面の［廃止＆削除］が、廃止に切り替えるかどうかの判断に使う
        { reason: 'slot' }
      );
    }

    // ② 注文が残っていないか。過去の注文も含めて数える。売った記録は消せない
    const { count: orderCount, error: orderError } = await supabaseAdmin
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('bento_id', bentoId);

    if (orderError) {
      console.error('注文の確認エラー:', orderError);
      return fail('注文の確認に失敗しました。', 500);
    }

    if ((orderCount ?? 0) > 0) {
      return fail(
        `この弁当には注文が ${orderCount} 件あるので消せません。` +
          '消すと、その注文が「何の弁当だったか」まで分からなくなります。' +
          'もう売らない弁当なら「廃止にする」を使ってください。一覧から片付きます。',
        409,
        // 注文の記録がある。画面の［廃止＆削除］は、この場合に廃止へ切り替える
        { reason: 'orders' }
      );
    }

    // ③ 写真を消す。
    // ここで失敗しても弁当の削除は続ける。参照されなくなったファイルが残るだけで、
    // 実害が無いため（逆に、弁当だけ残して写真を消すと画面が壊れる）
    const objectPath = storageObjectPath(bento.image_url);

    if (objectPath) {
      const { error: removeError } = await supabaseAdmin.storage.from(BUCKET).remove([objectPath]);
      if (removeError) console.error('写真の削除エラー:', removeError);
    }

    // ④ 弁当を消す
    const { error: deleteError } = await supabaseAdmin.from('bentos').delete().eq('id', bentoId);

    if (deleteError) {
      console.error('弁当の削除エラー:', deleteError);
      return fail('弁当の削除に失敗しました。', 500);
    }

    return ok({ bentoId, name: bento.name });
  } catch (e) {
    console.error('弁当の削除エラー:', e);
    return fail('弁当の削除に失敗しました。', 500);
  }
}
