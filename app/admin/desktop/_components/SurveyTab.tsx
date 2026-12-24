import { getDepartmentName, hasGradeAndClass } from '@/lib/departmentData';
import { useSurveyResults } from '../_hooks/useSurveyResults';

const RATING_LABEL: Record<number, string> = {
  1: 'わるい',
  2: '',
  3: 'ふつう',
  4: '',
  5: 'よい',
};

function formatDay(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

// 改善アンケートの結果。
//
// 生徒には予約を確定した直後にだけ聞いている（2回以上注文した人、1人1件）。
// 記入欄は評価が3以下のときだけ出るので、4・5の回答に本文は付かない。
export function SurveyTab() {
  const { data, loading, error } = useSurveyResults();

  const comments = (data?.responses ?? []).filter((r) => r.comment?.trim());
  const max = Math.max(1, ...Object.values(data?.distribution ?? {}));

  return (
    <div>
      {/* 印刷は回答があるときだけ、見出しの右に出す（予約者一覧と同じ場所）。
          改善の担当者へ渡す用。
          長くなってもブラウザが自動でページを分ける。ご意見1件がページをまたがないようにしてある */}
      <div className="nt-h no-print ad-head-row">
        <h2>改善アンケート</h2>
        {data && data.total > 0 && (
          <button className="nt-btn" onClick={() => window.print()}>
            印刷
          </button>
        )}
      </div>

      {data && (
        <div className="ad-printhd">
          <h2>改善アンケートの結果</h2>
          <p>
            回答 {data.total}件 ／ 平均の満足度{' '}
            {data.average !== null ? data.average.toFixed(1) : '—'} ／ 印刷日{' '}
            {new Date().toLocaleDateString('ja-JP')}
          </p>
        </div>
      )}

      {error && <div className="ad-msg">{error}</div>}

      {loading && !data ? (
        <div className="ad-empty">読み込んでいます...</div>
      ) : !data || data.total === 0 ? (
        <div className="ad-empty">まだ回答はありません</div>
      ) : (
        <>
          <div className="ad-two">
            <div className="nt-card ad-sum">
              <div>
                <div className="nm">回答数</div>
              </div>
              <div className="ct">
                {data.total}
                <small>件</small>
              </div>
            </div>

            <div className="nt-card ad-sum">
              <div>
                <div className="nm">平均の満足度</div>
              </div>
              <div className="ct">
                {data.average !== null ? data.average.toFixed(1) : '—'}
                <small>/ 5</small>
              </div>
            </div>
          </div>

          <div className="ad-sv">
            {[5, 4, 3, 2, 1].map((rating) => {
              const count = data.distribution[rating] ?? 0;

              return (
                <div className="row" key={rating}>
                  <div className="lb">
                    <b>{rating}</b>
                    {RATING_LABEL[rating] && <span>{RATING_LABEL[rating]}</span>}
                  </div>

                  <div className="bar">
                    {/* 目盛りはいちばん多い評価を基準にする。
                        回答数で幅が変わらないので、割合の差がそのまま見える。 */}
                    <span style={{ width: `${(count / max) * 100}%` }} />
                  </div>

                  <div className="n">{count}</div>
                </div>
              );
            })}
          </div>

          <div className="nt-h" style={{ marginTop: 34 }}>
            <h2>いただいたご意見</h2>
          </div>

          {comments.length === 0 ? (
            <div className="ad-empty">記入されたご意見はまだありません</div>
          ) : (
            comments.map((r) => (
              <div className="ad-svc" key={r.id}>
                <div className="hd">
                  <span className="r">満足度 {r.rating}</span>
                  <span className="w">
                    {r.user?.name ?? '（退会）'}
                    {r.user?.department && `／${getDepartmentName(r.user.department)}`}
                    {r.user?.grade && hasGradeAndClass(r.user.department) && ` ${r.user.grade}`}
                  </span>
                  <span className="d">{formatDay(r.created_at)}</span>
                </div>
                <p>{r.comment}</p>
              </div>
            ))
          )}
        </>
      )}
    </div>
  );
}
