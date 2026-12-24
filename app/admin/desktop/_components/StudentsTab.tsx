import { useMemo, useState, type ReactNode } from 'react';
import { isNoShow, isOrderable } from '@/utils/schedule';
import { getDepartmentName, hasGradeAndClass } from '@/lib/departmentData';
import { BUILDINGS } from '@/app/confirm/_lib/constants';
import { AdminOrder } from '../_lib/types';
import { formatJaDate } from '../_lib/dateHelpers';
import { useAdminCancel } from '../_hooks/useAdminCancel';

type Props = {
  selectedDate: string;
  /** 受取日の選択。見出しのすぐ下に置く */
  datePicker: ReactNode;
  filteredHistory: AdminOrder[];
  bentoSummary: Record<string, number>;
  onOrderCanceled: () => void | Promise<void>;
};

export function StudentsTab({
  selectedDate,
  datePicker,
  filteredHistory,
  bentoSummary,
  onOrderCanceled,
}: Props) {
  const [bentoFilter, setBentoFilter] = useState('');
  const [buildingFilter, setBuildingFilter] = useState('');

  const studentRows = useMemo(
    () =>
      filteredHistory
        .filter((o) => !bentoFilter || (o.bento?.name || '不明な弁当') === bentoFilter)
        .filter((o) => !buildingFilter || o.pickup_location === buildingFilter)
        .sort((a, b) => {
          const byBento = (a.bento?.name || '').localeCompare(b.bento?.name || '', 'ja');
          if (byBento !== 0) return byBento;
          return (a.user?.name || '').localeCompare(b.user?.name || '', 'ja');
        }),
    [filteredHistory, bentoFilter, buildingFilter]
  );

  const studentTotal = useMemo(
    () => studentRows.reduce((sum, o) => sum + (o.quantity || 0), 0),
    [studentRows]
  );

  // 号館ごとの個数。ボタンに出す
  const buildingSummary = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of filteredHistory) {
      const key = o.pickup_location || '（未設定）';
      map.set(key, (map.get(key) ?? 0) + (o.quantity || 0));
    }
    return map;
  }, [filteredHistory]);

  // 「全部のお弁当」ボタンに出す合計個数
  const bentoTotal = useMemo(
    () => Object.values(bentoSummary).reduce((sum, n) => sum + n, 0),
    [bentoSummary]
  );

  const { cancelingId, cancelBusyId, askCancel, cancelAsk, confirmCancel } =
    useAdminCancel(onOrderCanceled);

  // その日に予約が1件でもあるか。0件の日は印刷も絞り込みも要らない
  const hasOrders = filteredHistory.length > 0;

  // 見出しの行。印刷は脇役なので、線のボタンにして右端へ置く。
  // 以前は画面でいちばん目立つ黒いボタンで、主役の一覧より先に目に入っていた。
  const head = (
    <div className="nt-h no-print ad-head-row">
      <h2>予約者一覧</h2>
      {selectedDate && hasOrders && (
        <button className="nt-btn" onClick={() => window.print()}>
          印刷
        </button>
      )}
    </div>
  );

  // 選べる受取日が無いときは、絞り込みや一覧を出しても意味が無いので出さない
  if (!selectedDate) {
    return (
      <div>
        {head}
        {datePicker}
      </div>
    );
  }

  // 予約0件の日は、絞り込み（全部0個）を並べず、0件であることだけを出す
  if (!hasOrders) {
    return (
      <div>
        {head}
        {datePicker}
        <div className="ad-empty ad-empty-gap">{formatJaDate(selectedDate)}の予約はありません</div>
      </div>
    );
  }

  return (
    <div>
      {head}
      {datePicker}

      <div className="ad-filter no-print">
        <div className="f">
          <span className="nt-label" id="ad-bento-filter">
            お弁当でしぼる
          </span>

          <div className="ad-bento-chips" role="group" aria-labelledby="ad-bento-filter">
            <button
              type="button"
              className={`ad-notice-fil${bentoFilter === '' ? ' on' : ''}`}
              onClick={() => setBentoFilter('')}
            >
              全部のお弁当 {bentoTotal}個
            </button>

            {Object.entries(bentoSummary).map(([name, count]) => (
              <button
                key={name}
                type="button"
                className={`ad-notice-fil${bentoFilter === name ? ' on' : ''}`}
                onClick={() => setBentoFilter(name)}
              >
                {name} {count}個
              </button>
            ))}
          </div>
        </div>

        <div className="f">
          <span className="nt-label" id="ad-building-filter">
            号館でしぼる
          </span>

          <div className="ad-bento-chips" role="group" aria-labelledby="ad-building-filter">
            <button
              type="button"
              className={`ad-notice-fil${buildingFilter === '' ? ' on' : ''}`}
              onClick={() => setBuildingFilter('')}
            >
              全部の号館
            </button>

            {BUILDINGS.map((b) => (
              <button
                key={b}
                type="button"
                className={`ad-notice-fil${buildingFilter === b ? ' on' : ''}`}
                onClick={() => setBuildingFilter(b)}
              >
                {b} {buildingSummary.get(b) ?? 0}個
              </button>
            ))}
          </div>
        </div>

        <div className="cnt">
          該当
          <b>{studentRows.length}</b>
          件 ／ 合計
          <b>{studentTotal}</b>個
        </div>
      </div>

      <div className="ad-printhd">
        <h2>予約者一覧</h2>
        <p>
          受取日：{selectedDate ? formatJaDate(selectedDate) : '—'}
          {bentoFilter ? ` ／ 対象：${bentoFilter}` : ''}
          {buildingFilter ? ` ／ ${buildingFilter}` : ''} ／ {studentRows.length}件（
          {studentTotal}個）
        </p>
      </div>

      {studentRows.length === 0 ? (
        <div className="ad-empty">
          {bentoFilter
            ? `${bentoFilter} の予約はありません`
            : selectedDate
              ? `${formatJaDate(selectedDate)}の予約はありません`
              : '受け取れる日がありません'}
        </div>
      ) : (
        <div className="ad-list">
          <table>
            <thead>
              <tr>
                <th>番号</th>
                <th>予約者</th>
                <th>連絡先</th>
                <th>お弁当</th>
                <th>受取場所</th>
                <th>状態</th>
                <th className="no-print">操作</th>
              </tr>
            </thead>

            <tbody>
              {studentRows.map((o) => (
                <tr
                  key={o.id}
                  className={
                    o.status === 'completed'
                      ? 'is-done'
                      :
                        isNoShow(o.pickup_date || selectedDate, o.status)
                        ? 'is-noshow'
                        : undefined
                  }
                >
                  <td>
                    {o.reservation_code ? (
                      <span className="code">{o.reservation_code}</span>
                    ) : (
                      <span className="none">—</span>
                    )}
                  </td>

                  <td>
                    <div className="nm">{o.user?.name || '（名前未登録）'}</div>
                    <div className="sub">
                      {[
                        getDepartmentName(o.user?.department),
                        // 教員は学年・クラスを出さない（以前は「教員 ／ - ／ -組」と出ていた）
                        ...(hasGradeAndClass(o.user?.department)
                          ? [o.user?.grade, o.user?.class_name && `${o.user.class_name}組`]
                          : []),
                      ]
                        .filter(Boolean)
                        .join(' ／ ') || '—'}
                    </div>
                  </td>

                  <td>
                    {o.user?.phone_number ? (
                      <a className="tel" href={`tel:${o.user.phone_number}`}>
                        {o.user.phone_number}
                      </a>
                    ) : (
                      <span className="none">未登録</span>
                    )}
                  </td>

                  {/* 数量の列は置かない。ほとんどが1個で「1」が並ぶだけだったため。
                      2個以上のときだけ名前の横に「×3」と太字で出し、多く渡す人が目に入るようにする */}
                  <td>
                    {o.bento?.name || '—'}
                    {(o.quantity || 0) >= 2 && <b className="ad-qty">×{o.quantity}</b>}
                  </td>
                  <td>{o.pickup_location || '—'}</td>

                  <td className="st">
                    <span
                      className={`nt-tag${
                        o.status === 'completed'
                          ? ''
                          : isNoShow(o.pickup_date || selectedDate, o.status)
                            ? ' warn'
                            : ' quiet'
                      }`}
                    >
                      {o.status === 'completed' ? '受取済み' : '未受取'}
                    </span>
                  </td>

                  {/* 事務からの取り消し。スマホを忘れた・壊した生徒の救済用なので、
                      締切前かつ未受取のときだけ出す。
                      締切後に取り消されると発注済みの弁当が余る。 */}
                  <td className="no-print">
                    {o.status === 'completed' ? (
                      <span className="none">—</span>
                    ) : !isOrderable(o.pickup_date || '') ? (
                      <span className="none">受付終了</span>
                    ) : cancelingId === o.id ? (
                      <span className="ad-cancel-ask">
                        <button
                          type="button"
                          className="nt-btn nt-btn-danger"
                          disabled={cancelBusyId === o.id}
                          onClick={() => confirmCancel(o.id)}
                        >
                          {cancelBusyId === o.id ? '取消中...' : '本当に取り消す'}
                        </button>

                        <button
                          type="button"
                          className="nt-btn nt-btn-quiet"
                          disabled={cancelBusyId === o.id}
                          onClick={cancelAsk}
                        >
                          やめる
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="nt-btn nt-btn-quiet"
                        onClick={() => askCancel(o.id)}
                      >
                        取り消す
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
