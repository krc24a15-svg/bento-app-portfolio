import { supabase } from '@/lib/supabaseClient';

// 注文画面（日付選択 → その日のお品書き）で共有する定義。
//
// 以前は page.tsx が型と季節設定を持っていたが、
// 画面を日付選択とお品書きの2つに分けたため、
// どちらからも参照できるようここへ移した。

export type Bento = {
  id: string;
  name: string;
  price: number;
  image: string;
  /** ひとこと説明。未入力なら空文字 */
  description: string;
};

export type SeasonConfig = {
  name: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  buttonGradient: string;
  accentBorder: string;
};

export const SEASONS: Record<string, SeasonConfig> = {
  spring: {
    name: 'spring',
    badgeBg: 'bg-pink-950/60',
    badgeText: 'text-pink-300',
    badgeBorder: 'border-pink-500/30',
    buttonGradient: 'from-pink-600 via-rose-500 to-fuchsia-600 shadow-pink-950/50',
    accentBorder: 'border-pink-500/30',
  },
  summer: {
    name: 'summer',
    badgeBg: 'bg-sky-950/60',
    badgeText: 'text-sky-300',
    badgeBorder: 'border-sky-500/30',
    buttonGradient: 'from-sky-600 via-cyan-500 to-blue-600 shadow-sky-950/50',
    accentBorder: 'border-sky-500/30',
  },
  autumn: {
    name: 'autumn',
    badgeBg: 'bg-amber-950/60',
    badgeText: 'text-amber-300',
    badgeBorder: 'border-amber-500/30',
    buttonGradient: 'from-amber-600 via-orange-500 to-red-600 shadow-orange-950/50',
    accentBorder: 'border-amber-500/30',
  },
  winter: {
    name: 'winter',
    badgeBg: 'bg-slate-900/80',
    badgeText: 'text-blue-200',
    badgeBorder: 'border-blue-400/30',
    buttonGradient: 'from-slate-600 via-zinc-500 to-gray-700 shadow-slate-950/50',
    accentBorder: 'border-blue-300/30',
  },
};

// 注文まわりの画面で使う季節。ここを変えると日付選択とお品書きが揃って変わる。
export const MENU_SEASON = SEASONS.autumn;

type SlotBento = {
  id: string;
  name: string;
  price: number;
  description: string | null;
  image_url: string | null;
  is_available: boolean;
};

function emptyGroups(): Record<string, Bento[]> {
  return { A: [], B: [], C: [], D: [], E: [] };
}

function toBento(row: SlotBento): Bento {
  return {
    id: row.id,
    name: row.name,
    price: row.price,
    image: row.image_url || '/images/placeholder.jpg',
    description: row.description ?? '',
  };
}

/**
 * 提供中の弁当を献立グループ（A〜E）ごとにまとめて返す。
 *
 * 配置の正は menu_slots。管理画面の「配置を保存」もここへ書いている。
 *
 * bentos にも group_code / slot_no の列があるが、これは menu_slots へ
 * 分離する前の名残で、同期されていない。以前はこちらを読んでいたため、
 * 管理画面で配置した献立が生徒側に出ず、写真も「枠に居る別の弁当」に
 * 付いてしまっていた。参照しないこと。
 *
 * menu_slots は同じ弁当を複数の枠に置ける（例：ハンバーグ弁当が A1・D1・E3）。
 * bentos.group_code は1行1枠しか持てないので、そもそも表現できない。
 */
export async function fetchBentoGroups(): Promise<Record<string, Bento[]>> {
  const grouped = emptyGroups();

  const { data, error } = await supabase
    .from('menu_slots')
    .select(
      'group_code, slot_no, bento:bentos(id, name, price, description, image_url, is_available)'
    )
    .order('group_code', { ascending: true })
    .order('slot_no', { ascending: true });

  if (error) {
    console.error('献立配置（menu_slots）の取得エラー:', error);
    return fetchBentoGroupsLegacy();
  }

  (data ?? []).forEach((row) => {
    const groupKey = (row.group_code || '').toUpperCase();
    if (!grouped[groupKey]) return;

    // to-one のリレーションだが、型上は配列に見えることがある
    const bento = (Array.isArray(row.bento) ? row.bento[0] : row.bento) as
      | SlotBento
      | null;

    if (!bento || !bento.is_available) return;

    grouped[groupKey].push(toBento(bento));
  });

  return grouped;
}

/**
 * 旧方式（bentos.group_code / slot_no）での取得。
 *
 * menu_slots に匿名の読み取り権限が付いていない環境では
 * 上の取得が permission denied になる。そのときに画面を
 * 真っ白にしないための保険。
 *
 * **権限を付ければ通らなくなる経路**（sql/15_menu_slots_rls.sql を実行する）。
 * ここを通っているあいだは、管理画面と違う献立が出ている可能性がある。
 */
async function fetchBentoGroupsLegacy(): Promise<Record<string, Bento[]>> {
  const grouped = emptyGroups();

  console.warn(
    '[menu] menu_slots を読めないため、旧方式（bentos.group_code）で表示しています。' +
    ' sql/15_menu_slots_rls.sql を実行してください。' +
    ' このあいだ、管理画面の配置と表示がずれている可能性があります。'
  );

  const { data, error } = await supabase
    .from('bentos')
    .select('id, name, price, description, image_url, group_code, slot_no, is_available')
    .eq('is_available', true)
    .order('slot_no', { ascending: true });

  if (error) {
    console.error('Supabaseデータ取得エラー:', error);
    return grouped;
  }

  (data ?? []).forEach((item) => {
    const groupKey = (item.group_code || '').toUpperCase();
    if (!grouped[groupKey]) return; // 枠未設定の弁当は表示しない

    grouped[groupKey].push(toBento(item as SlotBento));
  });

  return grouped;
}
