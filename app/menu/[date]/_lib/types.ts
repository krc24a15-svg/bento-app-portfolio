import { Bento } from '../../_lib/menu';

export type NoticeRow = {
  id?: string | number | null;
  text: string;
  start_date?: string | null;
  end_date?: string | null;
  /** 'high' | 'normal' | 'low'。未設定は通常扱い（app/_lib/notice.ts） */
  priority?: string | null;
  created_at?: string | null;
};

export type Slide = { kind: 'bento'; bento: Bento } | { kind: 'random' };
