import React from 'react';
import { StyleSheet, type ViewStyle, type StyleProp } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { spacing, useThemeColors } from '../../lib';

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
  const colors = useThemeColors();

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: colors.surface },
        !noPadding && styles.horizontalPadding,
        style,
      ]}
      edges={['left', 'right']}
    >
      {children}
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
});
