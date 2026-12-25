import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import {
  formatDeadline,
  formatPickupDate,
  generateUpcomingSchedules,
  getTodayIsoInJst,
  isOrderable,
} from '@/utils/schedule';
import { BUILDINGS } from '@/app/confirm/_lib/constants';
import { isBuildingOpenOn } from '@/app/confirm/_lib/buildingRules';
import {
  checkName,
  checkPhone,
  checkStudent,
  normalizeName,
  normalizePhone,
} from '@/lib/userInput';
import { isValidDepartmentCode, isValidGradeAndClass } from '@/lib/departmentData';
import { PHONE_BLOCKED_MESSAGE, phoneLookupBlockedFor, recordPhoneMiss } from '@/lib/rateLimit';

/**
 * 電話番号の総当たりを止めている最中なら、断る返事を返す（lib/rateLimit.ts）。
 * 照会・変更・キャンセルの入口で使う。
 */
function tooManyMisses(request: Request): NextResponse | null {
  const retryAfter = phoneLookupBlockedFor(request.headers);
  if (retryAfter === null) return null;

  return NextResponse.json(
    { success: false, error: PHONE_BLOCKED_MESSAGE },
    { status: 429, headers: { 'Retry-After': String(retryAfter) } }
  );
}

function recordMiss(request: Request, what: string) {
  recordPhoneMiss(request.headers, what);
}

// 生徒向けの注文API。
//
// 以前はブラウザから anon キーで直接 Supabase を叩いていたため、
// 誰でも全生徒の氏名・電話番号・注文履歴を取得できてしまっていた。
// DBアクセスをここに集約し、返す情報を必要最小限に絞っている。

type CartItemPayload = {
  bentoId?: string;
  quantity?: number;
  pickupDate?: string;
};

type CreateOrderPayload = {
  user?: {
    name?: string;
    phoneNumber?: string;
    department?: string;
    grade?: string;
    className?: string;
  };
  items?: CartItemPayload[];
  pickupLocation?: string;
  // 電波障害などで同じ送信が2回届いても、この1回の送信を識別して
  // 二重に注文を作らないようにするためのキー（画面が毎回新しく発行する）。
  // sql/27_order_idempotency_key.sql 参照。
  idempotencyKey?: string;
};

