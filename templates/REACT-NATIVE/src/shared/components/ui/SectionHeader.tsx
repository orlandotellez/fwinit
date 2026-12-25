// Uppercase section label with an optional subtitle and trailing action.
import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { spacing, typography, usePalette } from '@/src/shared/lib';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function SectionHeader({
  title,
  subtitle,
  trailing,
  style,
}: SectionHeaderProps) {
  const palette = usePalette();

  return (
    <View style={[styles.container, style]}>
      <View style={styles.textColumn}>
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: palette.textFaint }]}
        >
          {title.toUpperCase()}
        </Text>
        {subtitle !== undefined && (
          <Text style={[styles.subtitle, { color: palette.textMuted }]}>
            {subtitle}
          </Text>
        )}
      </View>
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.sm,
  },
  textColumn: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    ...typography.sectionLabel,
  },
  subtitle: {
    ...typography.bodySmall,
  },
});
