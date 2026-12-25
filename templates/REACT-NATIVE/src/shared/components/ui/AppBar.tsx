// Top app bar with a hairline bottom border, safe-area inset and optional back and trailing slots.
import React, { useState, type ReactNode } from 'react';
import Feather from '@expo/vector-icons/Feather';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  hairline,
  radius,
  spacing,
  typography,
  useIsDesktop,
  usePalette,
} from '@/src/shared/lib';
import { ThemeToggle } from './ThemeToggle';

const APP_BAR_HEIGHT = 56;
const TOUCH_TARGET = 44;
const ICON_SIZE = 24;
const FOCUS_RING = 2;

interface AppBarProps {
  title: string;
  showBack?: boolean;
  onBack?: () => void;
  right?: ReactNode;
}

export function AppBar({ title, showBack = false, onBack, right }: AppBarProps) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const isDesktop = useIsDesktop();
  const router = useRouter();
  const [focused, setFocused] = useState(false);

  const handleBack = onBack ?? (() => router.back());
  const trailing = right !== undefined ? right : isDesktop ? null : <ThemeToggle compact />;

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top,
          backgroundColor: palette.bgBase,
          borderBottomColor: palette.border,
        },
      ]}
    >
      <View style={styles.row}>
        {showBack && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver"
            onPress={handleBack}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={[
              styles.back,
              focused && {
                outlineColor: palette.accent,
                outlineStyle: 'solid',
                outlineWidth: FOCUS_RING,
              },
            ]}
          >
            <Feather name="arrow-left" size={ICON_SIZE} color={palette.textPrimary} />
          </Pressable>
        )}
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          style={[styles.title, { color: palette.textPrimary }]}
        >
          {title}
        </Text>
        {trailing}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderBottomWidth: hairline,
  },
  row: {
    minHeight: APP_BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  back: {
    width: TOUCH_TARGET,
    height: TOUCH_TARGET,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.titleLarge,
    flex: 1,
  },
});
