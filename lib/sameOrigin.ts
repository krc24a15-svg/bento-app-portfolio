// ほかのサイトから送らされた書き込み（CSRF）を見分ける。
//
// ブラウザは、一度入れた Basic 認証の ID とパスワードを覚えていて、
// ほかのサイトに仕込まれたフォームからの送信にも付けてしまう。
// そのため、管理画面を開いたことのある先生が罠のページを開くだけで、
// 予約の削除やお知らせの書き換えを送らされるおそれがある。
//
// 書き込み（POST・PATCH・DELETE など）のときだけ、送り主のページの住所（Origin）と、
// このサーバーの住所（Host）が同じかを比べる。Next.js が Server Actions で
// 行っている確かめ方と同じ。

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** ほかのサイトから送られた書き込みなら true */
export function isCrossSiteWrite(method: string, headers: Headers): boolean {
  if (SAFE_METHODS.has(method.toUpperCase())) return false;

  const origin = headers.get('origin');

  if (origin) {
    // 前に別のサーバー（リバースプロキシ）を置いたときは、元の宛先が x-forwarded-host に入る
    const host = (headers.get('x-forwarded-host') ?? headers.get('host'))?.split(',')[0].trim();
    if (!host) return true;

    try {
      return new URL(origin).host.toLowerCase() !== host.toLowerCase();
    } catch {
      // 「null」など、住所として読めない Origin は、ほかのサイト扱いにする
      return true;
    }
  }

  // Origin を付けない古いブラウザでも、Sec-Fetch-Site で見分けられることがある。
  // どちらも無いのはブラウザ以外（curl や定期実行）なので、CSRF の心配はない
  return headers.get('sec-fetch-site') === 'cross-site';
}
