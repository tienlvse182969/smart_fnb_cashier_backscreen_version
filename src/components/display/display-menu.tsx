import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import {
  PAYMENT_SOUND_MODES,
  setPaymentSoundEnabled,
  setPaymentSoundMode,
  usePaymentSoundSettings,
  type PaymentSoundMode,
} from '@/src/display/sound-settings';
import { usePairing } from '@/src/pairing/pairing-store';
import { fontFamily } from '@/src/theme/typography';
import { useScale } from '@/src/theme/use-scale';
import { useAppTheme } from '@/src/theme/use-theme';
import { AppModal } from '../ui/app-modal';
import { Icon, type IconName } from '../ui/icon';
import { Toggle } from '../ui/toggle';
import { Txt } from '../ui/txt';
import { LanguageSegments, useLanguage } from './language-toggle';

/** Nút bánh răng chỉ hiện một lúc sau lần chạm cuối, để không che nội dung khách đang xem. */
const BUTTON_VISIBLE_MS = 5_000;

/**
 * Chạm vào đâu trên màn hình cũng gọi `reveal` → nút mở menu hiện ra, rồi tự ẩn sau {@link BUTTON_VISIBLE_MS}
 * kể từ lần chạm cuối. Gắn `reveal` ở gốc màn hình qua `onStartShouldSetResponderCapture` (trả `false` để
 * không giành lần chạm của nút bên dưới).
 */
export function useMenuButtonReveal() {
  const [visible, setVisible] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clear = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const reveal = useCallback(() => {
    clear();
    setVisible(true);
    timer.current = setTimeout(() => setVisible(false), BUTTON_VISIBLE_MS);
  }, [clear]);
  const hide = useCallback(() => {
    clear();
    setVisible(false);
  }, [clear]);
  useEffect(() => clear, [clear]);
  return { visible, reveal, hide };
}

/** Nút tròn bánh răng ở góc trên-trái, hiện/ẩn mờ dần. */
function MenuButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const { s } = useScale();
  const size = s(60);
  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(300)}
      style={[styles.buttonWrap, { top: s(16), left: s(16) }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('display.menu.title')}
        onPress={onPress}
        hitSlop={s(8)}
        style={({ pressed }) => [
          styles.button,
          { width: size, height: size, borderRadius: size / 2, opacity: pressed ? 0.7 : 1 },
        ]}>
        <Icon name="settings" size={s(30)} color="#FFFFFF" />
      </Pressable>
    </Animated.View>
  );
}

