// Centered error state with a danger icon and an outline retry action.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { spacing, typography, usePalette } from '@/src/shared/lib';
import { AppButton } from './AppButton';
import { AppIconBox } from './AppIconBox';

interface ErrorViewProps {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorView({
  message,
  onRetry,
  retryLabel = 'Reintentar',
}: ErrorViewProps) {
  const palette = usePalette();

  return (
    <View style={styles.container}>
      <AppIconBox icon="alert-circle" color={palette.danger} />
      <Text style={[styles.message, { color: palette.textPrimary }]}>{message}</Text>
      {onRetry !== undefined && (
        <View style={styles.action}>
          <AppButton
            label={retryLabel}
            onPress={onRetry}
            variant="outline"
            icon="refresh-cw"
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
