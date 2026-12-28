import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { BUCKET } from '../_lib/bentoRules';
// 加工内容は手元の一括処理スクリプトと共通（lib/bentoImage.mjs）。
// どちらから入れても写真の見た目が揃う。
import { processBentoImage } from '@/lib/bentoImage.mjs';

// 管理画面からの弁当写真アップロード。
// スマホで撮ったままの写真（3〜5MB）を受け取り、
// 白い机を木のテーブルに置き換え・色補正・圧縮してから保存する。

const MAX_UPLOAD_BYTES = 30 * 1024 * 1024;

// next.config.ts の proxyClientMaxBodySize（30mb）とそろえること。
// あちらが小さいと、ここに届く前に本文が途中で切れる。
const TOO_LARGE_MESSAGE = '写真が大きすぎます（30MBまで）。';

export async function POST(request: Request) {
  try {
    // 本文を読む前に、送られてくる大きさで断る。
    // 上限を超えた本文は途中で切れて FormData として読めず、
    // 「失敗しました」としか言えなくなるため、先に理由の分かる文言で返す。
    const declared = Number(request.headers.get('content-length') ?? 0);
    if (declared > MAX_UPLOAD_BYTES + 1024 * 1024) {
      return NextResponse.json({ success: false, error: TOO_LARGE_MESSAGE }, { status: 400 });
    }

    let form: FormData;
    try {
      form = await request.formData();
    } catch (e) {
      console.error('写真アップロードの本文を読めませんでした:', e);
      return NextResponse.json(
        {
          success: false,
          error: `写真を受け取れませんでした。${TOO_LARGE_MESSAGE.replace('。', '')}か、通信が途中で切れた可能性があります。`,
        },
        { status: 400 }
      );
    }

    const bentoId = String(form.get('bentoId') ?? '').trim();
    const file = form.get('file');

    if (!bentoId) {
      return NextResponse.json(
        { success: false, error: '弁当が指定されていません。' },
        { status: 400 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: '写真が選択されていません。' },
        { status: 400 }
      );
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { success: false, error: TOO_LARGE_MESSAGE },
        { status: 400 }
      );
    }

    // 写真は「弁当そのもの」に付く。枠（menu_slots）には付かない。
    //
    // 以前は groupCode + slotNo を受け取り、menu_slots から弁当を逆引きしていた。
    // 管理画面の写真登録が献立の枠側にあったため。
    // いまは「登録済み弁当」の画面から弁当を直接指定して登録するので、
    // 逆引きは不要になった（枠に配置していない弁当にも写真を入れられる）。
    //
    // 同じ弁当が複数の枠に配置されていても、写真は1つ。
    // どの枠から見ても同じ写真が出るのが正しい。
    const { data: bento, error: findError } = await supabaseAdmin
      .from('bentos')
      .select('id')
      .eq('id', bentoId)
      .maybeSingle();

    if (findError) {
      console.error('弁当の検索エラー:', findError);
      return NextResponse.json(
        { success: false, error: '保存に失敗しました。' },
        { status: 500 }
      );
    }

    if (!bento) {
      return NextResponse.json(
        { success: false, error: 'この弁当は見つかりませんでした。' },
        { status: 404 }
      );
    }

    // 加工
    const original = Buffer.from(await file.arrayBuffer());
    // 画像は public/images にまとめてある（next.config.ts の outputFileTracingIncludes と同じ場所）
    const wood = await readFile(path.join(process.cwd(), 'public', 'images', 'wood.jpg'));

    let processed;
    try {
      processed = await processBentoImage(original, wood);
    } catch (e) {
      console.error('写真の加工エラー:', e);
      return NextResponse.json(
        { success: false, error: '写真を加工できませんでした。別の写真をお試しください。' },
        { status: 400 }
      );
    }

    // ファイル名に更新時刻を入れて、古い画像のキャッシュが残らないようにする。
    // 枠ではなく弁当に紐づくので、名前も弁当のIDで付ける。
    const objectPath = `bento-${bento.id}-${Date.now()}.jpg`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from(BUCKET)
      .upload(objectPath, processed.data, {
        contentType: 'image/jpeg',
        upsert: true,
      });

    if (uploadError) {
      console.error('写真のアップロードエラー:', uploadError);
      return NextResponse.json(
        { success: false, error: '写真の保存に失敗しました。ストレージの設定を確認してください。' },
        { status: 500 }
      );
    }

    const { data: publicUrl } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(objectPath);

    const { error: updateError } = await supabaseAdmin
      .from('bentos')
      .update({ image_url: publicUrl.publicUrl, updated_at: new Date().toISOString() })
      .eq('id', bento.id);

    if (updateError) {
      console.error('画像URLの保存エラー:', updateError);
      return NextResponse.json(
        { success: false, error: '写真は保存できましたが、弁当への紐付けに失敗しました。' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      imageUrl: publicUrl.publicUrl,
      // 切り抜きに失敗した場合は元の背景のままになるので、画面で知らせる
      backgroundReplaced: processed.replaced,
      // 'photo' … 背景のある写真（机を木に差し替えた）
      // 'cutout' … 背景を切り抜き済みの写真（そのまま木の上に置いた）
      imageSource: processed.source,
    });
  } catch (e) {
    console.error('写真アップロードエラー:', e);
    return NextResponse.json(
      { success: false, error: '写真の登録に失敗しました。' },
      { status: 500 }
    );
  }
}
