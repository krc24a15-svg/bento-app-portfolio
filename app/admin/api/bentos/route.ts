import { createBento, deleteBento, updateBento } from './_lib/bentoMaster';
import { assignSlot, listMenu } from './_lib/menuSlots';

// ============================================================
// 弁当マスタ・献立配置の管理API（/admin/api/bentos）
//
// ここは受付だけ。中身は役割ごとに _lib/ に分けてある。
//
//   GET    献立の枠と弁当の一覧 … _lib/menuSlots.ts
//   PUT    枠に弁当を置く       … _lib/menuSlots.ts
//   POST   弁当を登録する       … _lib/bentoMaster.ts
//   PATCH  弁当を編集・廃止する … _lib/bentoMaster.ts
//   DELETE 弁当を消す           … _lib/bentoMaster.ts
//
// 値段の読み方や写真の置き場など、DBを使わない決まりは _lib/bentoRules.ts。
// /admin/* は proxy.ts の Basic認証配下
// ============================================================

export async function GET() {
  return listMenu();
}

export async function PUT(request: Request) {
  return assignSlot(request);
}

export async function POST(request: Request) {
  return createBento(request);
}

export async function PATCH(request: Request) {
  return updateBento(request);
}

export async function DELETE(request: Request) {
  return deleteBento(request);
}
