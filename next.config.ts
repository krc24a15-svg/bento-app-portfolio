import path from "path";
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
