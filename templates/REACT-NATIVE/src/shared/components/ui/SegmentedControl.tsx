// Generic Flutter-style segmented control shared by the theme toggle and screens.
import React, { useState } from 'react';
import Feather from '@expo/vector-icons/Feather';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { hairline, radius, spacing, typography, usePalette } from '@/src/shared/lib';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

export interface SegmentedControlOption<T extends string = string> {
  value: T;
  label?: string;
  icon?: FeatherIconName;
  accessibilityLabel?: string;
}

interface SegmentedControlProps<T extends string> {
  options: readonly SegmentedControlOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}

const MIN_TOUCH_HEIGHT = 40;
const ICON_SIZE = 18;
const FOCUS_RING = 2;

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  style,
}: SegmentedControlProps<T>) {
  const palette = usePalette();
  const [focusedValue, setFocusedValue] = useState<T | null>(null);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: palette.bgInset, borderColor: palette.borderStrong },
        style,
      ]}
    >
      {options.map((option) => {
        const selected = option.value === value;
        const tint = selected ? palette.accent : palette.textMuted;
        const focused = focusedValue === option.value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={option.accessibilityLabel ?? option.label ?? option.value}
            onPress={() => onChange(option.value)}
            onFocus={() => setFocusedValue(option.value)}
            onBlur={() =>
              setFocusedValue((current) => (current === option.value ? null : current))
            }
            style={[
              styles.segment,
              {
                borderColor: selected ? palette.accent : palette.borderStrong,
              },
              selected && { backgroundColor: palette.accentSoft },
              focused && {
                outlineColor: palette.accent,
                outlineStyle: 'solid',
                outlineWidth: FOCUS_RING,
              },
            ]}
          >
            {option.icon !== undefined && (
              <Feather name={option.icon} size={ICON_SIZE} color={tint} />
            )}
            {option.label !== undefined && (
              <Text style={[styles.label, { color: tint }]}>{option.label}</Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'stretch',
    alignSelf: 'flex-start',
    borderWidth: hairline,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  segment: {
    minHeight: MIN_TOUCH_HEIGHT,
    borderWidth: hairline,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  label: {
    ...typography.labelLarge,
  },
});
