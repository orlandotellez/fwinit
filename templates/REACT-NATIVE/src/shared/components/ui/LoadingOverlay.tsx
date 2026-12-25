// Wraps children and dims them under a centered accent spinner while loading.
import React, { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { usePalette } from '@/src/shared/lib';
import { Spinner } from './Spinner';

const SCRIM_ALPHA = 0.72;
const OVERLAY_SPINNER_SIZE = 36;

interface LoadingOverlayProps {
  loading: boolean;
  children: ReactNode;
  label?: string;
}

function hexToRgba(hex: string, alpha: number): string {
  const value = hex.replace('#', '');
  const red = parseInt(value.slice(0, 2), 16);
  const green = parseInt(value.slice(2, 4), 16);
  const blue = parseInt(value.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

export function LoadingOverlay({
  loading,
  children,
  label = 'Cargando',
}: LoadingOverlayProps) {
  const palette = usePalette();

  return (
    <View style={styles.container}>
      {children}
      {loading && (
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={label}
          accessibilityLiveRegion="polite"
          style={[
            styles.overlay,
            { backgroundColor: hexToRgba(palette.bgBase, SCRIM_ALPHA) },
          ]}
        >
          <Spinner size={OVERLAY_SPINNER_SIZE} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    flex: 1,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
