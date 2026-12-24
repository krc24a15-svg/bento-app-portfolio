import { MaintenanceToggle } from './_components/MaintenanceToggle';

export const metadata = {
  title: 'メンテナンス切り替え',
};

export default function DevMaintenancePage() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#131415',
        color: '#f2efe6',
        fontFamily: '"Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif',
        padding: '0 24px',
      }}
    >
      <MaintenanceToggle />
    </div>
  );
}
