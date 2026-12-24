'use client';

import { SurveyPromptState } from '../_hooks/useSurveyPrompt';
import { useT } from '@/app/_lib/i18n/useT';

type Props = {
  survey: SurveyPromptState;
};

const RATINGS = [
  { value: 1, label: 'わるい' },
  { value: 2, label: '' },
  { value: 3, label: 'ふつう' },
  { value: 4, label: '' },
  { value: 5, label: 'よい' },
];

/**
 * 改善アンケート。予約を確定してダッシュボードに戻ったときに出る。
 *
 * 聞くのは満足度1つだけ。低かった人にだけ記入欄を出す。
 * 満足している人にまで書かせると、答えずに閉じられて数字も残らない。
 */
export function SurveyModal({ survey }: Props) {
  const t = useT();

  const { rating, setRating, comment, setComment, sending, error, done, close, submit, needsComment } =
    survey;

  if (done) {
    return (
      <div className="db-modal" onClick={close}>
        <div className="db-card" onClick={(e) => e.stopPropagation()}>
          <h3>Thank you</h3>
          <p className="sub">{t('ご協力 ありがとうございます')}</p>

          <p className="db-note">
            {t('いただいたご意見は、これからの改善に使わせていただきます。')}
          </p>

          <div className="db-modal-actions">
            <button className="db-b db-b-main" onClick={close}>
              {t('閉じる')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="db-modal" onClick={close}>
      <div className="db-card" onClick={(e) => e.stopPropagation()}>
        <h3>Survey</h3>
        <p className="sub">{t('かいぜんアンケート')}</p>

        <p className="db-note">
          {t('改善アンケートにご協力お願いします。')}
          <br />
          {t('いまのお弁当予約の満足度を教えてください。')}
        </p>

        <div className="db-rate">
          {RATINGS.map((r) => (
            <button
              key={r.value}
              type="button"
              className={`db-rate-b${rating === r.value ? ' on' : ''}`}
              aria-pressed={rating === r.value}
              onClick={() => setRating(r.value)}
            >
              <span className="n">{r.value}</span>
              {/* 札は部品の外（RATINGS）で持っているので、出すときに訳す */}
              <span className="l">{r.label ? t(r.label) : ''}</span>
            </button>
          ))}
        </div>

        {/* 満足していない人にだけ聞く。
            満足している人にまで書かせると、答えずに閉じられて数字も残らない。 */}
        {needsComment && (
          <div className="db-rate-why">
            <label htmlFor="survey-comment">{t('どこが不満でしたか？（任意）')}</label>
            <textarea
              id="survey-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={500}
              rows={4}
              placeholder={t('例：受け取りに時間がかかる、えらべるお弁当を増やしてほしい')}
            />
          </div>
        )}

        {error && <p className="db-rate-err">{error}</p>}

        <div className="db-modal-actions">
          <button
            className="db-b db-b-main"
            disabled={rating === null || sending}
            onClick={submit}
          >
            {sending ? t('送っています...') : t('送信する')}
          </button>

          <button className="db-b db-b-ghost" disabled={sending} onClick={close}>
            {t('あとで')}
          </button>
        </div>
      </div>
    </div>
  );
}
