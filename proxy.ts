import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { GATE_HEADER, isBeforeOpen, PREVIEW_COOKIE } from '@/lib/openDate';
import {
  isMaintenanceOn,
  MAINTENANCE_GATE_HEADER,
  MAINTENANCE_PREVIEW_COOKIE,
  MAINTENANCE_PREVIEW_MAX_AGE,
} from '@/lib/maintenanceMode';
import { isCrossSiteWrite } from '@/lib/sameOrigin';

// 管理画面（/admin/*）にBasic認証をかける。
//
// 公開URLに置くと、誰でも /admin/desktop や /admin/mobile を開けてしまい、
// 生徒の氏名・電話番号の閲覧や、受取ステータスの書き換えができてしまう。
// それを防ぐための最低限の入口の鍵。
//
// Next.js 16 から Middleware は Proxy という名前になった（機能は同じ）。

// タイミング差から文字列を推測されにくくするため、長さに依存しない比較にする
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

const AUTH_COOKIE = 'bento_auth';
const AUTH_MAX_AGE = 60 * 60 * 24 * 60; // 60日

type Role = 'admin' | 'pickup' | 'dev';

/** 札の署名。Edge でも使える Web Crypto を使う */
async function signTicket(payload: string, key: string): Promise<string> {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey(
    'raw',
    enc.encode(key),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', k, enc.encode(payload));
  return btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

async function makeTicket(role: Role, key: string): Promise<string> {
  const payload = `${role}.${Date.now() + AUTH_MAX_AGE * 1000}`;
  return `${payload}.${await signTicket(payload, key)}`;
}

/** 札を確かめる。壊れていたり期限切れなら null */
async function readTicket(value: string, key: string): Promise<Role | null> {
  const parts = value.split('.');
  if (parts.length !== 3) return null;

  const [role, expires, sig] = parts;
  if (role !== 'admin' && role !== 'pickup' && role !== 'dev') return null;
  if (!safeEqual(sig, await signTicket(`${role}.${expires}`, key))) return null;
  if (Number(expires) < Date.now()) return null;

  return role;
}

/** 通してよいと決まったときの返事。札を（新しく）持たせる */
function pass(request: NextRequest, ticket?: string) {
  const res = NextResponse.next();

  if (ticket) {
    res.cookies.set(AUTH_COOKIE, ticket, {
      path: '/',
      maxAge: AUTH_MAX_AGE,
      httpOnly: true,
      sameSite: 'lax',
      // 学内サーバーは http なので、secure を付けると札が捨てられる。
      // https のときだけ付ける
      secure: request.nextUrl.protocol === 'https:',
    });
  }

  return res;
}

/**
 * 鍵を聞く返事。
 *
 * ブラウザはまず自前の入力欄を出すので、ここの中身は
 * **「キャンセルした人」や「鍵を間違え続けた人」が見る画面**になる。
 * 以前は文字が一行あるだけで、先生がそこから何もできなかった。
 * はじめかたの案内（/setup/pickup）へ行けるようにしておく。
 *
 * **IDとパスワードは絶対に書かないこと。** ここは誰でも見られる。
 */
function unauthorized(request: NextRequest) {
  const forDev = request.nextUrl.pathname.startsWith('/dev');
  const forPickup = request.nextUrl.pathname.startsWith('/admin/mobile');

  const body = `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ログインが必要です</title>
<style>
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
    background:#131415;color:#f2efe6;
    font-family:"Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif;line-height:1.9}
  .box{max-width:420px;padding:32px 24px;text-align:center}
  h1{font-size:19px;font-weight:700;margin:0}
  p{font-size:14.5px;color:rgba(242,239,230,.72);margin:14px 0 0}
  a{display:inline-block;margin-top:22px;padding:13px 22px;border-radius:100px;
    border:1px solid rgba(242,239,230,.3);color:#f2efe6;text-decoration:none;
    font-size:15px;font-weight:700}
</style></head>
<body><div class="box">
  <h1>ログインが必要です</h1>
  <p>ID とパスワードを入れると、${forDev ? '開発者用のページ' : forPickup ? '受取口の画面' : '管理画面'}が開きます。<br>
  分からないときは、作った生徒に聞いてください。</p>
  ${forPickup ? '<a href="/setup/pickup">はじめかたを見る</a>' : ''}
  <p style="margin-top:22px;font-size:13px">ページを読み込み直すと、もう一度聞かれます。</p>
</div></body></html>`;

  return new NextResponse(body, {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="admin", charset="UTF-8"',
      'Content-Type': 'text/html; charset=utf-8',
    },
  });
}

/**
 * 受取口（/admin/mobile）だけで使える鍵を許すページかどうか。
 *
 * 受取担当の先生は、この画面と、そこから呼ぶAPIしか使わない。
 * 事務の鍵を配ると、弁当マスタ・献立・お知らせ・アンケートまで触れてしまうので、
 * 受取口には別の鍵を渡して、触れる範囲をここだけに絞る。
 */
function isPickupPath(pathname: string, method: string): boolean {
  if (pathname.startsWith('/admin/mobile')) return true;

  // 一覧の取得（GET）と受渡の記録（PATCH）だけ。
  // 同じAPIに予約を消すDELETEもあるので、受取口の鍵では通さない。
  if (pathname.startsWith('/admin/api/orders')) return method === 'GET' || method === 'PATCH';

  // 未受取の生徒への一斉通知（「◯名に通知」）
  return pathname === '/remind' && method === 'POST';
}

/**
 * 開発者専用ページ（メンテナンスモードのON/OFF切り替え）かどうか。
 *
 * 事務の鍵（ADMIN_USER/ADMIN_PASSWORD）では開けない別枠にしている。
 * 事務に配った鍵でここまで触れてしまうと、誤って切り替えられてしまうため。
 */
function isDevPath(pathname: string): boolean {
  return pathname.startsWith('/dev');
}

/**
 * 生徒側の画面かどうか（開ける日まで通せんぼする相手。メンテ中もここを差し替える）。
 *
 * 管理画面・受取口・マニュアル・紹介ページは、開ける前から使う。
 * ここに入れるのは「生徒が予約するための画面」だけ。
 */
function isStudentPath(pathname: string): boolean {
  if (pathname === '/' || pathname === '/register' || pathname === '/confirm') return true;
  if (pathname === '/dashboard') return true;
  if (pathname.startsWith('/menu')) return true;
  if (pathname.startsWith('/change')) return true;
  // 画面を差し替えるだけでは、APIを直接叩けば予約できてしまう
  if (pathname.startsWith('/api/orders')) return true;
  return false;
}

/**
 * 開ける日まで、生徒側を1枚の画面（/soon）に差し替える。
 *
 * ポスターのQRコードは9月28日から貼られるが、予約できるのは
 * lib/openDate.ts の OPEN_DATE から。それまでに予約が入ると、
 * まだ販売しない日の弁当を発注することになる。
 *
 * **入口のアドレスは変えない（rewrite）。**
 * 別のアドレスへ飛ばすと、その場でホーム画面に追加した人のアイコンが
 * 「準備中の画面」を覚えてしまい、開けたあとも毎回そこへ行く。
 *
 * `?preview=1` を付けて開くと、しばらく通れるようになる（先生に見せるとき用）。
 *
 * 通さない理由があれば応答を返す。無ければ null（次の判定へ進む）。
 */
function gateStudent(request: NextRequest): NextResponse | null {
  if (!isBeforeOpen()) return null;

  if (request.nextUrl.searchParams.get('preview') === '1') {
    const pass = NextResponse.next();
    pass.cookies.set(PREVIEW_COOKIE, '1', {
      path: '/',
      maxAge: 60 * 60 * 24 * 14, // 2週間。開ける日を過ぎれば、あっても意味は無い
      sameSite: 'lax',
    });
    return pass;
  }

  if (request.cookies.get(PREVIEW_COOKIE)?.value === '1') return null;

  // APIは画面ではないので、HTMLを返さずに断る
  if (request.nextUrl.pathname.startsWith('/api/')) {
    return NextResponse.json(
      { success: false, error: 'まだ予約を受け付けていません。' },
      { status: 503 }
    );
  }

  // 差し替えたことを画面側に伝える目印。
  // /soon は、この目印が無いとき（自分でそのアドレスを開いたとき）だけ
  // お品書きへ送る。目印を見ずに送ると、開ける日の境目で
  // 「差し替える middleware」と「送り返す画面」がぶつかって輪になる。
  const headers = new Headers(request.headers);
  headers.set(GATE_HEADER, '1');
  return NextResponse.rewrite(new URL('/soon', request.url), { request: { headers } });
}

/**
 * メンテナンスモード（手動ON/OFF、/dev/maintenance で切り替え）による通せんぼ。
 * 考え方は gateStudent と同じ。通さない理由があれば応答を返し、無ければ null。
 */
async function gateMaintenance(request: NextRequest): Promise<NextResponse | null> {
  if (!(await isMaintenanceOn())) return null;

  if (request.nextUrl.searchParams.get('preview') === '1') {
    const pass = NextResponse.next();
    pass.cookies.set(MAINTENANCE_PREVIEW_COOKIE, '1', {
      path: '/',
      maxAge: MAINTENANCE_PREVIEW_MAX_AGE,
      sameSite: 'lax',
    });
    return pass;
  }

  if (request.cookies.get(MAINTENANCE_PREVIEW_COOKIE)?.value === '1') return null;

  if (request.nextUrl.pathname.startsWith('/api/')) {
    return NextResponse.json(
      { success: false, error: 'ただいまメンテナンス中です。' },
      { status: 503 }
    );
  }

  const headers = new Headers(request.headers);
  headers.set(MAINTENANCE_GATE_HEADER, '1');
  return NextResponse.rewrite(new URL('/maintenance', request.url), { request: { headers } });
}

export async function proxy(request: NextRequest) {
  // ほかのサイトから送らされた書き込みは、鍵の確認より先に断る（lib/sameOrigin.ts）
  if (isCrossSiteWrite(request.method, request.headers)) {
    return NextResponse.json(
      { success: false, error: 'ほかのサイトからの送信は受け付けていません。' },
      { status: 403 }
    );
  }

  if (isStudentPath(request.nextUrl.pathname)) {
    return gateStudent(request) ?? (await gateMaintenance(request)) ?? NextResponse.next();
  }

  const adminUser = process.env.ADMIN_USER;
  const adminPassword = process.env.ADMIN_PASSWORD;
  // 受取口用の鍵。未設定なら今までどおり事務の鍵だけで開く（先に設定しなくても壊れない）
  const pickupUser = process.env.PICKUP_USER;
  const pickupPassword = process.env.PICKUP_PASSWORD;
  // 開発者専用の鍵。事務の鍵では /dev 配下に入れない（下のisDevPath分岐を参照）
  const devUser = process.env.DEV_USER;
  const devPassword = process.env.DEV_PASSWORD;

  if (!adminUser || !adminPassword) {
    // 開発中は素通しして手元の確認を妨げない。
    // 本番で未設定のまま公開されるのが一番危ないので、そこは止める。
    if (process.env.NODE_ENV !== 'production') {
      return NextResponse.next();
    }
    return new NextResponse(
      '管理画面のパスワードが未設定です（環境変数 ADMIN_USER / ADMIN_PASSWORD を設定してください）。',
      { status: 500 }
    );
  }

  // すでに札を持っているなら、それで通す（パスワードを聞き直さない）
  const ticket = request.cookies.get(AUTH_COOKIE)?.value;

  const isDev = isDevPath(request.nextUrl.pathname);

  if (ticket) {
    const role = await readTicket(ticket, adminPassword);

    // /dev 配下は dev 役だけが通る。事務の admin 役は他の全てを通る代わりに /dev は通らない
    if (isDev) {
      if (role === 'dev') return pass(request);
    } else {
      if (role === 'admin') return pass(request);
      if (role === 'pickup' && isPickupPath(request.nextUrl.pathname, request.method)) {
        return pass(request);
      }
    }
  }

  const header = request.headers.get('authorization');

  if (header?.startsWith('Basic ')) {
    try {
      const decoded = atob(header.slice(6));
      const separator = decoded.indexOf(':');

      if (separator !== -1) {
        const user = decoded.slice(0, separator);
        const password = decoded.slice(separator + 1);

        if (isDev) {
          if (devUser && devPassword && safeEqual(user, devUser) && safeEqual(password, devPassword)) {
            return pass(request, await makeTicket('dev', adminPassword));
          }
        } else {
          if (safeEqual(user, adminUser) && safeEqual(password, adminPassword)) {
            return pass(request, await makeTicket('admin', adminPassword));
          }

          if (
            pickupUser &&
            pickupPassword &&
            isPickupPath(request.nextUrl.pathname, request.method) &&
            safeEqual(user, pickupUser) &&
            safeEqual(password, pickupPassword)
          ) {
            return pass(request, await makeTicket('pickup', adminPassword));
          }
        }
      }
    } catch {
      // base64が壊れている場合は認証失敗として扱う
    }
  }

  return unauthorized(request);
}

// /remind（未受取者への一斉通知）は /admin/ の下に無いため、
// matcher に明示的に足さないと認証の外に置き去りになる。
// 外部から誰でも POST できると、生徒全員に通知を送れてしまう。
// 生徒側（'/'・/menu・/register・/confirm・/dashboard・/change・/api/orders）は、
// 開ける日まで /soon に差し替えるために通す。開けたあとは素通しになる。
// /soon 自体・/manual・/lp・画像などは入れないこと（通せんぼの外に置く）。
export const config = {
  matcher: [
    '/admin/:path*',
    '/dev/:path*',
    '/remind',
    '/',
    '/menu/:path*',
    '/register',
    '/confirm',
    '/dashboard',
    '/change/:path*',
    '/api/orders/:path*',
    '/api/orders',
  ],
};
