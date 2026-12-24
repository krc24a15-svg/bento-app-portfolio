import 'server-only';
import webpush from 'web-push';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

// アプリ通知（Web Push）の送信部分。
//
// 送り先を作るところは用途ごとに違う（未受取者への催促／当日朝のお知らせ）が、
// 「購読情報を引いて、端末ごとに送って、失効したものを掃除する」までは同じなので
// ここにまとめてある。
//
// 送信はブラウザベンダー（Google/Apple）のプッシュサーバー経由なので、
// このサーバーは「外に出ていく通信」ができれば足りる。
// 外部からの着信を受ける必要はないため、公開・非公開どちらの構成でも動く。

/** 1人ぶんの送り先と本文。電話番号が通知先の紐付けキー。 */
export type PushRecipient = {
  name: string;
  phoneNumber: string;
  title: string;
  body: string;
  /** 同じtagの通知は上書きされるので、催促が何通も溜まらない */
  tag?: string;
  url?: string;
};

export type PushResult = {
  /** 通知が届いた生徒の数 */
  sentCount: number;
  /** 実際に送った端末の数（1人が複数端末で許可していることがある） */
  deviceCount: number;
  /** 通知を許可していない、または全端末で失効していた人 */
  notSubscribed: string[];
  failures: Array<{ name: string; reason: string }>;
  /** 失効していて削除した通知先の数 */
  staleCount: number;
};

/**
 * VAPID鍵を web-push に設定する。
 * 未設定なら理由の文字列を返す（呼び出し側でそのまま利用者に見せられる形）。
 */
export function configureWebPush(): string | null {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const contact = process.env.VAPID_CONTACT_EMAIL || 'example@example.com';

  if (!publicKey || !privateKey) {
    return '通知の設定が未完了です（NEXT_PUBLIC_VAPID_PUBLIC_KEY と VAPID_PRIVATE_KEY が必要）。';
  }

  webpush.setVapidDetails(`mailto:${contact}`, publicKey, privateKey);
  return null;
}

/**
 * 送り先の一覧に通知を送る。
 *
 * 1人が複数の端末で許可していることがあるので、電話番号ごとに
 * 登録されている端末すべてへ送り、1台でも届けば「届いた」と数える。
 */
export async function sendPushToRecipients(
  recipients: PushRecipient[]
): Promise<PushResult> {
  const empty: PushResult = {
    sentCount: 0,
    deviceCount: 0,
    notSubscribed: [],
    failures: [],
    staleCount: 0,
  };

  if (recipients.length === 0) return empty;

  const phoneNumbers = recipients.map((r) => r.phoneNumber).filter(Boolean);

  const { data: subsData, error: subsError } = await supabaseAdmin
    .from('push_subscriptions')
    .select('phone_number, endpoint, p256dh, auth')
    .in('phone_number', phoneNumbers.length > 0 ? phoneNumbers : ['']);

  if (subsError) {
    console.error('購読情報の取得エラー:', subsError);
    throw new Error('通知先の取得に失敗しました。');
  }

  const subsByPhone = new Map<
    string,
    Array<{ endpoint: string; p256dh: string; auth: string }>
  >();

  for (const sub of subsData ?? []) {
    const list = subsByPhone.get(sub.phone_number) ?? [];
    list.push({ endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth });
    subsByPhone.set(sub.phone_number, list);
  }

  let sentCount = 0;
  let deviceCount = 0;
  const notSubscribed: string[] = [];
  const failures: Array<{ name: string; reason: string }> = [];
  const staleEndpoints: string[] = [];

  for (const recipient of recipients) {
    const subs = subsByPhone.get(recipient.phoneNumber) ?? [];
    const label = recipient.name || '(名前未登録)';

    if (subs.length === 0) {
      notSubscribed.push(label);
      continue;
    }

    const payload = JSON.stringify({
      title: recipient.title,
      body: recipient.body,
      url: recipient.url ?? '/dashboard',
      tag: recipient.tag ?? 'bento-remind',
    });

    let deliveredToAny = false;

    for (const sub of subs) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload
        );
        deliveredToAny = true;
        deviceCount += 1;
      } catch (e) {
        const statusCode = (e as { statusCode?: number }).statusCode;

        // 404/410 は購読が失効している（アプリ削除・通知オフなど）
        if (statusCode === 404 || statusCode === 410) {
          staleEndpoints.push(sub.endpoint);
        } else {
          const reason = e instanceof Error ? e.message : String(e);
          const body = (e as { body?: string }).body;
          console.error(
            `通知送信失敗 (${label}): statusCode=${statusCode} body=${body} message=${reason}`
          );
          failures.push({ name: label, reason });
        }
      }
    }

    if (deliveredToAny) sentCount += 1;
    else if (!failures.some((f) => f.name === label)) {
      notSubscribed.push(label);
    }
  }

  // 失効した購読は掃除しておく（次回以降の無駄な送信を防ぐ）
  if (staleEndpoints.length > 0) {
    const { error: cleanupError } = await supabaseAdmin
      .from('push_subscriptions')
      .delete()
      .in('endpoint', staleEndpoints);
    if (cleanupError) console.error('失効した購読の削除エラー:', cleanupError);
  }

  return {
    sentCount,
    deviceCount,
    notSubscribed,
    failures,
    staleCount: staleEndpoints.length,
  };
}

