type Props = {
  todayLabel: string;
  /** 画面が消えないようにできているか（useKeepAwake） */
  awake: boolean;
  pendingCount: number;
  completedCount: number;
  totalCount: number;
  pendingStudentCount: number;
  sendingPush: boolean;
  onSendPush: () => void;
  onShowCallList: () => void;
};

export function ReceiveActions({
  todayLabel,
  awake,
  pendingCount,
  completedCount,
  totalCount,
  pendingStudentCount,
  sendingPush,
  onSendPush,
  onShowCallList,
}: Props) {
  return (
    <div className="mb-top">
      <h1 className="mb-day">本日{todayLabel}の受取</h1>

      <p className="mb-remain">
        未受取 <b>{pendingCount}</b>
        <span className="sep">／</span>
        受取済 {completedCount}
        <span className="sep">／</span>
        全部で {totalCount}
      </p>

      {/* 画面が消えると、そのたびに開き直すことになる。
          Wake Lock が使えない端末・HTTPSでないサーバーでは、自動ロックを切ってもらう */}
      <p className={`mb-awake${awake ? ' on' : ''}`}>
        {awake
          ? '受け渡しのあいだ、画面は消えません'
          : 'スマホの設定で「自動ロック」を切っておくと、画面が消えません'}
      </p>

      <div className="mb-acts">
        <button
          className="mb-act fill"
          onClick={onSendPush}
          disabled={sendingPush || pendingStudentCount === 0}
        >
          {sendingPush
            ? '送信中...'
            : pendingStudentCount > 0
              ? `${pendingStudentCount}名に通知`
              : '未受取なし'}
        </button>
        <button className="mb-act" onClick={onShowCallList} disabled={pendingStudentCount === 0}>
          連絡先を見る
        </button>
      </div>
    </div>
  );
}