/** Chọn báo âm thanh cho QR / tiền mặt / cả hai — ba ô liền nhau, ô đang chọn tô đặc. */
function SoundModeSegments({ current }: { current: PaymentSoundMode }) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const { s } = useScale();
  return (
    <View
      accessibilityRole="radiogroup"
      style={[
        styles.segments,
        { marginTop: s(10), padding: s(3), borderRadius: s(10), backgroundColor: theme.fill_body },
      ]}>
      {PAYMENT_SOUND_MODES.map((mode) => {
        const active = mode === current;
        return (
          <Pressable
            key={mode}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            onPress={() => setPaymentSoundMode(mode)}
            style={({ pressed }) => [
              styles.segment,
              {
                paddingVertical: s(10),
                borderRadius: s(8),
                backgroundColor: active ? theme.color_text_base : 'transparent',
                opacity: pressed && !active ? 0.6 : 1,
              },
            ]}>
            <Txt
              color={active ? theme.color_text_base_inverse : theme.color_text_base}
              style={{
                textAlign: 'center',
                fontFamily: active ? fontFamily.bold : fontFamily.medium,
                fontSize: s(15),
                lineHeight: s(21),
              }}>
              {t(`display.menu.paymentSound.${mode}`)}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Một dòng của menu: icon + tên (+ mô tả, + phần chọn bên dưới) bên trái, phần điều khiển bên phải. */
function MenuRow({
  icon,
  label,
  description,
  onPress,
  right,
  children,
}: {
  icon: IconName;
  label: string;
  description?: string;
  onPress?: () => void;
  right?: ReactNode;
  children?: ReactNode;
}) {
  const theme = useAppTheme();
  const { s } = useScale();
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [
        styles.menuRow,
        {
          gap: s(16),
          paddingHorizontal: s(18),
          paddingVertical: s(16),
          borderRadius: s(12),
          borderColor: theme.border_color_thin,
          backgroundColor: pressed ? theme.fill_tap : theme.fill_base,
        },
      ]}>
      <Icon name={icon} size={s(26)} />
      <View style={{ flex: 1 }}>
        <Txt style={{ fontFamily: fontFamily.medium, fontSize: s(18), lineHeight: s(26) }}>{label}</Txt>
        {description ? (
          <Txt muted style={{ fontSize: s(14), lineHeight: s(20) }}>
            {description}
          </Txt>
        ) : null}
        {children}
      </View>
      {right}
    </Pressable>
  );
}

/**
 * Menu thu ngân trên máy này: chạm màn hình → nút bánh răng hiện ở góc trên-trái → chạm nút mở menu gồm đổi ngôn ngữ
 * hiển thị, âm thanh báo thanh toán và xoá ghép đôi.
 * Xoá ghép chỉ xoá token trên máy; thiết bị cũ trên server bị gỡ khi ghép máy mới vào quầy hoặc khi Manager thu hồi.
 */
export function DisplayMenu({ buttonVisible, onOpen }: { buttonVisible: boolean; onOpen: () => void }) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const { s } = useScale();
  const { state, unpair } = usePairing();
  const { toggle: toggleLanguage } = useLanguage();
  const sound = usePaymentSoundSettings();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (state.status !== 'paired') return null;
  const { stationName, branchName } = state.device;
  // màn "Đã ghép" đang hiện hoặc menu/hộp xác nhận đang mở thì không cần nút
  const showButton = buttonVisible && !state.justPaired && !menuOpen && !confirmOpen;

  return (
    <>
      {showButton ? (
        <MenuButton
          onPress={() => {
            onOpen();
            setMenuOpen(true);
          }}
        />
      ) : null}

      <AppModal
        visible={menuOpen}
        icon="cast"
        title={t('display.menu.title')}
        onClose={() => setMenuOpen(false)}
        actions={[{ text: t('display.menu.close'), onPress: () => setMenuOpen(false) }]}>
        <MenuRow
          icon="globe"
          label={t('display.menu.language')}
          onPress={toggleLanguage}
          right={<LanguageSegments fg={theme.color_text_base} activeFg={theme.color_text_base_inverse} />}
        />
        <MenuRow
          icon={sound.enabled ? 'sound' : 'soundOff'}
          label={t('display.menu.paymentSound.label')}
          description={t(
            sound.enabled ? 'display.menu.paymentSound.description' : 'display.menu.paymentSound.off',
          )}
          right={
            <Toggle
              accessibilityLabel={t('display.menu.paymentSound.label')}
              value={sound.enabled}
              onChange={setPaymentSoundEnabled}
            />
          }>
          {sound.enabled ? <SoundModeSegments current={sound.mode} /> : null}
        </MenuRow>
        <MenuRow
          icon="unpair"
          label={t('display.menu.unpair')}
          description={t('display.menu.unpairDesc')}
          onPress={() => {
            setMenuOpen(false);
            setConfirmOpen(true);
          }}
        />
      </AppModal>

      <AppModal
        visible={confirmOpen}
        icon="unpair"
        title={t('display.unpair.title')}
        onClose={() => setConfirmOpen(false)}
        actions={[
          { text: t('display.unpair.cancel'), onPress: () => setConfirmOpen(false) },
          {
            text: t('display.unpair.confirm'),
            primary: true,
            onPress: () => {
              setConfirmOpen(false);
              void unpair();
            },
          },
        ]}>
        <Txt muted style={{ textAlign: 'center', fontSize: s(17), lineHeight: s(26) }}>
          {t('display.unpair.message', { station: stationName, branch: branchName })}
        </Txt>
      </AppModal>
    </>
  );
}

const styles = StyleSheet.create({
  buttonWrap: { position: 'absolute' },
  button: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(10,10,10,0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  menuRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1 },
  segments: { flexDirection: 'row', gap: 4 },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
