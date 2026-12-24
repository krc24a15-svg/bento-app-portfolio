'use client';

import { useT } from '@/app/_lib/i18n/useT';
type Props = {
  lookupPhone: string;
  onChangePhone: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
};

// 端末に保存が無いときだけ使う照会フォーム。
export function OrderLookupForm({ lookupPhone, onChangePhone, onSubmit }: Props) {
  const t = useT();

  return (
    <form className="db-lookup" onSubmit={onSubmit}>
      <p>
        {t('この端末には予約の情報が保存されていません。')}
        <br />
        {t('登録した電話番号を入力すると、予約を確認できます。')}
      </p>
      <div className="row">
        <input
          type="tel"
          inputMode="numeric"
          value={lookupPhone}
          onChange={(e) => onChangePhone(e.target.value)}
          placeholder="09012345678"
        />
        <button type="submit">{t('照会する')}</button>
      </div>
    </form>
  );
}
