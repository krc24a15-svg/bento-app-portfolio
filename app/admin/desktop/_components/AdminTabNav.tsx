import { Tab, TAB_GROUPS } from '../_lib/types';

type Props = {
  activeTab: Tab;
  onChange: (tab: Tab) => void;
  /** 保存していない変更があるタブ。メニューに印を出す */
  unsaved?: Tab[];
};

export function AdminTabNav({ activeTab, onChange, unsaved = [] }: Props) {
  return (
    <nav className="ad-side no-print" aria-label="管理メニュー">
      <div className="ad-side-head">
        <div className="n">管理者画面</div>
      </div>

      {TAB_GROUPS.map((group) => (
        <div key={group[0].key} className="ad-side-group">
          {group.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`ad-side-item${activeTab === t.key ? ' on' : ''}`}
              aria-current={activeTab === t.key ? 'page' : undefined}
              onClick={() => onChange(t.key)}
            >
              {t.label}
              {unsaved.includes(t.key) && <span className="ad-side-unsaved">未保存</span>}
            </button>
          ))}
        </div>
      ))}

      <a className="ad-side-manual" href="/admin/manual/office.html" target="_blank" rel="noreferrer">
        使い方をみる
      </a>
    </nav>
  );
}
