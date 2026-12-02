import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { usePairing } from '@/src/pairing/pairing-store';
import { fontFamily } from '@/src/theme/typography';
import { useScale } from '@/src/theme/use-scale';
import { Icon } from '../ui/icon';
import { Txt } from '../ui/txt';

/** Thời gian toast hiện trước khi tự ẩn. */
const TOAST_MS = 5_000;

/**
 * Toast đen giữa màn hình khi hệ thống ngắt màn hình khách khỏi quầy (thu ngân đăng xuất, Manager
 * thu hồi, máy khác ghép vào quầy). Hiện một lần ngay lúc bị ngắt rồi tự ẩn; màn hình ghép vẫn ở bên dưới.
 */
export function DisconnectToast() {
  const { t } = useTranslation();
  const { s } = useScale();
  const { state } = usePairing();
  const revoked = state.status === 'unpaired' && state.revoked;
  const reason = state.status === 'unpaired' ? state.revokedReason : undefined;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!revoked) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const id = setTimeout(() => setVisible(false), TOAST_MS);
    return () => clearTimeout(id);
  }, [revoked]);

  if (!visible) return null;
  return (
    <View pointerEvents="none" style={styles.overlay}>
      <Animated.View
        entering={FadeIn.duration(250)}
        exiting={FadeOut.duration(250)}
        style={[
          styles.toast,
          { gap: s(12), paddingHorizontal: s(36), paddingVertical: s(28), borderRadius: s(18), maxWidth: s(640) },
        ]}>
        <Icon name="unpair" size={s(40)} color="#FFFFFF" />
        <Txt
          color="#FFFFFF"
          style={{ fontFamily: fontFamily.bold, fontSize: s(24), lineHeight: s(32), textAlign: 'center' }}>
          {t('display.disconnected.title')}
        </Txt>
        <Txt color="#FFFFFF" muted style={{ fontSize: s(17), lineHeight: s(24), textAlign: 'center' }}>
          {t(reason === 'logout' ? 'display.disconnected.logout' : 'display.disconnected.hint')}
        </Txt>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toast: {
    alignItems: 'center',
    backgroundColor: 'rgba(10,10,10,0.92)',
  },
});
