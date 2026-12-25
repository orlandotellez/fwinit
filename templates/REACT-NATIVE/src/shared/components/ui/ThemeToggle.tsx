import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, Text } from 'react-native';
import { radius, spacing, typography, useTheme } from '@/src/shared/lib';

interface ThemeToggleProps {
  compact?: boolean;
}

export function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const { isDark, colors, toggleTheme } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      onPress={toggleTheme}
      style={[
        styles.button,
        {
          backgroundColor: colors.surfaceContainer,
          borderColor: colors.outlineVariant,
        },
        compact && styles.compact,
      ]}
    >
      <Feather name={isDark ? 'sun' : 'moon'} size={16} color={colors.onSurface} />
      {!compact && (
        <Text style={[styles.label, { color: colors.onSurface }]}>
          {isDark ? 'Modo oscuro' : 'Modo claro'}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  compact: {
    width: 36,
    height: 36,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  label: {
    fontSize: typography.fontSize.caption2,
    fontWeight: typography.fontWeight.semibold,
  },
});
