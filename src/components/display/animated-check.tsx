import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

// hình giống icon CircleCheck của lucide (khung 24×24): vòng tròn r=10 và dấu tick "m9 12 2 2 4-4"
const CIRCLE_LENGTH = 2 * Math.PI * 10;
const CHECK_LENGTH = Math.hypot(2, 2) + Math.hypot(4, 4);

/**
 * Dấu tick "thanh toán thành công": vòng tròn nảy lên và tự vẽ, rồi dấu tick vẽ nối tiếp, cuối cùng một vòng sóng
 * lan ra rồi mờ đi. Chạy một lần mỗi khi gắn vào màn hình — đặt `key` theo đơn để đơn mới chạy lại hiệu ứng.
 */
export function AnimatedCheck({
  size,
  color,
  strokeWidth = 1.75,
}: {
  size: number;
  color: string;
  strokeWidth?: number;
}) {
  const circle = useSharedValue(0);
  const check = useSharedValue(0);
  const pop = useSharedValue(0.6);
  const ripple = useSharedValue(0);

  useEffect(() => {
    pop.value = withSpring(1, { damping: 9, stiffness: 160, mass: 0.8 });
    circle.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) });
    check.value = withDelay(380, withTiming(1, { duration: 340, easing: Easing.out(Easing.quad) }));
    ripple.value = withDelay(
      620,
      withSequence(withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 0 })),
    );
  }, [circle, check, pop, ripple]);

  const circleProps = useAnimatedProps(() => ({ strokeDashoffset: CIRCLE_LENGTH * (1 - circle.value) }));
  const checkProps = useAnimatedProps(() => ({ strokeDashoffset: CHECK_LENGTH * (1 - check.value) }));
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const rippleStyle = useAnimatedStyle(() => ({
    opacity: ripple.value === 0 ? 0 : 0.5 * (1 - ripple.value),
    transform: [{ scale: 0.85 + ripple.value * 0.6 }],
  }));

  // vòng sóng trùng đường tròn của icon: đường kính 20/24 khung
  const ring = (size * 20) / 24;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.ripple,
          { width: ring, height: ring, borderRadius: ring / 2, borderColor: color, borderWidth: strokeWidth * 1.5 },
          rippleStyle,
        ]}
      />
      <Animated.View style={popStyle}>
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <AnimatedCircle
            cx={12}
            cy={12}
            r={10}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={CIRCLE_LENGTH}
            animatedProps={circleProps}
            // bắt đầu vẽ từ đỉnh vòng tròn, chạy theo chiều kim đồng hồ
            transform="rotate(-90 12 12)"
          />
          <AnimatedPath
            d="m9 12 2 2 4-4"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={CHECK_LENGTH}
            animatedProps={checkProps}
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  ripple: { position: 'absolute' },
});
