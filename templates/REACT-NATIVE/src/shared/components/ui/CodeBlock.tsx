import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { monoFont, radius, spacing, useThemeColors } from '@/src/shared/lib';

interface CodeBlockProps {
  code: string;
  label?: string;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function CodeBlock({ code, label, compact = false, style }: CodeBlockProps) {
  const colors = useThemeColors();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceContainer,
          borderColor: colors.outlineVariant,
        },
        style,
      ]}
    >
      {label !== undefined && (
        <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>
          {label}
        </Text>
      )}
      <Text
        selectable
        style={[
          styles.code,
          compact && styles.codeCompact,
          { color: colors.onSurface },
        ]}
      >
        {code}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  code: {
    fontFamily: monoFont,
    fontSize: 13,
    lineHeight: 19,
  },
  codeCompact: {
    fontSize: 11,
    lineHeight: 17,
  },
});
