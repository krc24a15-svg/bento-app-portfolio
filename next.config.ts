import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 写真アップロードの加工で木目テクスチャを読むので、
  // デプロイ時にこのファイルを関数側へ同梱させる。
  // （public/ は静的配信用で、サーバー処理からは読めないことがある）
  outputFileTracingIncludes: {
    '/admin/api/bentos/image': ['./public/images/wood.jpg'],
  },

  experimental: {
    proxyClientMaxBodySize: '30mb',
  },

  images: {
    // 弁当写真は Supabase Storage から配信する
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },

  // すべての画面とAPIに付ける、ブラウザへの安全の指示。
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          // ほかのサイトの枠（iframe）の中に表示させない。
          // 罠のページに管理画面を透明に重ねて、［削除］などを押させる攻撃
          // （クリックジャッキング）を防ぐ。このアプリは自分の画面を枠で使っていない。
          // frame-ancestors が新しい書き方、X-Frame-Options は古いブラウザ向け。
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
          { key: 'X-Frame-Options', value: 'DENY' },
          // 届いたファイルの種類を、ブラウザに推測させない
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // ほかのサイトへ移るとき、今のアドレス（電話番号を含む照会など）を渡さない
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },

  turbopack: {
    root: __dirname,
  },

  // スマホ実機から LAN 経由で開発サーバーに繋ぐために必要。
  // Next.js は /_next/* などの開発用リソースへの別オリジンからの
  // アクセスを既定でブロックするため、許可するホストを明示する。
  // （許可されるのは既定で localhost と -H で指定したホストのみ）
  // パターンは '.' 区切りで照合されるので IP のワイルドカードが使える。
  // 開発時のみ有効な設定で、本番ビルドには影響しない。
  allowedDevOrigins: [
    '192.168.*.*', // 家庭内 LAN / テザリング
    '172.20.*.*',
  ],

  devIndicators: false,
};

export default nextConfig;
