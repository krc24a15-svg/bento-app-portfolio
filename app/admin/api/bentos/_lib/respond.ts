import { NextResponse } from 'next/server';

/**
 * 断るときの返事。
 * extra には、画面が判断に使う値（reason や needsConfirmation など）を入れる。
 */
export function fail(error: string, status: number, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ success: false, ...extra, error }, { status });
}

/** うまくいったときの返事 */
export function ok(data: Record<string, unknown>) {
  return NextResponse.json({ success: true, ...data });
}
