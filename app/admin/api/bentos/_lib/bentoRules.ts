// 弁当マスタと献立の枠に共通する決まりごと。
// データベースを使わないものだけを置く（tests/bentoRules.test.mts で確かめる）。

/** 献立のグループ。A→B→C→D→E の順に販売日ごとに進む */
export const GROUPS = ['A', 'B', 'C', 'D', 'E'] as const;

export type GroupCode = (typeof GROUPS)[number];

export function isGroupCode(value: string): value is GroupCode {
  return (GROUPS as readonly string[]).includes(value);
}

/** 写真の置き場（Supabase Storage のバケット）。登録・差し替え・削除で同じものを使う */
export const BUCKET = 'bento-images';

/** 弁当を返すときの列 */
export const BENTO_COLUMNS = 'id, name, price, image_url, is_available';

export type BentoRow = {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
  is_available: boolean;
};

/**
 * 値段を読む。0円以上の数なら、小数を切り捨てて返す。読めなければ null。
 * 事務の方が「450.5」のように打っても、1円未満は扱わない。
 */
export function parsePrice(raw: unknown): number | null {
  const price = Number(raw);
  if (!Number.isFinite(price) || price < 0) return null;
  return Math.floor(price);
}

/**
 * 公開URLから、バケット内のファイル名を取り出す。
 *
 * 保存してあるのは
 *   https://xxxx.supabase.co/storage/v1/object/public/bento-images/bento-<id>-<時刻>.jpg
 * という形の公開URL。消すにはバケット内のパス（最後の bento-....jpg）が要る。
 *
 * 03_seed.sql で入れた古い弁当は '/images/a1.jpg' のような
 * public/ 直下の静的ファイルを指している。これはリポジトリの一部なので消さない。
 * バケット名が含まれないURLは null を返して、消す対象から外す。
 */
export function storageObjectPath(imageUrl: string | null): string | null {
  if (!imageUrl) return null;

  const marker = `/${BUCKET}/`;
  const at = imageUrl.indexOf(marker);
  if (at < 0) return null;

  const path = imageUrl.slice(at + marker.length).split('?')[0];
  return path || null;
}
