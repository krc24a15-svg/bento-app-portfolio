import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// ブラウザから使う Supabase クライアント。
// 読めるのは献立（bentos）とお知らせ（announcements）だけで、
// 個人情報を含むテーブルは RLS で遮断してある（sql/06_lockdown.sql）。
//
// 実際に使われるまで生成を遅らせている。
// モジュール読み込み時に環境変数を要求すると、変数が未設定の環境で
// ビルド（ページの事前生成）ごと失敗してしまうため。

let cached: SupabaseClient | null = null

function getClient(): SupabaseClient {
  if (cached) return cached

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      'NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY が設定されていません。'
    )
  }

  cached = createClient(supabaseUrl, supabaseAnonKey)
  return cached
}

export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    const client = getClient()
    const value = Reflect.get(client as object, prop, client)
    return typeof value === 'function' ? value.bind(client) : value
  },
})
