export const PAGE_CSS = `
.rg-sec{position:relative;z-index:10;padding:18px 20px 0}
/* 区切り線の飾りを花と小鳥に替えたぶん、線の上の余白を広げる。
   共通CSSの 74px は木の高さに合わせた値で、いまの飾りには足りない。 */
.rg-sec .board-divwrap{margin-top:118px}
.rg-lead{font-size:14.5px;font-weight:700;color:var(--chalk-dim);margin-top:4px;max-width:22em;line-height:1.85}

.rg-field{margin-bottom:18px}
.rg-label{display:flex;align-items:baseline;gap:8px;font-size:14px;font-weight:700;
  color:var(--chalk-dim);letter-spacing:.08em;margin-bottom:8px}
.rg-label b{font-family:var(--hand);font-size:19px;color:var(--chalk);font-weight:700;
  letter-spacing:.02em}
.rg-req{font-size:11px;font-weight:700;color:var(--accent);border:1px solid rgba(232,200,106,.5);
  border-radius:100px;padding:1px 7px;letter-spacing:.1em}

/* 黒板に書き込む欄。下線だけ引いて、紙のフォームらしさを消す */
.rg-input,.rg-select{
  width:100%;background:rgba(255,255,255,.035);color:var(--chalk);
  font-family:var(--gothic);font-size:17px;font-weight:700;
  border:0;border-bottom:1.6px solid var(--chalk-faint);border-radius:3px 3px 0 0;
  padding:13px 12px;transition:.25s var(--ease);appearance:none}
.rg-input::placeholder{color:rgba(242,239,230,.32);font-weight:500}
.rg-input:focus,.rg-select:focus{outline:none;border-bottom-color:var(--accent);
  background:rgba(255,255,255,.06)}
.rg-select:disabled{opacity:.4}
.rg-select option{background:#1f2022;color:#f2efe6;font-weight:700}
/* 選択欄の矢印 */
.rg-selwrap{position:relative}
.rg-selwrap::after{content:"";position:absolute;right:14px;top:50%;width:8px;height:8px;
  margin-top:-6px;border-right:1.6px solid var(--chalk-dim);
  border-bottom:1.6px solid var(--chalk-dim);transform:rotate(45deg);pointer-events:none}

.rg-row{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.rg-note{font-size:13px;font-weight:700;color:var(--chalk-dim);line-height:1.85;text-align:center;
  padding:6px 0 calc(150px + env(safe-area-inset-bottom))}

/* 入力の誤り。その欄から離れたときに出す。
   打っている最中ずっと赤いと「怒られ続けている」感じになるため。 */
.rg-input.is-bad{border-color:var(--warn)}
.rg-err{font-family:var(--gothic);font-size:13.5px;font-weight:700;line-height:1.7;
  color:var(--warn);margin-top:6px}
`;