// 注文の確定
export async function POST(request: Request) {
  try {
    const payload: CreateOrderPayload = await request.json().catch(() => ({}));

    const user = payload.user;
    const items = payload.items ?? [];
    const pickupLocation = payload.pickupLocation?.trim();

    const inputError =
      checkName(user?.name) ??
      checkPhone(user?.phoneNumber) ??
      checkStudent({
        department: user?.department,
        grade: user?.grade,
        className: user?.className,
      }) ??
      (user?.department && !isValidDepartmentCode(user.department)
        ? '学科の指定が不正です。'
        : null) ??
      (user?.department &&
      isValidDepartmentCode(user.department) &&
      !isValidGradeAndClass(user.department, user.grade, user.className)
        ? '学年またはクラスの指定が不正です。'
        : null);

    if (inputError) {
      return NextResponse.json({ success: false, error: inputError }, { status: 400 });
    }

    if (items.length === 0) {
      return NextResponse.json(
        { success: false, error: '注文内容がありません。' },
        { status: 400 }
      );
    }

    if (!pickupLocation || !BUILDINGS.includes(pickupLocation)) {
      return NextResponse.json(
        { success: false, error: '受取場所が指定されていません。' },
        { status: 400 }
      );
    }

    const MAX_QUANTITY_PER_ITEM = 10;

    for (const item of items) {
      const quantity = item.quantity;

      if (
        typeof quantity !== 'number' ||
        !Number.isFinite(quantity) ||
        quantity < 1 ||
        quantity > MAX_QUANTITY_PER_ITEM
      ) {
        return NextResponse.json(
          { success: false, error: `数量は1〜${MAX_QUANTITY_PER_ITEM}個で指定してください。` },
          { status: 400 }
        );
      }
    }

    const { data: closedRows, error: closedError } = await supabaseAdmin
      .from('closed_dates')
      .select('date');

    if (closedError) {
      console.error('休業日の取得エラー:', closedError);
      return NextResponse.json(
        { success: false, error: '注文処理に失敗しました。' },
        { status: 500 }
      );
    }

    const closedDates = (closedRows ?? []).map((row) => row.date as string);

    // 日付ごとの献立の指定（sql/29_menu_overrides.sql）。
    // 画面と同じ献立にするため、休業日と必ずセットで渡す。
    const { data: overrideRows } = await supabaseAdmin
      .from('menu_overrides')
      .select('date, group_code');

    const overrides = (overrideRows ?? []).map((row) => ({
      date: row.date as string,
      group: row.group_code as string,
    }));

    const schedules = generateUpcomingSchedules(closedDates, overrides);
    const scheduleByDate = new Map(schedules.map((s) => [s.isoDate, s]));

    // 日付ごとの献立グループ（A〜E）。同じ日付が複数明細にまたがることがあるので
    // 一度だけ解決する。
    const groupByDate = new Map<string, string>();

    for (const item of items) {
      const pickupDate = item.pickupDate?.trim();

      if (!pickupDate) {
        return NextResponse.json(
          { success: false, error: '受取日が指定されていません。' },
          { status: 400 }
        );
      }

      if (!isOrderable(pickupDate)) {
        return NextResponse.json(
          {
            success: false,
            error: `受付を終了しました（締切: ${formatDeadline(pickupDate)}）。別の日をお選びください。`,
          },
          { status: 400 }
        );
      }

      // generateUpcomingSchedules の窓（直近の数営業日）に無い日は、
      // そもそも生徒が選べたはずのない日付（過去・遠い未来・休業日など）。
      const schedule = scheduleByDate.get(pickupDate);

      if (!schedule || !schedule.isAvailable) {
        return NextResponse.json(
          { success: false, error: 'この日は受け付けていません。別の日をお選びください。' },
          { status: 400 }
        );
      }

      if (!isBuildingOpenOn(pickupLocation, pickupDate)) {
        return NextResponse.json(
          {
            success: false,
            error: `${schedule.date}は${pickupLocation}での受け取りがありません。別の号館をお選びください。`,
          },
          { status: 400 }
        );
      }

      groupByDate.set(pickupDate, schedule.group);
    }

    // 選んだ弁当が、その日の献立（menu_slots）に実際に置かれているか確認する。
    // bentos.is_available（廃止されていないか）だけでは、
    // 「存在はするがその日の献立には無い弁当」を注文できてしまう。
    const bentoIds = Array.from(new Set(items.map((item) => item.bentoId).filter(Boolean)));

    const { data: slotRows, error: slotError } = await supabaseAdmin
      .from('menu_slots')
      .select('group_code, bento_id')
      .in('bento_id', bentoIds.length > 0 ? bentoIds : ['']);

    if (slotError) {
      console.error('献立配置の取得エラー:', slotError);
      return NextResponse.json(
        { success: false, error: '注文処理に失敗しました。' },
        { status: 500 }
      );
    }

    const slotKeys = new Set(
      (slotRows ?? []).map((row) => `${row.group_code}:${row.bento_id}`)
    );

    for (const item of items) {
      const pickupDate = item.pickupDate!.trim();
      const group = groupByDate.get(pickupDate);
      const key = `${group}:${item.bentoId}`;

      if (!slotKeys.has(key)) {
        return NextResponse.json(
          {
            success: false,
            error: '選択されたお弁当は、その日の献立にありません。お品書きを開き直してください。',
          },
          { status: 400 }
        );
      }
    }

    const { error: rpcError } = await supabaseAdmin.rpc('create_order', {
      p_name: normalizeName(user!.name),
      p_phone: normalizePhone(user!.phoneNumber),
      p_department: String(user!.department).trim(),
      p_grade: String(user!.grade).trim(),
      p_class_name: String(user!.className).trim(),
      p_pickup_location: pickupLocation,
      p_items: items.map((item) => ({
        bentoId: item.bentoId,
        quantity: item.quantity,
        pickupDate: item.pickupDate,
      })),
      p_idempotency_key: payload.idempotencyKey?.trim() || null,
    });

    if (rpcError) {
      console.error('注文保存エラー:', rpcError);

      const message =
        rpcError.code === 'P0001' && rpcError.message
          ? rpcError.message
          : '注文処理に失敗しました。';

      return NextResponse.json({ success: false, error: message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('注文処理エラー:', e);
    return NextResponse.json(
      { success: false, error: '注文処理に失敗しました。' },
      { status: 500 }
    );
  }
}

// 自分の予約一覧（電話番号で照会）
export async function GET(request: Request) {
  const blocked = tooManyMisses(request);
  if (blocked) return blocked;

  try {
    const typed = new URL(request.url).searchParams.get('phone')?.trim() ?? '';
    const phone = normalizePhone(typed);
    const phoneCandidates = Array.from(new Set([phone, typed].filter(Boolean)));

    if (!phone) {
      return NextResponse.json({ success: true, orders: [] });
    }

    const { data: users, error: userError } = await supabaseAdmin
      .from('users')
      .select('id')
      .in('phone_number', phoneCandidates);

    if (userError) {
      console.error('ユーザー照会エラー:', userError);
      return NextResponse.json(
        { success: false, error: '予約情報の取得に失敗しました。' },
        { status: 500 }
      );
    }

    const userIds = (users ?? []).map((u) => u.id);

    if (userIds.length === 0) {
      recordMiss(request, phone);
      return NextResponse.json({ success: true, orders: [], cancellations: [] });
    }

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: cancellations } = await supabaseAdmin
      .from('order_cancellations')
      .select('id, bento_name, quantity, pickup_date, pickup_location, canceled_at')
      .in('phone_number', phoneCandidates)
      .gte('canceled_at', since)
      .order('canceled_at', { ascending: false });

    const todayIso = getTodayIsoInJst();

    const { data, error } = await supabaseAdmin
      .from('orders')
      .select(`
        id,
        quantity,
        total_price,
        pickup_location,
        pickup_date,
        reservation_code,
        status,
        bento_id,
        bento:bentos ( name, price )
      `)
      .in('user_id', userIds)
      .gte('pickup_date', todayIso)
      // 受取日の近い順。注文した順に並べると、あとから先の日を予約したときに
      // 「次に取りに行く分」が下へ埋もれてしまう。
      .order('pickup_date', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      console.error('注文履歴の取得エラー:', error);
      return NextResponse.json(
        { success: false, error: '予約情報の取得に失敗しました。' },
        { status: 500 }
      );
    }

    const orders = data ?? [];

    return NextResponse.json({ success: true, orders, cancellations: cancellations ?? [] });
  } catch (e) {
    console.error('注文履歴の取得エラー:', e);
    return NextResponse.json(
      { success: false, error: '予約情報の取得に失敗しました。' },
      { status: 500 }
    );
  }
}

type UpdateOrderPayload = {
  id?: string;
  phone?: string;
  bentoId?: string;
  pickupLocation?: string;
};

export async function PATCH(request: Request) {
  const fail = (error: string, status: number) =>
    NextResponse.json({ success: false, error }, { status });

  const blocked = tooManyMisses(request);
  if (blocked) return blocked;

  try {
    const payload: UpdateOrderPayload = await request.json().catch(() => ({}));

    const orderId = payload.id?.trim();
    const bentoId = payload.bentoId?.trim();
    const pickupLocation = payload.pickupLocation?.trim();
    // 照会・キャンセルと同じく、整えた形と打たれたままの両方で本人か確かめる
    const typedPhone = payload.phone?.trim() ?? '';
    const phone = normalizePhone(typedPhone);
    const phoneCandidates = Array.from(new Set([phone, typedPhone].filter(Boolean)));

    if (!orderId || !phone || !bentoId || !pickupLocation) {
      return fail('リクエストが不正です。', 400);
    }

    if (!BUILDINGS.includes(pickupLocation)) {
      return fail('受取場所の指定が不正です。', 400);
    }

    const { data: users, error: userError } = await supabaseAdmin
      .from('users')
      .select('id')
      .in('phone_number', phoneCandidates);

    if (userError) {
      console.error('ユーザー照会エラー:', userError);
      return fail('変更に失敗しました。', 500);
    }

    const userIds = (users ?? []).map((u) => u.id);
    if (userIds.length === 0) {
      recordMiss(request, phone);
      return fail('対象の予約が見つかりませんでした。', 404);
    }

    const { data: target, error: findError } = await supabaseAdmin
      .from('orders')
      .select('id, pickup_date, status, quantity')
      .eq('id', orderId)
      .in('user_id', userIds)
      .maybeSingle();

    if (findError) {
      console.error('予約の照会エラー:', findError);
      return fail('変更に失敗しました。', 500);
    }

    if (!target) {
      recordMiss(request, `${phone}:${orderId}`);
      return fail('対象の予約が見つかりませんでした。', 404);
    }

    if (target.status === 'completed') {
      return fail('受取済みの予約は変更できません。', 400);
    }

    // キャンセルと同じ締切。発注を出したあとに中身を変えられると、
    // 届く弁当と予約が合わなくなる。
    if (!isOrderable(target.pickup_date)) {
      return fail(
        `変更の受付を終了しました（締切: ${formatDeadline(target.pickup_date)}）。受取カウンターへお問い合わせください。`,
        400
      );
    }

    if (!isBuildingOpenOn(pickupLocation, target.pickup_date)) {
      return fail(
        `${formatPickupDate(target.pickup_date)}は${pickupLocation}での受け取りがありません。別の号館をお選びください。`,
        400
      );
    }

    const { data: bento, error: bentoError } = await supabaseAdmin
      .from('bentos')
      .select('id, price, is_available')
      .eq('id', bentoId)
      .maybeSingle();

    if (bentoError) {
      console.error('弁当の照会エラー:', bentoError);
      return fail('変更に失敗しました。', 500);
    }

    if (!bento || !bento.is_available) {
      return fail('このお弁当はいま選べません。別のお弁当をお選びください。', 400);
    }

    // その日の献立（A〜E）に入っている弁当か。
    // 献立の決め方は生徒の画面と同じ関数（utils/schedule.ts）を使う。
    // ここで別の計算をすると、画面に出ている献立とずれる。
    const { data: closedRows, error: closedError } = await supabaseAdmin
      .from('closed_dates')
      .select('date');

    if (closedError) {
      console.error('休業日の取得エラー:', closedError);
      return fail('変更に失敗しました。', 500);
    }

    // 献立の指定も渡す。渡さないと、画面に出ている献立と食い違い、
    // 生徒が選べたはずの弁当を「献立にない」と弾いてしまう。
    const { data: overrideRows } = await supabaseAdmin
      .from('menu_overrides')
      .select('date, group_code');

    const schedule = generateUpcomingSchedules(
      (closedRows ?? []).map((row: { date: string }) => row.date),
      (overrideRows ?? []).map((row: { date: string; group_code: string }) => ({
        date: row.date,
        group: row.group_code,
      }))
    ).find((s) => s.isoDate === target.pickup_date && s.isAvailable);

    if (!schedule) {
      return fail('この日は予約を受け付けていません。', 400);
    }

    const { data: slots, error: slotError } = await supabaseAdmin
      .from('menu_slots')
      .select('bento_id')
      .in('group_code', [schedule.group, schedule.group.toLowerCase()])
      .eq('bento_id', bentoId)
      .limit(1);

    if (slotError) {
      console.error('献立配置の照会エラー:', slotError);
      return fail('変更に失敗しました。', 500);
    }

    if (!slots || slots.length === 0) {
      return fail('この日のお品書きに無いお弁当です。', 400);
    }

    // 金額はクライアントから受け取らず、DBの価格で計算し直す（予約の確定と同じ）
    const { error: updateError } = await supabaseAdmin
      .from('orders')
      .update({
        bento_id: bento.id,
        pickup_location: pickupLocation,
        total_price: bento.price * (target.quantity || 1),
      })
      .eq('id', orderId)
      .in('user_id', userIds);

    if (updateError) {
      console.error('予約の変更エラー:', updateError);
      return fail('変更に失敗しました。', 500);
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('予約の変更エラー:', e);
    return fail('変更に失敗しました。', 500);
  }
}

// 予約のキャンセル
export async function DELETE(request: Request) {
  const blocked = tooManyMisses(request);
  if (blocked) return blocked;

  try {
    const params = new URL(request.url).searchParams;
    const orderId = params.get('id')?.trim();
    const typedPhone = params.get('phone')?.trim() ?? '';
    const phone = normalizePhone(typedPhone);
    const phoneCandidates = Array.from(new Set([phone, typedPhone].filter(Boolean)));

    if (!orderId || !phone) {
      return NextResponse.json(
        { success: false, error: 'リクエストが不正です。' },
        { status: 400 }
      );
    }

    // 他人の予約を消せないよう、電話番号の一致を確認してから削除する
    const { data: users, error: userError } = await supabaseAdmin
      .from('users')
      .select('id')
      .in('phone_number', phoneCandidates);

    if (userError) {
      console.error('ユーザー照会エラー:', userError);
      return NextResponse.json(
        { success: false, error: 'キャンセルに失敗しました。' },
        { status: 500 }
      );
    }

    const userIds = (users ?? []).map((u) => u.id);

    if (userIds.length === 0) {
      recordMiss(request, phone);
      return NextResponse.json(
        { success: false, error: '対象の予約が見つかりませんでした。' },
        { status: 404 }
      );
    }

    // 締切を確認するため、消す前に受取日を読む。
    // ここでも user_id を条件に入れて、他人の予約を覗けないようにする。
    const { data: target, error: findError } = await supabaseAdmin
      .from('orders')
      .select(`
        id,
        pickup_date,
        status,
        quantity,
        pickup_location,
        reservation_code,
        user_id,
        bento:bentos ( name ),
        user:users ( name, phone_number )
      `)
      .eq('id', orderId)
      .in('user_id', userIds)
      .maybeSingle();

    if (findError) {
      console.error('予約の照会エラー:', findError);
      return NextResponse.json(
        { success: false, error: 'キャンセルに失敗しました。' },
        { status: 500 }
      );
    }

    if (!target) {
      recordMiss(request, `${phone}:${orderId}`);
      return NextResponse.json(
        { success: false, error: '対象の予約が見つかりませんでした。' },
        { status: 404 }
      );
    }

    if (target.status === 'completed') {
      return NextResponse.json(
        { success: false, error: '受取済みの予約はキャンセルできません。' },
        { status: 400 }
      );
    }

    // 発注を出したあとにキャンセルされると弁当が余るので、
    // キャンセルにも予約と同じ締切をかける。
    if (!isOrderable(target.pickup_date)) {
      return NextResponse.json(
        {
          success: false,
          error: `キャンセルの受付を終了しました（締切: ${formatDeadline(target.pickup_date)}）。受取カウンターへお問い合わせください。`,
        },
        { status: 400 }
      );
    }

    // 消す前に控えを1行残す（sql/27）。
    // 予約の行は消えるので、あとから追えるよう名前と弁当名はそのときの文字で保存する。
    // 控えに失敗してもキャンセル自体は続ける（生徒を待たせないため）。
    const targetBento = target.bento as { name?: string } | { name?: string }[] | null;
    const targetUser = target.user as
      | { name?: string; phone_number?: string }
      | { name?: string; phone_number?: string }[]
      | null;
    const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

    const { error: logError } = await supabaseAdmin.from('order_cancellations').insert({
      user_id: target.user_id,
      user_name: one(targetUser)?.name ?? '名称未設定',
      phone_number: one(targetUser)?.phone_number ?? phone,
      bento_name: one(targetBento)?.name ?? '不明な弁当',
      quantity: target.quantity ?? 1,
      pickup_date: target.pickup_date,
      pickup_location: target.pickup_location,
      reservation_code: target.reservation_code,
    });

    if (logError) {
      console.error('キャンセルの控えを残せませんでした:', logError);
    }

    const { error } = await supabaseAdmin
      .from('orders')
      .delete()
      .eq('id', orderId)
      .in('user_id', userIds);

    if (error) {
      console.error('キャンセル処理エラー:', error);
      return NextResponse.json(
        { success: false, error: 'キャンセルに失敗しました。' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('キャンセル処理エラー:', e);
    return NextResponse.json(
      { success: false, error: 'キャンセルに失敗しました。' },
      { status: 500 }
    );
  }
}