export type BroadcastPayload = {
  title: string;
  body: string;
  /** 同じtagの通知は上書きされる。お知らせは同じidで送り直せるように呼び出し側で指定する */
  tag?: string;
  url?: string;
};

export type BroadcastResult = {
  /** 通知を送った端末の数 */
  deviceCount: number;
  failures: number;
  /** 失効していて削除した通知先の数 */
  staleCount: number;
};

/**
 * 通知を許可している**全員**に送る。お知らせ配信用。
 *
 * `sendPushToRecipients` は「注文に紐づく特定の生徒たち」に送る前提
 * （催促・電話番号で名寄せ）だが、お知らせは注文の有無に関係なく
 * 通知を許可している全端末に届けたいので、push_subscriptions を
 * 絞り込まずに全件読んで送る。
 */
export async function broadcastPush(payload: BroadcastPayload): Promise<BroadcastResult> {
  const { data: subsData, error: subsError } = await supabaseAdmin
    .from('push_subscriptions')
    .select('endpoint, p256dh, auth');

  if (subsError) {
    console.error('購読情報の取得エラー:', subsError);
    throw new Error('通知先の取得に失敗しました。');
  }

  const subs = subsData ?? [];

  if (subs.length === 0) {
    return { deviceCount: 0, failures: 0, staleCount: 0 };
  }

  const message = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url ?? '/dashboard',
    tag: payload.tag ?? 'bento-announcement',
  });

  let deviceCount = 0;
  let failures = 0;
  const staleEndpoints: string[] = [];

  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        message
      );
      deviceCount += 1;
    } catch (e) {
      const statusCode = (e as { statusCode?: number }).statusCode;

      if (statusCode === 404 || statusCode === 410) {
        staleEndpoints.push(sub.endpoint);
      } else {
        const reason = e instanceof Error ? e.message : String(e);
        const body = (e as { body?: string }).body;
        console.error(
          `通知送信失敗: statusCode=${statusCode} body=${body} message=${reason}`
        );
        failures += 1;
      }
    }
  }

  if (staleEndpoints.length > 0) {
    const { error: cleanupError } = await supabaseAdmin
      .from('push_subscriptions')
      .delete()
      .in('endpoint', staleEndpoints);
    if (cleanupError) console.error('失効した購読の削除エラー:', cleanupError);
  }

  return { deviceCount, failures, staleCount: staleEndpoints.length };
}

/** お知らせ本文からアプリ通知のタイトルを作る。長い本文はタイトルでは省略する */
const ANNOUNCEMENT_TITLE_MAX = 60;

/**
 * 1件のお知らせを、通知を許可している全員に送る。
 *
 * 管理画面の「このお知らせを通知する」ボタン（手動）と、
 * 新規追加時の自動通知（app/admin/api/announcements/route.ts の POST）の
 * 両方から呼ぶための共通処理。VAPID鍵が未設定の場合はエラー文言を返す。
 *
 * 同じお知らせを送り直しても、tag をお知らせの id に固定しているので
 * 端末側では通知が上書きされる（何通も並ばない）。
 */
export async function sendAnnouncementPush(
  announcement: { id: string; text: string; title?: string | null }
): Promise<{ error: string } | { result: BroadcastResult }> {
  const configError = configureWebPush();
  if (configError) return { error: configError };

  const text = announcement.text.trim();
  const source = announcement.title?.trim() || text;
  const title =
    source.length > ANNOUNCEMENT_TITLE_MAX
      ? `${source.slice(0, ANNOUNCEMENT_TITLE_MAX)}…`
      : source;

  const result = await broadcastPush({
    title: `お知らせ｜${title}`,
    body: text,
    tag: `bento-announcement-${announcement.id}`,
    url: '/dashboard',
  });

  return { result };
}
