/**
 * 管理画面のテーマ
 *
 * 管理画面は生徒の画面と同じ「natural」のデザインを使っていた。
 * 明朝の見出し・字間の広い小さな文字・何でも丸いボタンは、生徒向けの
 * 雰囲気づくりには合うが、事務が毎日速く正確に読む画面には向かない。
 *
 * ここでは色合い（ベージュと深緑）だけ残し、次のように変える。
 *   ・見出しはゴシック。読む速さを優先する
 *   ・小さく薄い文字をやめる（薄い灰色は背景との差が小さく、読みにくい）
 *   ・字間を普通に戻す
 *   ・ボタンは角を少しだけ丸めた形にし、役割ごとに見た目を分ける
 *       主な操作 … 塗りつぶし ／ その他 … 線 ／ 絞り込み … 小さな札
 *
 * 生徒の画面に影響しないよう、すべて .ad-layout（管理画面の外枠）の内側に限る。
 * BentoMaster の CSS はこれより後ろに読み込まれるので、
 * 頭に .ad-layout を付けて優先度を上げてある。
 */
export const ADMIN_THEME_CSS = `
/* 色。薄い灰色（--dim）を濃くし、線も少しはっきりさせる */
.ad-layout{--dim:#62675d;--line:rgba(47,51,44,.2);--line-soft:rgba(47,51,44,.1)}

/* 字間。各部品がばらばらに広げているので、まとめて普通に戻す。
   予約番号だけは数字を読み取りやすいよう少し空ける */
/* 日本語の字は1字ずつ正方形の箱に入っているので、かなの両側にすき間ができる。
   palt はかなを字の形に合わせて詰める書体の機能 */
.ad-layout{font-feature-settings:"palt"}
.ad-layout *{letter-spacing:.02em !important}
.ad-layout .nt-code{letter-spacing:.12em !important}
/* 入力欄の見本の文字（placeholder）は * では届かないので個別に。色も薄すぎたので濃くする */
.ad-layout ::placeholder{letter-spacing:.02em !important;color:#9a9e94}

/* 見出し。明朝からゴシックへ */
.ad-layout .nt-h h2{font-family:var(--gothic);font-size:24px;font-weight:700;line-height:1.3;margin-top:0}
.ad-layout h3{font-family:var(--gothic)}

/* ボタン。丸い形（角丸100px）をやめ、少しだけ角を丸める */
.ad-layout .nt-btn{border-radius:6px;font-size:13px;font-weight:500;padding:9px 16px;
  transition:background .15s,color .15s,border-color .15s}
.ad-layout .nt-btn:active{transform:none}
.ad-layout .nt-btn-quiet{padding:8px 14px;color:var(--ink)}
.ad-layout .nt-btn-fill:disabled{background:#c9cbc4;border-color:#c9cbc4;color:#fff;opacity:1}

/* 入力欄の見出し・表の見出し */
.ad-layout .nt-label{font-size:12px;font-weight:500;color:var(--dim);margin-bottom:6px}
.ad-layout .ad-list th{font-size:12px}

/* 札・絞り込み。ボタンと見分けられるよう、小さめの角丸の札にする */
.ad-layout .nt-tag{font-size:11px;padding:2px 8px;border-radius:4px}
.ad-layout .ad-notice-fil{border-radius:6px}

/* 選択式の欄に ▼ を出す（以前はただの入力欄に見えていた） */
.ad-layout .nt-select,.ad-layout select{appearance:auto}

/* 枠の角をそろえる */
.ad-layout .nt-card,.ad-layout .ad-list,.ad-layout .ad-empty,
.ad-layout .nt-input,.ad-layout .nt-select,.ad-layout .nt-textarea{border-radius:6px}
`;
