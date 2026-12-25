// Circular initials avatar with a hairline ring on the muted surface.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { hairline, usePalette } from '@/src/shared/lib';

const INITIAL_WEIGHT = '600' as const;

interface AppAvatarProps {
  name: string;
  radius?: number;
}

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter((part) => part.length > 0);
  if (parts.length === 0) return '?';
  return parts
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join('')
    .toUpperCase();
}

export function AppAvatar({ name, radius = 20 }: AppAvatarProps) {
  const palette = usePalette();
  const size = radius * 2;

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={name}
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: palette.bgMuted,
          borderColor: palette.border,
        },
      ]}
    >
      <Text
        numberOfLines={1}
        style={{
          fontSize: radius * 0.8,
          fontWeight: INITIAL_WEIGHT,
          color: palette.textPrimary,
        }}
      >
        {initialsFromName(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    borderWidth: hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
