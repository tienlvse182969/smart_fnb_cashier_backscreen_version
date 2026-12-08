import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { Easing, interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useScale } from '@/src/theme/use-scale';
import { useAppTheme } from '@/src/theme/use-theme';

/**
 * Công tắc bật/tắt tự vẽ, cùng kiểu với ô chọn trong menu (bo tròn, đen–trắng).
 * Không dùng `Switch` của React Native vì mỗi nền tảng vẽ một kiểu, trên Android nhỏ và lệch tông.
 */
export function Toggle({
  value,
  onChange,
  accessibilityLabel,
}: {
  value: boolean;
  onChange: (next: boolean) => void;
  accessibilityLabel?: string;
}) {
  const theme = useAppTheme();
  const { s } = useScale();
  const width = s(60);
  const height = s(34);
  const inset = s(3);
  const thumb = height - inset * 2;
  const travel = width - thumb - inset * 2;

  const progress = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    progress.value = withTiming(value ? 1 : 0, { duration: 180, easing: Easing.out(Easing.quad) });
  }, [value, progress]);

  const offColor = theme.fill_disabled as string;
  const onColor = theme.color_text_base as string;
  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [offColor, onColor]),
  }));
  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: progress.value * travel }],
  }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value }}
      hitSlop={s(8)}
      onPress={() => onChange(!value)}>
      <Animated.View style={[styles.track, { width, height, padding: inset, borderRadius: height }, trackStyle]}>
        <Animated.View style={[styles.thumb, { width: thumb, height: thumb, borderRadius: thumb }, thumbStyle]} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: { justifyContent: 'center' },
  thumb: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
});
