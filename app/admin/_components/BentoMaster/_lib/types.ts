export type Bento = {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
  is_available: boolean;
};

export type Slot = {
  groupCode: string;
  slotNo: number;
  menuSlotId: string | null;
  bentoId: string | null;
  name: string;
  price: number;
  imageUrl: string | null;
  isAvailable: boolean;
  dirty?: boolean;
};

export type EditingBento = { name: string; price: number; isAvailable: boolean };

export const GROUPS = ['A', 'B', 'C', 'D', 'E'];

/**
 * この画面の中のページ。
 *
 *   slots  … 献立設定。A〜E の各枠にどの弁当を置くか（枠数は可変。既定4・上限5）
 *   bentos … 登録済み弁当。弁当そのものの追加・編集・写真
 *
 * 以前は1画面に縦に並べていたが、枠が20個あるので
 * 「登録済み弁当」までスクロールが長く、写真を入れるだけでも遠かった。
 * やることが別（配置する／弁当を用意する）なので分けている。
 */
export type Page = 'slots' | 'bentos';
