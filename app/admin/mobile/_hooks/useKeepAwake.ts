import { useEffect, useState } from 'react';

/**
 * 受け渡し中に画面が消えないようにする（Screen Wake Lock API）。
 *
 * 昼休みのあいだ片手で持ちっぱなしにする画面なので、
 * 数十秒ごとにスリープされると、そのたびに開き直すことになる。
 *
 * 【HTTPSでないと使えない】
 * このAPIは「安全なコンテキスト」（https:// か localhost）でしか動かない。
 * 学内サーバーは http:// なので、**いまの本番では使えない**。
 * 使えないときは画面に「自動ロックを切ってください」と出す（ReceiveActions）。
 * 友達がサーバーをHTTPSにしたら、何も変えなくてもこちらに切り替わる。
 *
 * 戻り値の held は「いま画面が消えないようにできているか」。
 */
export function useKeepAwake(active: boolean) {
  const [held, setHeld] = useState(false);

  useEffect(() => {
    // navigator.wakeLock は対応していないブラウザでは無い（型にもまだ無い環境がある）
    const wakeLock = (navigator as Navigator & { wakeLock?: WakeLockNavigator }).wakeLock;
    // 使わないときは何もしない。held は、最初は false で、止めたときは下の片付けで false に戻る
    if (!active || !wakeLock) return;

    let sentinel: WakeLockHandle | null = null;
    let stopped = false;

    const request = async () => {
      if (stopped || document.visibilityState !== 'visible') return;
      try {
        sentinel = await wakeLock.request('screen');
        setHeld(true);
        // 画面を消したり他のアプリへ行くと解除されるので、戻ってきたら取り直す
        sentinel.addEventListener?.('release', () => setHeld(false));
      } catch {
        // 端末が省電力モードのときなどは断られる。そのときは何もしない
        setHeld(false);
      }
    };

    const onWake = () => {
      if (document.visibilityState === 'visible') request();
    };

    request();
    document.addEventListener('visibilitychange', onWake);

    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', onWake);
      sentinel?.release?.().catch(() => {});
      setHeld(false);
    };
  }, [active]);

  return active && held;
}

type WakeLockHandle = {
  release?: () => Promise<void>;
  addEventListener?: (type: 'release', listener: () => void) => void;
};

type WakeLockNavigator = {
  request: (type: 'screen') => Promise<WakeLockHandle>;
};
