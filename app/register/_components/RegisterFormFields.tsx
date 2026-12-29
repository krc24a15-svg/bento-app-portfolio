'use client';

import { ChalkFlowerCorner } from '@/app/_components/ChalkFlowerCorner';
import { ChalkBirdCorner } from '@/app/_components/ChalkBirdCorner';
import { departmentData } from '@/lib/departmentData';
import { RegisterFormState } from '../_hooks/useRegisterForm';
import { useT } from '@/app/_lib/i18n/useT';

type Props = {
  form: RegisterFormState;
};

export function RegisterFormFields({ form }: Props) {
  const t = useT();

  const {
    name,
    setName,
    phoneNumber,
    setPhoneNumber,
    department,
    grade,
    className,
    setClassName,
    availableGrades,
    availableClasses,
    showGradeAndClass,
    handleDepartmentChange,
    handleGradeChange,
    handleSubmit,
    nameError,
    phoneError,
    onNameBlur,
    onPhoneBlur,
  } = form;

  return (
    <form className="rg-sec" onSubmit={handleSubmit}>
      <div className="board-sech">
        <h2>Your Name</h2>
        <span>{t('おなまえ')}</span>
      </div>
      <p className="rg-lead">{t('受取時の確認と、取りに来られていないときの連絡に使います。')}</p>

      <div className="board-divwrap">
        <ChalkFlowerCorner position="dl" />
        <ChalkBirdCorner position="dr" />
        <svg className="board-div" preserveAspectRatio="none" viewBox="0 0 300 10">
          <path d="M2,6 Q80,1 150,6 T298,4" />
        </svg>
      </div>

      <div className="rg-field">
        <label className="rg-label" htmlFor="rg-name">
          <b>{t('氏名')}</b>
          <span className="rg-req">{t('必須')}</span>
        </label>
        <input
          id="rg-name"
          className={`rg-input${nameError ? ' is-bad' : ''}`}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={onNameBlur}
          placeholder={t('山田 太郎')}
          aria-invalid={Boolean(nameError)}
          required
        />
        {nameError && <p className="rg-err">{nameError}</p>}
      </div>

      <div className="rg-field">
        <label className="rg-label" htmlFor="rg-tel">
          <b>{t('電話番号')}</b>
          <span className="rg-req">{t('必須')}</span>
        </label>
        <input
          id="rg-tel"
          className={`rg-input${phoneError ? ' is-bad' : ''}`}
          type="tel"
          inputMode="numeric"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
          onBlur={onPhoneBlur}
          placeholder="09012345678"
          aria-invalid={Boolean(phoneError)}
          required
        />
        {phoneError && <p className="rg-err">{phoneError}</p>}
      </div>

      <div className="rg-field">
        <label className="rg-label" htmlFor="rg-dept">
          <b>{t('学科')}</b>
          <span className="rg-req">{t('必須')}</span>
        </label>
        <div className="rg-selwrap">
          <select
            id="rg-dept"
            className="rg-select"
            value={department}
            onChange={handleDepartmentChange}
            required
          >
            <option value="" disabled>
              {t('学科をえらぶ')}
            </option>
            {Object.entries(departmentData).map(([code, d]) => (
              <option key={code} value={code}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {showGradeAndClass && (
      <div className="rg-row">
        <div className="rg-field">
          <label className="rg-label" htmlFor="rg-grade">
            <b>{t('学年')}</b>
          </label>
          <div className="rg-selwrap">
            <select
              id="rg-grade"
              className="rg-select"
              value={grade}
              onChange={handleGradeChange}
              disabled={!department}
              required
            >
              <option value="" disabled>
                {department ? t('えらぶ') : t('学科が先')}
              </option>
              {availableGrades.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="rg-field">
          <label className="rg-label" htmlFor="rg-class">
            <b>{t('クラス')}</b>
          </label>
          <div className="rg-selwrap">
            <select
              id="rg-class"
              className="rg-select"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              disabled={!grade}
              required
            >
              <option value="" disabled>
                {grade ? t('えらぶ') : t('学年が先')}
              </option>
              {availableClasses.map((c) => (
                <option key={c} value={c}>
                  {c === '-' ? c : t('{c}組', { c })}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
      )}

      <p className="rg-note">
        {t('入力された内容は、弁当の受取確認と緊急の連絡にのみ使用します。')}
        <br />
        {t('電話番号は、予約を確認・変更するときの照合に使います。')}
      </p>
    </form>
  );
}
