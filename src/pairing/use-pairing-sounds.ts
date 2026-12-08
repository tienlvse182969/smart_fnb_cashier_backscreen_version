import { useEffect, useRef } from 'react';

import { announceConnected, announceDisconnected } from '@/src/display/announcer';
import { usePairing } from './pairing-store';

/**
 * Báo bằng âm thanh khi trạng thái ghép đổi:
 * - vừa ghép xong với POS (màn hình "Đã ghép") → "Đã kết nối thành công"
 * - đang ghép mà rời quầy (xoá ghép trên menu, thu ngân đăng xuất, quản lý thu hồi) → "Đã ngắt kết nối"
 * Mở app mà máy đã ghép sẵn từ trước thì không báo gì.
 */
export function usePairingSounds() {
  const { state } = usePairing();
  const justPaired = state.status === 'paired' && state.justPaired;
  const prevStatus = useRef(state.status);

  useEffect(() => {
    const before = prevStatus.current;
    prevStatus.current = state.status;
    if (justPaired && before !== 'paired') void announceConnected();
    else if (state.status === 'unpaired' && before === 'paired') void announceDisconnected();
  }, [state.status, justPaired]);
}
