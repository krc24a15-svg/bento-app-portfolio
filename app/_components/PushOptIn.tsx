'use client';

import { useEffect, useState } from 'react';
import { useStoredString, writeStored } from '@/app/_lib/browserStore';

const DISMISSED_KEY = 'bento.push.dismissed';
import { useOrder } from '@/context/OrderContext';
import { checkPhone, normalizePhone } from '@/lib/userInput';
import { useT } from '@/app/_lib/i18n/useT';


// VAPID公開鍵は base64url なので、subscribe に渡す前にバイト列へ直す
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isAndroid(): boolean {
  return /android/i.test(navigator.userAgent);
}

/**
 * 端末が持っている購読が、今のVAPID公開鍵で作られたものか。
 *
 * VAPID鍵を作り直すと（秘密鍵の紛失などで作り直さざるを得ないことがある）、
 * 過去に許可した端末の購読はサーバーからは二度と送れなくなる。
 * それにもかかわらず `pushManager.getSubscription()` は「購読はある」を
 * 返し続けるため、何もしないと生徒は「オンにしたはずなのに届かない」状態のまま
 * 一生気づけない（再設定ボタンも二度と出ない）。
 * 鍵を比べて食い違っていれば「未購読」として扱い、案内を出し直す。
 */
function isStaleSubscription(
  subscription: PushSubscription,
  currentBase64Key: string
): boolean {
  const raw = subscription.options?.applicationServerKey;
  // 比較できない環境では、誤って再購読させない側に倒す（何もしない＝現状維持）
  if (!raw) return false;

  const current = urlBase64ToUint8Array(currentBase64Key);
  const existing = new Uint8Array(raw);

  if (existing.length !== current.length) return true;
  for (let i = 0; i < existing.length; i++) {
    if (existing[i] !== current[i]) return true;
  }
  return false;
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // iOS Safari 独自のフラグ
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** LINE・Slack などのアプリ内ブラウザか。判別できたものだけ返す */
type InAppBrowser = 'line' | 'slack' | 'other';

function detectInAppBrowser(): InAppBrowser | null {
  const ua = navigator.userAgent;
  if (/\bLine\//i.test(ua)) return 'line';
  if (/Slack/i.test(ua)) return 'slack';
  if (/FBAN|FBAV|Instagram|Twitter/i.test(ua)) return 'other';
  return null;
}

/**
 * 外部ブラウザで開き直す。
 * LINE と Android は手段があるが、iPhone の LINE以外は
 * OSの制限で不可能なので、その場合は false を返して手順を案内させる。
 */
function openExternally(inApp: InAppBrowser | null): boolean {
  const url = new URL(window.location.href);

  // LINE は専用のパラメータで外部ブラウザへ出られる（iOS/Android 共通）
  if (inApp === 'line') {
    url.searchParams.set('openExternalBrowser', '1');
    window.location.href = url.toString();
    return true;
  }

  // Android は intent:// でOSに既定のブラウザを開かせられる
  if (isAndroid()) {
    const scheme = url.protocol.replace(':', '');
    window.location.href =
      `intent://${url.host}${url.pathname}${url.search}` +
      `#Intent;scheme=${scheme};end`;
    return true;
  }

  return false;
}

/** Chrome が「インストールできる」と判断したときに飛んでくるイベント */
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

type Status =
  | 'checking'
  | 'in-app-browser'    // LINE・Slack などの中で開いている
  | 'unsupported'       // ブラウザが対応していない
  | 'needs-standalone'  // iOSでホーム画面から起動していない
  | 'needs-register'    // 電話番号が未登録
  | 'denied'            // 通知がブロックされている
  | 'ready'             // 許可できる状態
  | 'subscribed';       // 購読済み

const CSS = `
/* 1回目に出す中央モーダル。学校からのお知らせ（.nt-modal）と同じ作りだが、
   見出しの色を緑にして「学校からの連絡」ではなく「あなたの設定」だと分かるようにする。 */
.po-ovl{position:fixed;inset:0;z-index:88;background:rgba(10,11,9,.78);
  display:grid;place-items:center;padding:24px;animation:po-fade .22s var(--ease)}
.po-modal{position:relative;width:100%;max-width:340px;
  border:1.6px solid var(--chalk-faint);border-left:3px solid var(--accent2);
  border-radius:8px;padding:20px;background:var(--board2);
  box-shadow:0 20px 60px rgba(0,0,0,.55);animation:po-pop .22s var(--ease)}
.po-modal .x{position:absolute;top:10px;right:10px;width:28px;height:28px;border-radius:50%;
  border:1px solid var(--chalk-faint);background:transparent;color:var(--chalk-dim);
  font-size:12px;cursor:pointer;display:grid;place-items:center}
.po-modal .x:active{transform:scale(.9)}
@keyframes po-fade{from{opacity:0}to{opacity:1}}
@keyframes po-pop{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:scale(1)}}

/* 閉じたあとの帯。閉じるボタンは無く、作業が済むまで居座る。
   左の緑線でモーダルと同じ「あなたの設定」の色を引き継ぐ。 */
.po{position:relative;border:1.6px solid var(--chalk-faint);
  border-left:3px solid var(--accent2);border-radius:5px;padding:15px 16px;
  background:rgba(143,191,122,.06);margin-bottom:14px}

/* 中身の字は帯でもモーダルでも同じ */
.po .lb,.po-modal .lb{font-family:var(--hand);font-size:18px;color:var(--accent2);
  line-height:1;padding-right:30px}
.po p,.po-modal p{font-size:15px;color:var(--chalk);margin-top:8px;line-height:1.9}
.po .err,.po-modal .err{font-size:13.5px;color:var(--warn);margin-top:8px;line-height:1.8}
.po .steps,.po-modal .steps{font-size:14.5px;color:var(--chalk);margin-top:10px;
  line-height:2;padding-left:1.2em}
.po-btn{width:100%;margin-top:13px;font-family:var(--hand);font-weight:700;border:0;border-radius:3px;
  background:var(--chalk);color:#232427;font-size:15.5px;letter-spacing:.06em;
  padding:11px;cursor:pointer;transform:rotate(-.5deg);
  box-shadow:0 5px 16px rgba(0,0,0,.5)}
.po-btn:active{transform:rotate(-.5deg) scale(.96)}
.po-btn:disabled{opacity:.45;cursor:default;transform:none;box-shadow:none}
.po-btn.quiet{background:transparent;color:var(--chalk-dim);
  border:1.4px solid var(--chalk-faint);box-shadow:none;transform:none}
.po-btn.quiet:active{transform:scale(.96);color:var(--chalk)}
.po-phone-input{width:100%;margin-top:10px;font-family:var(--gothic);font-size:16px;
  padding:11px 12px;border-radius:3px;border:1.4px solid var(--chalk-faint);
  background:rgba(242,239,230,.06);color:var(--chalk)}
.po-phone-input::placeholder{color:var(--chalk-faint)}
`;

/** 通知がいまどの段階かを調べるだけ。画面の状態には触らない */
async function checkPushStatus(hasPhone: boolean): Promise<{ status: Status; inApp: InAppBrowser | null }> {
  // アプリ内ブラウザは通知の許可そのものができないことが多い。
  // ここを片付けないと先に進めないので、最初に見る。
  const inApp = detectInAppBrowser();
  if (inApp && !isStandalone()) {
    return { status: 'in-app-browser', inApp };
  }

  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    // iOSはホーム画面に追加すると PushManager が使えるようになる
    return { status: isIos() && !isStandalone() ? 'needs-standalone' : 'unsupported', inApp };
  }

  if (isIos() && !isStandalone()) {
    return { status: 'needs-standalone', inApp };
  }

  if (Notification.permission === 'denied') {
    return { status: 'denied', inApp };
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration();
    const existing = await registration?.pushManager.getSubscription();
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

    if (existing && publicKey && isStaleSubscription(existing, publicKey)) {
      // 鍵が変わっている＝この購読はもう届かない。作り直してもらうため
      // 端末側の古い購読を解除し、「未購読」として案内を出し直す。
      await existing.unsubscribe().catch(() => {});
    } else if (existing) {
      return { status: 'subscribed', inApp };
    }
  } catch (e) {
    console.error('購読状態の確認に失敗:', e);
  }

  return { status: hasPhone ? 'ready' : 'needs-register', inApp };
}

export function PushOptIn() {
  const t = useT();

  const { userInfo, setUserInfo } = useOrder();
  const [status, setStatus] = useState<Status>('checking');
  const [inApp, setInApp] = useState<InAppBrowser | null>(null);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 「通知だけ先に」登録するための電話番号（予約前でも通知を受け取れるように）。
  // 氏名・学科などは要らない。実際に予約するときはあらためて登録画面で入力してもらう。
  const [quickPhone, setQuickPhone] = useState('');
  const [quickPhoneTouched, setQuickPhoneTouched] = useState(false);

  // モーダルを閉じたか。閉じても消えるわけではなく、帯に降格するだけ。
  // タブを開き直せばまたモーダルから始まる（sessionStorage に置く）。
  // 保存できない環境でも、開いているあいだは帯への降格が効く（browserStore がメモリに覚える）。
  const dismissed = useStoredString('session', DISMISSED_KEY) === '1';

  const dismiss = () => {
    writeStored('session', DISMISSED_KEY, '1');
  };

  // Android の「ホーム画面に追加」。Chrome が出せると判断したときだけ拾える。
  // 既定の設置バナーは出させず、こちらの好きな場所にボタンを置く。
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallEvent(null);

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // 通知の状態を調べて画面に入れる。電話番号が登録されたときも調べ直す。
  // 調べている途中で画面が閉じられたら、結果を入れない。
  const hasPhone = Boolean(userInfo?.phoneNumber);
  useEffect(() => {
    let ignore = false;
    checkPushStatus(hasPhone).then((result) => {
      if (ignore) return;
      setInApp(result.inApp);
      setStatus(result.status);
    });
    return () => {
      ignore = true;
    };
  }, [hasPhone]);

  // 電話番号だけを登録する（通知だけ先に受け取りたい人向け）。
  // useRegisterForm.ts の保存と同じ形（OrderContext + localStorage）にそろえる。
  // 氏名・学科などは未入力のまま。実際に予約するときは register 画面で
  // あらためて入力してもらう（そこは今まで通り必須）。
  const quickPhoneError = quickPhoneTouched ? checkPhone(quickPhone) : null;

  const handleQuickRegister = () => {
    setQuickPhoneTouched(true);

    if (checkPhone(quickPhone)) return;

    const newInfo = {
      name: userInfo?.name ?? '',
      phoneNumber: normalizePhone(quickPhone),
      department: userInfo?.department ?? '',
      grade: userInfo?.grade ?? '',
      className: userInfo?.className ?? '',
    };

    // 端末への保存も setUserInfo がする（OrderContext）
    setUserInfo(newInfo);
  };

  const handleEnable = async () => {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

    if (!publicKey) {
      setErrorMsg(t('通知の設定が未完了です（NEXT_PUBLIC_VAPID_PUBLIC_KEY が未設定）。'));
      return;
    }
    if (!userInfo?.phoneNumber) {
      setStatus('needs-register');
      return;
    }

    setBusy(true);
    setErrorMsg(null);

    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setStatus(permission === 'denied' ? 'denied' : 'ready');
        return;
      }

      const registration = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;

      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
        }));

      const res = await fetch('/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phoneNumber: userInfo.phoneNumber,
          subscription: subscription.toJSON(),
        }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        throw new Error(json.error || t('通知設定の保存に失敗しました。'));
      }

      setStatus('subscribed');
    } catch (e) {
      console.error('通知の有効化に失敗:', e);
      setErrorMsg(e instanceof Error ? e.message : t('通知の有効化に失敗しました。'));
    } finally {
      setBusy(false);
    }
  };

  const handleInstall = async () => {
    if (!installEvent) return;
    try {
      await installEvent.prompt();
      await installEvent.userChoice;
    } catch (e) {
      console.error('インストールの案内に失敗:', e);
    } finally {
      // 同じイベントは一度しか使えない
      setInstallEvent(null);
    }
  };

  // 見せ方は2段構え。
  //
  //   1回目 … 中央モーダル（背景を暗くする）。予約を終えて初めて
  //            ダッシュボードへ来たとき、まずここで気づいてもらう。
  //   ×で閉じたあと … 帯に降格。閉じるボタンは無く、済むまで居座る。
  //
  // 学校からのお知らせ（announcements）は「読んだら終わり」なので
  // 閉じたらそれきりだが、こちらは**やってもらう作業**の案内なので消さない。
  // 完全に閉じられるようにすると、面倒がって閉じたまま
  // 通知が一生届かない生徒が出る。
  //
  // 作業が済めば status が変わり、帯ごと自動的に消える。
  const box = (children: React.ReactNode) => {
    const inner = (
      <>
        <div className="lb">Notice</div>
        {children}
        {errorMsg && <p className="err">{errorMsg}</p>}
      </>
    );

    if (dismissed) {
      return (
        <div className="po">
          <style dangerouslySetInnerHTML={{ __html: CSS }} />
          {inner}
        </div>
      );
    }

    return (
      <div className="po-ovl" onClick={dismiss}>
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
        <div className="po-modal" onClick={(e) => e.stopPropagation()}>
          <button className="x" onClick={dismiss} aria-label={t('閉じる')}>
            ✕
          </button>
          {inner}
        </div>
      </div>
    );
  };

  // アプリ内ブラウザ。ここだけは通知より先に片付けてもらう。
  if (status === 'in-app-browser') {
    const canRedirect = inApp === 'line' || isAndroid();

    return box(
      <>
        <p>
          {t('いまLINEなどのアプリの中で開いています。この状態では通知を受け取れず、予約の情報も別々に保存されます。')}
        </p>
        {canRedirect ? (
          <button className="po-btn" onClick={() => openExternally(inApp)}>
            {t('ブラウザで開き直す')}
          </button>
        ) : (
          <ul className="steps">
            <li>{t('右上の「…」を押す')}</li>
            <li>{t('「ブラウザで開く」（Safariで開く）を選ぶ')}</li>
          </ul>
        )}
      </>
    );
  }

  // 通知に関して案内することが無い状態
  if (status === 'checking' || status === 'unsupported' || status === 'subscribed') {
    // 通知は済んでいても、Android でまだ入れていないなら勧める価値はある
    if (installEvent && !isStandalone()) {
      return box(
        <>
          <p>{t('ホーム画面に追加すると、アプリのように開けます。')}</p>
          <button className="po-btn quiet" onClick={handleInstall}>
            {t('ホーム画面に追加する')}
          </button>
        </>
      );
    }
    return null;
  }

  if (status === 'needs-standalone') {
    return box(
      <>
        <p>
          <b>{t('iPhoneで通知を受け取るには、ホーム画面に追加してください。')}</b>
          {t('この操作をしないと、iPhoneでは通知を受け取れません。')}
        </p>
        <ul className="steps">
          <li>{t('画面下の「共有」ボタン（□に↑）を押す')}</li>
          <li>{t('「ホーム画面に追加」を選ぶ')}</li>
          <li>{t('追加されたアイコンから開き直す')}</li>
        </ul>
      </>
    );
  }

  if (status === 'needs-register') {
    return box(
      <>
        <p>
          {t('通知を受け取るには、電話番号を登録してください。お弁当の予約より先に、通知だけ登録できます。')}
        </p>

        <input
          className="po-phone-input"
          type="tel"
          inputMode="numeric"
          placeholder="09012345678"
          value={quickPhone}
          onChange={(e) => setQuickPhone(e.target.value)}
          onBlur={() => setQuickPhoneTouched(true)}
        />

        {quickPhoneError && <p className="err">{quickPhoneError}</p>}

        <button className="po-btn" onClick={handleQuickRegister}>
          {t('電話番号を登録する')}
        </button>
      </>
    );
  }

  if (status === 'denied') {
    return box(
      <p>
        {t('通知がブロックされています。ブラウザの設定でこのサイトの通知を「許可」に変更してください。')}
      </p>
    );
  }

  // status === 'ready'
  return box(
    <>
      <p>{t('お弁当の受け取り忘れを防ぐため、通知をオンにしておくことをおすすめします。')}</p>
      <button className="po-btn" onClick={handleEnable} disabled={busy}>
        {busy ? t('設定中...') : t('通知をオンにする')}
      </button>

      {/* Android は通知だけなら追加不要なので、あくまで任意のおすすめ */}
      {installEvent && !isStandalone() && (
        <button className="po-btn quiet" onClick={handleInstall}>
          {t('ホーム画面に追加する')}
        </button>
      )}
    </>
  );
}
