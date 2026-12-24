import 'server-only';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// サーバー専用の Supabase クライアント。
//
// service_role キーは RLS を無視して全データにアクセスできる。
// ブラウザに漏れると全生徒の個人情報が抜かれるので、
// 'server-only' を import して、クライアントコンポーネントから
// 誤って読み込まれた場合はビルドエラーになるようにしてある。
//
// このキーは絶対に NEXT_PUBLIC_ を付けないこと。

let cached: SupabaseClient | null = null;

function getClient(): SupabaseClient {
  if (cached) return cached;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL が設定されていません。');
  }

  if (!serviceRoleKey) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY が設定されていません。' +
        'Supabase ダッシュボード → Project Settings → API Keys から取得して環境変数に追加してください。'
    );
  }

  cached = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      // サーバー間通信なのでセッションは持たない
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cached;
}

// 実際に使われるまで生成を遅らせる。
// モジュール読み込み時にキーを要求すると、環境変数が無い環境で
// ビルド自体が失敗してしまうため（設定漏れはリクエスト時に知らせる）。
export const supabaseAdmin = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    const client = getClient();
    const value = Reflect.get(client as object, prop, client);
    return typeof value === 'function' ? value.bind(client) : value;
  },
});
