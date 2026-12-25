// Hairline-separated navigation row with icon box, title, subtitle and chevron.
import React, { useRef, useState } from 'react';
import Feather from '@expo/vector-icons/Feather';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  easeOut,
  motion,
  motionDuration,
  radius,
  spacing,
  typography,
  usePalette,
  useReducedMotion,
} from '@/src/shared/lib';
import { AppIconBox } from './AppIconBox';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

const MIN_HEIGHT = 64;
const CHEVRON_SIZE = 20;

interface NavRowProps {
  icon: FeatherIconName;
  title: string;
  subtitle?: string;
  onPress: () => void;
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function NavRow({
  icon,
  title,
  subtitle,
  onPress,
  right,
  style,
}: NavRowProps) {
  const palette = usePalette();
  const reducedMotion = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(0));
  const active = useRef({ hovered: false, pressed: false });

  const animate = (toValue: number) => {
    Animated.timing(progress, {
      toValue,
      duration: motionDuration(motion.durationBase, reducedMotion),
      easing: easeOut,
      useNativeDriver: false,
    }).start();
  };

  const setActive = (kind: 'hovered' | 'pressed', value: boolean) => {
    active.current[kind] = value;
    animate(active.current.hovered || active.current.pressed ? 1 : 0);
  };

  return (
    <View style={[styles.container, style]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.overlay,
          { backgroundColor: palette.accentSoft, opacity: progress },
        ]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        onPress={onPress}
        onPressIn={() => setActive('pressed', true)}
        onPressOut={() => setActive('pressed', false)}
        onHoverIn={() => setActive('hovered', true)}
        onHoverOut={() => setActive('hovered', false)}
        style={styles.pressable}
      >
        <AppIconBox icon={icon} color={palette.accent} />
        <View style={styles.textColumn}>
          <Text style={[styles.title, { color: palette.textPrimary }]}>{title}</Text>
          {subtitle !== undefined && (
            <Text style={[styles.subtitle, { color: palette.textMuted }]}>
              {subtitle}
            </Text>
          )}
        </View>
        {right ?? (
          <Feather
            name="chevron-right"
            size={CHEVRON_SIZE}
            color={palette.textMuted}
          />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  pressable: {
    minHeight: MIN_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
  },
  textColumn: {
    flex: 1,
  },
  title: {
    ...typography.titleMedium,
  },
  subtitle: {
    ...typography.bodyMedium,
  },
});
