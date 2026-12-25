// Themed code block with an optional uppercase section label.
import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { hairline, monoFont, radius, spacing, typography, usePalette } from '@/src/shared/lib';

interface CodeBlockProps {
  code: string;
  label?: string;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function CodeBlock({ code, label, compact = false, style }: CodeBlockProps) {
  const palette = usePalette();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: palette.bgInset, borderColor: palette.border },
        style,
      ]}
    >
      {label !== undefined && (
        <Text style={[styles.label, { color: palette.textFaint }]}>{label}</Text>
      )}
      <Text
        selectable
        style={[
          styles.code,
          compact && styles.codeCompact,
          { color: palette.textPrimary },
        ]}
      >
        {code}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: hairline,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  label: {
    ...typography.sectionLabel,
    textTransform: 'uppercase',
  },
  code: {
    ...typography.bodySmall,
    fontFamily: monoFont,
  },
  codeCompact: {
    fontSize: typography.labelSmall.fontSize,
    lineHeight: typography.labelSmall.lineHeight,
  },
});
