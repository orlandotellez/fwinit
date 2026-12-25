// fwinit ASCII wordmark rendered with design tokens, shrinking to fit its parent width.
import React, { useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { fontWeight, monoFont, spacing, usePalette } from '@/src/shared/lib';

const LOGO_LINES = [
  '███████╗ ██╗    ██╗ ██╗ ███╗   ██╗ ██╗ ████████╗',
  '██╔════╝ ██║    ██║ ██║ ████╗  ██║ ██║ ╚══██╔══╝',
  '█████╗   ██║ █╗ ██║ ██║ ██╔██╗ ██║ ██║    ██║   ',
  '██╔══╝   ██║███╗██║ ██║ ██║╚██╗██║ ██║    ██║   ',
  '██║      ╚███╔███╔╝ ██║ ██║ ╚████║ ██║    ██║   ',
  '╚═╝       ╚══╝╚══╝  ╚═╝ ╚═╝  ╚═══╝ ╚═╝    ╚═╝   ',
];

const MONO_ADVANCE_RATIO = 0.61;
const LONGEST_LINE = LOGO_LINES.reduce((max, line) => Math.max(max, line.length), 0);

interface FwinitLogoProps {
  fontSize?: number;
  color?: string;
}

export function FwinitLogo({ fontSize = 12, color }: FwinitLogoProps) {
  const palette = usePalette();
  const [availableWidth, setAvailableWidth] = useState(0);
  const naturalWidth = LONGEST_LINE * fontSize * MONO_ADVANCE_RATIO;
  const naturalHeight = fontSize * 1.08 * LOGO_LINES.length;
  const scale = availableWidth > 0 ? Math.min(1, availableWidth / naturalWidth) : 1;

  const handleLayout = (event: LayoutChangeEvent) => {
    setAvailableWidth(event.nativeEvent.layout.width);
  };

  return (
    <View
      style={styles.container}
      onLayout={handleLayout}
      accessibilityLabel="fwinit"
      accessibilityRole="image"
    >
      <View style={{ width: naturalWidth * scale, height: naturalHeight * scale }}>
        <Text
          selectable={false}
          numberOfLines={LOGO_LINES.length}
          style={[
            styles.logo,
            {
              color: color ?? palette.accent,
              fontSize,
              width: naturalWidth,
              lineHeight: fontSize * 1.08,
              transform: [{ scale }],
              transformOrigin: [0, 0, 0],
            },
          ]}
        >
          {LOGO_LINES.join('\n')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    maxWidth: '100%',
    flexShrink: 1,
    marginBottom: spacing.xs,
  },
  logo: {
    fontFamily: monoFont,
    fontWeight: fontWeight.bold,
    letterSpacing: 0,
  },
});
