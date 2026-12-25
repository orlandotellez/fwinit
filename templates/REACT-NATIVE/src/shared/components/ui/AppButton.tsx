// Standard button with Flutter AppButton variants, sizing, loading state and focus ring.
import React, { useEffect, useState } from 'react';
import Feather from '@expo/vector-icons/Feather';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type AccessibilityRole,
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
  typography,
  usePalette,
  useReducedMotion,
} from '@/src/shared/lib';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

export type AppButtonVariant = 'primary' | 'secondary' | 'outline' | 'text';

interface AppButtonProps {
  label: string;
  onPress?: () => void;
  variant?: AppButtonVariant;
  icon?: FeatherIconName;
  isLoading?: boolean;
  expanded?: boolean;
  disabled?: boolean;
  accessibilityRole?: AccessibilityRole;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const MIN_HEIGHT = 48;
const MIN_WIDTH = 64;
const MIN_WIDTH_TEXT = 48;
const ICON_SIZE = 20;
const SPINNER_SIZE = 20;
const SPINNER_STROKE = 2;
const SPINNER_DURATION = motion.durationEnter * 2;
const FOCUS_RING = 2;

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  icon,
  isLoading = false,
  expanded = false,
  disabled = false,
  accessibilityRole = 'button',
  accessibilityLabel,
  style,
}: AppButtonProps) {
  const palette = usePalette();
  const reducedMotion = useReducedMotion();
  const [focused, setFocused] = useState(false);
  const [progress] = useState(() => new Animated.Value(0));
  const isDisabled = disabled || isLoading || onPress === undefined;

  const animate = (toValue: number) => {
    Animated.timing(progress, {
      toValue,
      duration: motionDuration(motion.durationFast, reducedMotion),
      easing: easeOut,
      useNativeDriver: false,
    }).start();
  };

  const backgroundColor = isDisabled
    ? palette.bgMuted
    : variant === 'primary'
      ? progress.interpolate({
          inputRange: [0, 1],
          outputRange: [palette.accent, palette.accentStrong],
        })
      : undefined;

  const labelColor = isDisabled
    ? palette.textFaint
    : variant === 'primary'
      ? palette.onAccent
      : variant === 'secondary'
        ? palette.textPrimary
        : palette.accent;

  const borderColor =
    variant === 'outline'
      ? isDisabled
        ? palette.border
        : palette.accent
      : variant === 'secondary'
        ? isDisabled
          ? palette.border
          : palette.borderStrong
        : undefined;

  const showOverlay = variant !== 'primary' && !isDisabled;

  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: isLoading }}
      disabled={isDisabled}
      onPress={onPress}
      onPressIn={() => animate(1)}
      onPressOut={() => animate(0)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[
        styles.container,
        variant === 'text' && styles.textContainer,
        expanded && styles.expanded,
        borderColor !== undefined && { borderWidth: hairline, borderColor },
        focused &&
          Platform.OS === 'web' && {
            outlineColor: palette.accent,
            outlineStyle: 'solid',
            outlineWidth: FOCUS_RING,
          },
        style,
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[styles.background, { backgroundColor }]}
      />
      {showOverlay && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.overlay,
            { backgroundColor: palette.accentSoft, opacity: progress },
          ]}
        />
      )}
      {isLoading ? (
        <Spinner color={palette.accent} />
      ) : (
        <View style={styles.content}>
          {icon !== undefined && (
            <Feather name={icon} size={ICON_SIZE} color={labelColor} />
          )}
          <Text style={[styles.label, { color: labelColor }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

function Spinner({ color }: { color: string }) {
  const [spin] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: SPINNER_DURATION,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    animation.start();
    return () => animation.stop();
  }, [spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View
      style={{
        width: SPINNER_SIZE,
        height: SPINNER_SIZE,
        borderRadius: SPINNER_SIZE / 2,
        borderWidth: SPINNER_STROKE,
        borderColor: 'transparent',
        borderTopColor: color,
        transform: [{ rotate }],
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: MIN_HEIGHT,
    minWidth: MIN_WIDTH,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  textContainer: {
    minWidth: MIN_WIDTH_TEXT,
    paddingHorizontal: spacing.md,
  },
  expanded: {
    alignSelf: 'stretch',
    width: '100%',
  },
  background: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.md,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.md,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  label: {
    ...typography.labelLarge,
    flexShrink: 1,
  },
});
