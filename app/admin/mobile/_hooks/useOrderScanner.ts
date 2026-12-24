import { useCallback, useState } from 'react';
import { AdminOrder } from '../_lib/types';

/**
 * 予約番号（またはID）を手入力して該当の予約を探す。
 */
export function useOrderScanner(
  orders: AdminOrder[],
  selectedBuilding: string | null,
  setScannedOrder: (order: AdminOrder | null) => void
) {
  const [scannerError, setScannerError] = useState<string | null>(null);
  const [manualId, setManualId] = useState('');

  const handleScanSuccess = useCallback(
    (decodedText: string) => {
      const raw = decodedText.trim();
      const code = raw.toUpperCase();
      const found = orders.find(
        (o) => o.id === raw || (o.reservation_code || '').toUpperCase() === code
      );

      if (!found) {
        setScannerError(
          `【${selectedBuilding}】に該当する予約が見つかりません（入力: ${raw}）。` +
            '別の号館の予約か、キャンセル済みの可能性があります。'
        );
        return;
      }

      setScannedOrder(found);
      setScannerError(null);
    },
    [orders, selectedBuilding, setScannedOrder]
  );

  const submitManualCode = () => {
    const value = manualId.trim();
    if (!value) return;
    handleScanSuccess(value);
    setManualId('');
  };

  return { scannerError, manualId, setManualId, submitManualCode };
}
