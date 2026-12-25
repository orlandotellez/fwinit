// Flat card surface with a hairline border and an optional interactive state.
import React, { useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  easeOut,
  hairline,
  motion,
  motionDuration,
  radius,
  spacing,
  usePalette,
  useReducedMotion,
} from '@/src/shared/lib';

interface AppCardProps {
  children: React.ReactNode;
  onPress?: () => void;
  padding?: number;
  style?: StyleProp<ViewStyle>;
}

export function AppCard({
  children,
  onPress,
  padding = spacing.md,
  style,
}: AppCardProps) {
  const palette = usePalette();
  const reducedMotion = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(0));
  const active = useRef({ hovered: false, pressed: false });
  const interactive = onPress !== undefined;

  const animate = (toValue: number) => {
    Animated.timing(progress, {
      toValue,
      duration: motionDuration(motion.durationBase, reducedMotion),
      easing: easeOut,
      useNativeDriver: false,
    }).start();
  };

  const setActive = (kind: 'hovered' | 'pressed', value: boolean) => {
    if (!interactive) return;
    active.current[kind] = value;
    animate(active.current.hovered || active.current.pressed ? 1 : 0);
  };

  const borderColor = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [palette.border, palette.borderStrong],
  });

  return (
    <Animated.View
      style={[
        styles.card,
        { backgroundColor: palette.bgElevated, borderColor },
        style,
      ]}
    >
      {interactive && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.overlay,
            { backgroundColor: palette.accentSoft, opacity: progress },
          ]}
        />
      )}
      {interactive ? (
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          onPressIn={() => setActive('pressed', true)}
          onPressOut={() => setActive('pressed', false)}
          onHoverIn={() => setActive('hovered', true)}
          onHoverOut={() => setActive('hovered', false)}
          style={{ padding }}
        >
          {children}
        </Pressable>
      ) : (
        <View style={{ padding }}>{children}</View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: hairline,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.md,
  },
});
