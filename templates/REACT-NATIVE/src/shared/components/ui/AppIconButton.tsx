// Square 44px minimum icon button with outlined and filled variants.
import React, { useState } from 'react';
import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet } from 'react-native';
import { hairline, radius, usePalette } from '@/src/shared/lib';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

const MIN_TOUCH_TARGET = 44;
const ICON_SIZE = 24;
const FOCUS_RING = 2;

interface AppIconButtonProps {
  icon: FeatherIconName;
  onPress: () => void;
  variant?: 'outlined' | 'filled';
  size?: number;
  accessibilityLabel: string;
  disabled?: boolean;
}

export function AppIconButton({
  icon,
  onPress,
  variant = 'outlined',
  size = MIN_TOUCH_TARGET,
  accessibilityLabel,
  disabled = false,
}: AppIconButtonProps) {
  const palette = usePalette();
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const dimension = Math.max(MIN_TOUCH_TARGET, size);
  const filled = variant === 'filled';

  const backgroundColor = disabled
    ? filled
      ? palette.bgMuted
      : 'transparent'
    : filled
      ? pressed
        ? palette.accentStrong
        : palette.accent
      : pressed || hovered
        ? palette.accentSoft
        : 'transparent';

  const iconColor = disabled
    ? palette.textFaint
    : filled
      ? palette.onAccent
      : palette.textPrimary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[
        styles.button,
        {
          width: dimension,
          height: dimension,
          backgroundColor,
          borderWidth: filled ? 0 : hairline,
          borderColor: disabled ? palette.border : palette.borderStrong,
        },
        focused && {
          outlineColor: palette.accent,
          outlineStyle: 'solid',
          outlineWidth: FOCUS_RING,
        },
      ]}
    >
      <Feather name={icon} size={ICON_SIZE} color={iconColor} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
