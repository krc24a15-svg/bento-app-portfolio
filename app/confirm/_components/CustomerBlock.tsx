'use client';

import { useRouter } from 'next/navigation';
import { UserInfo } from '@/context/OrderContext';
import { getDepartmentName, hasGradeAndClass } from '@/lib/departmentData';
import { useT } from '@/app/_lib/i18n/useT';

type Props = {
  userInfo: UserInfo | null;
};

export function CustomerBlock({ userInfo }: Props) {
  const t = useT();

  const router = useRouter();

  return (
    <div className="cf-block cf-who">
      <div className="lb">Name</div>
      <div className="nm-row">
        <div className="nm">{t('{name} 様', { name: userInfo?.name || t('ゲスト') })}</div>
        <button type="button" className="cf-editname" onClick={() => router.push('/register')}>
          {t('変更')}
        </button>
      </div>
      {userInfo && (
        <div className="sub">
          {getDepartmentName(userInfo.department)}
          {hasGradeAndClass(userInfo.department) && (
            <>
              {userInfo.grade ? ` ／ ${userInfo.grade}` : ''}
              {userInfo.className ? t('{c}組', { c: userInfo.className }) : ''}
            </>
          )}
          {userInfo.phoneNumber ? ` ／ ${userInfo.phoneNumber}` : ''}
        </div>
      )}
    </div>
  );
}
