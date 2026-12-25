// Centered empty-state placeholder with a neutral icon and optional call to action.
import React from 'react';
import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, Text, View } from 'react-native';
import { spacing, typography, usePalette } from '@/src/shared/lib';
import { AppButton } from './AppButton';
import { AppIconBox } from './AppIconBox';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

interface EmptyViewProps {
  message: string;
  icon?: FeatherIconName;
  action?: { label: string; onPress: () => void };
}

export function EmptyView({ message, icon = 'inbox', action }: EmptyViewProps) {
  const palette = usePalette();

  return (
    <View style={styles.container}>
      <AppIconBox icon={icon} color={palette.textMuted} />
      <Text style={[styles.message, { color: palette.textMuted }]}>{message}</Text>
      {action !== undefined && (
        <View style={styles.action}>
          <AppButton
            label={action.label}
            onPress={action.onPress}
            variant="secondary"
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  message: {
    ...typography.bodyLarge,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  action: {
    marginTop: spacing.lg,
  },
});
