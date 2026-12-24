'use client';

import { useMaintenanceToggle } from '../_hooks/useMaintenanceToggle';

export function MaintenanceToggle() {
  const { enabled, loading, toggling, error, toggle } = useMaintenanceToggle();

  return (
    <div style={{ maxWidth: 360, textAlign: 'center' }}>
      <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>メンテナンスモード</h1>

      {loading ? (
        <p style={{ marginTop: 16 }}>読み込み中...</p>
      ) : (
        <>
          <p style={{ marginTop: 16, fontSize: 15 }}>
            現在：{enabled ? 'ON（利用者は止まっています）' : 'OFF（通常稼働中）'}
          </p>

          <button
            onClick={toggle}
            disabled={toggling}
            style={{
              marginTop: 16,
              padding: '12px 24px',
              borderRadius: 100,
              border: 'none',
              fontSize: 15,
              fontWeight: 700,
              cursor: toggling ? 'default' : 'pointer',
              opacity: toggling ? 0.6 : 1,
              background: enabled ? '#2e7d32' : '#c62828',
              color: '#fff',
            }}
          >
            {toggling ? '切り替え中...' : enabled ? 'メンテナンスを終了する' : 'メンテナンスを開始する'}
          </button>

          {error && <p style={{ marginTop: 12, color: '#e57373', fontSize: 13.5 }}>{error}</p>}
        </>
      )}
    </div>
  );
}
