// 電話番号が「見つからなかった」ことで止める回数制限。
//
// 生徒の予約は電話番号で照会・変更・キャンセルできる。
// 番号を順に変えて試せば、他人の予約を探し当てられてしまう。
//
// ただし学校では、多くの生徒が同じ Wi-Fi から使うので、外からは同じ住所（IP）に見える。
// 単純に回数で止めると、昼休みに普通の生徒まで止まってしまう。
// そこで、外れた番号の「種類」だけを数える。総当たりは毎回ちがう番号を試すので
// すぐ上限に届くが、普通の生徒はめったに外れない。
// まだ注文していない生徒の予約画面は、自分の番号で10秒ごとに照会して毎回外れるが、
// 同じ番号なので1つとしか数えない。
//
// 回数はこのサーバーの記憶の中に置いている。サーバーを再起動すると消え、
// サーバーを何台も並べると1台ずつ別に数える。学校のサーバー1台なら、これで足りる。

type Entry = { misses: Set<string>; resetAt: number };

export type MissLimiter = {
  /** 止めている最中なら、あと何秒で解けるか。止めていなければ null */
  blockedFor(key: string, now?: number): number | null;
  /** 外れた1回を数える。what が前と同じなら数を増やさない */
  recordMiss(key: string, what: string, now?: number): void;
};

// 記憶が増え続けないよう、この数を超えたら期限切れのものを掃除する
const SWEEP_AT = 5_000;

export function createMissLimiter(options: { limit: number; windowMs: number }): MissLimiter {
  const entries = new Map<string, Entry>();

  const current = (key: string, now: number): Entry | undefined => {
    const entry = entries.get(key);
    if (entry && entry.resetAt <= now) {
      entries.delete(key);
      return undefined;
    }
    return entry;
  };

  return {
    blockedFor(key, now = Date.now()) {
      const entry = current(key, now);
      if (!entry || entry.misses.size < options.limit) return null;
      return Math.ceil((entry.resetAt - now) / 1000);
    },

    recordMiss(key, what, now = Date.now()) {
      const entry = current(key, now);
      if (entry) {
        // 上限に届いたら、それ以上は覚えなくてよい
        if (entry.misses.size < options.limit) entry.misses.add(what);
        return;
      }

      if (entries.size >= SWEEP_AT) {
        for (const [k, e] of entries) {
          if (e.resetAt <= now) entries.delete(k);
        }
      }
      entries.set(key, { misses: new Set([what]), resetAt: now + options.windowMs });
    },
  };
}

/**
 * 送り主の住所（IP）。
 *
 * 前に別のサーバー（リバースプロキシ）を置くと、そのサーバーが本当の住所を
 * x-forwarded-for の最後に書き足す。先頭は送り主が好きに書けるので、最後を使う。
 * 前に何も置かずに公開すると、ここも送り主が書き換えられる点に注意。
 */
export function clientAddress(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const last = forwarded.split(',').map((s) => s.trim()).filter(Boolean).pop();
    if (last) return last;
  }
  return headers.get('x-real-ip')?.trim() || 'unknown';
}

// ── 電話番号で人を探すAPI（予約の照会・変更・キャンセル、アンケート）で共有する ──
// 同じ住所から10分に20種類の番号が外れたら、残りの時間は断る。

const phoneMisses = createMissLimiter({ limit: 20, windowMs: 10 * 60 * 1000 });

export const PHONE_BLOCKED_MESSAGE =
  '電話番号の確認に何度も失敗したため、しばらく受け付けを止めています。時間をおいてお試しください。';

/** 止めている最中なら、あと何秒で解けるか。止めていなければ null */
export function phoneLookupBlockedFor(headers: Headers): number | null {
  return phoneMisses.blockedFor(clientAddress(headers));
}

/** 番号（や番号と予約の組み合わせ）が外れたことを記録する */
export function recordPhoneMiss(headers: Headers, what: string): void {
  phoneMisses.recordMiss(clientAddress(headers), what);
}
