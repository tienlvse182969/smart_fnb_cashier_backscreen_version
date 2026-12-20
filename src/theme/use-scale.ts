import { useWindowDimensions } from 'react-native';

/**
 * Hệ số co giãn theo kích thước tablet (thiết kế gốc 1280×800 ngang, 800×1280 dọc). Màn hình phía khách được
 * nhìn từ xa nên chữ/khoảng cách phải lớn theo màn hình, không cố định theo dp. Xoay máy thì đổi khung chuẩn theo
 * chiều tương ứng để chữ giữ nguyên cỡ. `portrait` cho các màn 2 cột xếp chồng trên/dưới khi màn hình dọc.
 */
export function useScale() {
  const { width, height } = useWindowDimensions();
  const portrait = height > width;
  const k = Math.min(
    Math.max(portrait ? Math.min(width / 800, height / 1280) : Math.min(width / 1280, height / 800), 0.6),
    1.6,
  );
  return { width, height, portrait, s: (n: number) => Math.round(n * k) };
}
