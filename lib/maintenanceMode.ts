import 'server-only';

import { supabaseAdmin } from './supabaseAdmin';

/**
 * 手動のメンテナンスモード（sql/28_maintenance_mode.sql）。
 *
 * ON中は proxy.ts が生徒側の画面を /maintenance に差し替える。
 * ON/OFFは /dev/maintenance（開発者専用ページ）から切り替える。
 */

const CACHE_MS = 10_000;
let cached: { value: boolean; at: number } | null = null;

export async function isMaintenanceOn(): Promise<boolean> {
  // ローカルのテスト用の逃げ道。
  //
  // メンテナンスのON/OFFはDBに1つしか無いので、ONのあいだは
  // 手元の `npm run dev` でも全画面がメンテナンス画面になり、何も確かめられない。
  // かといってローカルからOFFにすると、同じDBを見ている本番まで開いてしまう。
  //
  // **本番では効かない。** `next start` は NODE_ENV=production で動くので、
  // サーバー側でうっかりこの変数を設定しても、メンテナンスは外れない。
  if (process.env.NODE_ENV !== 'production' && process.env.SKIP_MAINTENANCE === '1') {
    return false;
  }

  if (cached && Date.now() - cached.at < CACHE_MS) return cached.value;

  try {
    const { data, error } = await supabaseAdmin
      .from('maintenance_mode')
      .select('enabled')
      .eq('id', 1)
      .maybeSingle();

    if (error) throw error;

    const value = data?.enabled === true;
    cached = { value, at: Date.now() };
    return value;
  } catch (e) {
    console.error('メンテナンスモード確認エラー:', e);
    // DB確認に失敗したときは、サイトを止めない方を優先する
    return cached?.value ?? false;
  }
}

export async function setMaintenanceMode(enabled: boolean): Promise<void> {
  const { error } = await supabaseAdmin
    .from('maintenance_mode')
    .update({ enabled, updated_at: new Date().toISOString() })
    .eq('id', 1);

  if (error) throw error;

  cached = { value: enabled, at: Date.now() };
}

/** proxy.ts が「この画面は差し替えたもの」と伝えるための目印（lib/openDate.tsのGATE_HEADERと同じ役割） */
export const MAINTENANCE_GATE_HEADER = 'x-bento-maintenance-gate';

/**
 * メンテ中でも、作っている側だけが画面を見るためのクッキー。
 *
 * `?preview=1` を付けて開くと付いて、しばらく通れるようになる
 * （公開前の通せんぼ lib/openDate.ts の PREVIEW_COOKIE と同じ考え方。
 * 混ざると片方を消したときにもう片方まで消えるので、名前は分けてある）。
 *
 * メンテは休止期間のあいだ続くので、有効期間は openDate 側より短く7日にしてある。
 * 休止が明けたら、メンテ自体をOFFにするのでクッキーは意味を失う。
 */
export const MAINTENANCE_PREVIEW_COOKIE = 'bento_maint_preview';
export const MAINTENANCE_PREVIEW_MAX_AGE = 60 * 60 * 24 * 7;
