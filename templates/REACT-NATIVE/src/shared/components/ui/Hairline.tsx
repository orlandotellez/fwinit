// One-pixel horizontal separator in the border colour with optional insets.
import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { hairline, usePalette } from '@/src/shared/lib';

interface HairlineProps {
  indent?: number;
  endIndent?: number;
  style?: StyleProp<ViewStyle>;
}

export function Hairline({ indent = 0, endIndent = 0, style }: HairlineProps) {
  const palette = usePalette();

  return (
    <View
      style={[
        styles.line,
        {
          backgroundColor: palette.border,
          marginLeft: indent,
          marginRight: endIndent,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  line: {
    height: hairline,
  },
});
