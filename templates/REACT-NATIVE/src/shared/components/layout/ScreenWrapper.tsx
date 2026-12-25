// Screen shell with the base surface, page padding and a centered content cap.
import React from 'react';
import { StyleSheet, View, type ViewStyle, type StyleProp } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CONTENT_MAX_WIDTH, spacing, usePalette } from '@/src/shared/lib';

interface ScreenWrapperProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  noPadding?: boolean;
}

export function ScreenWrapper({
  children,
  style,
  noPadding = false,
}: ScreenWrapperProps) {
  const palette = usePalette();

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: palette.bgBase },
        !noPadding && styles.horizontalPadding,
        style,
      ]}
      edges={['left', 'right']}
    >
      <View style={styles.content}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
  },
  horizontalPadding: {
    paddingHorizontal: spacing.md,
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: 'center',
  },
});
