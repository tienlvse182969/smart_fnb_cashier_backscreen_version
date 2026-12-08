import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/**
 * Cài đặt trên máy này: có phát chuông + đọc "Thanh toán thành công, … đồng" không, và cho cách trả tiền nào.
 * - `qr`: chỉ khi khách chuyển khoản qua mã QR (mặc định — tiền mặt thu ngân đã cầm tận tay)
 * - `cash`: chỉ khi khách trả tiền mặt
 * - `all`: cả hai
 */
export type PaymentSoundMode = 'qr' | 'cash' | 'all';

export type PaymentSoundSettings = {
  /** tắt = không phát gì, giữ nguyên lựa chọn `mode` để bật lại là dùng tiếp */
  enabled: boolean;
  mode: PaymentSoundMode;
};

export const PAYMENT_SOUND_MODES: PaymentSoundMode[] = ['qr', 'cash', 'all'];
const DEFAULTS: PaymentSoundSettings = { enabled: true, mode: 'qr' };
const MODE_KEY = 'smartfnb.display.paymentSound';
const ENABLED_KEY = 'smartfnb.display.paymentSoundEnabled';

// SecureStore chỉ có trên Android/iOS; bản web (chạy thử lúc dev) dùng localStorage.
const webStorage = () => (typeof localStorage === 'undefined' ? null : localStorage);

async function read(key: string): Promise<string | null> {
  return Platform.OS === 'web' ? (webStorage()?.getItem(key) ?? null) : SecureStore.getItemAsync(key);
}

function write(key: string, value: string): void {
  const save =
    Platform.OS === 'web' ? Promise.resolve(webStorage()?.setItem(key, value)) : SecureStore.setItemAsync(key, value);
  save.catch(() => {});
}

const isMode = (v: unknown): v is PaymentSoundMode => PAYMENT_SOUND_MODES.includes(v as PaymentSoundMode);

/** Đối tượng mới mỗi lần đổi — `useSyncExternalStore` so sánh theo tham chiếu. */
let settings: PaymentSoundSettings = DEFAULTS;
const listeners = new Set<() => void>();

function update(patch: Partial<PaymentSoundSettings>) {
  settings = { ...settings, ...patch };
  listeners.forEach((l) => l());
}

/** Đọc cài đặt đã lưu một lần lúc mở app; lỗi hay chưa lưu → giữ mặc định. */
const loaded: Promise<void> = (async () => {
  try {
    const [mode, enabled] = await Promise.all([read(MODE_KEY), read(ENABLED_KEY)]);
    update({
      ...(isMode(mode) ? { mode } : {}),
      ...(enabled === 'true' || enabled === 'false' ? { enabled: enabled === 'true' } : {}),
    });
  } catch {
    // giữ mặc định
  }
})();

export async function getPaymentSoundSettings(): Promise<PaymentSoundSettings> {
  await loaded;
  return settings;
}

export function setPaymentSoundMode(mode: PaymentSoundMode): void {
  if (mode === settings.mode) return;
  update({ mode });
  write(MODE_KEY, mode);
}

export function setPaymentSoundEnabled(enabled: boolean): void {
  if (enabled === settings.enabled) return;
  update({ enabled });
  write(ENABLED_KEY, String(enabled));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePaymentSoundSettings(): PaymentSoundSettings {
  return useSyncExternalStore(subscribe, () => settings, () => DEFAULTS);
}

/**
 * POS gửi `CASH` khi thu tiền mặt, `PAYOS` khi khách quét QR; không rõ cách trả thì chỉ báo khi chọn "cả hai".
 * Đã tắt âm thanh thì không báo gì.
 */
export function shouldAnnounce(paymentMethod: string | undefined, current: PaymentSoundSettings): boolean {
  if (!current.enabled) return false;
  if (current.mode === 'all') return true;
  if (!paymentMethod) return false;
  const isCash = paymentMethod.toUpperCase() === 'CASH';
  return current.mode === 'cash' ? isCash : !isCash;
}
