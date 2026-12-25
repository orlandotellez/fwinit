// fwinit ASCII wordmark rendered with design tokens, shrinking to fit its parent width.
import React, { useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { fontWeight, monoFont, usePalette } from '@/src/shared/lib';

const LOGO_LINES = [
  '███████╗ ██╗    ██╗ ██╗ ███╗   ██╗ ██╗ ████████╗',
  '██╔════╝ ██║    ██║ ██║ ████╗  ██║ ██║ ╚══██╔══╝',
  '█████╗   ██║ █╗ ██║ ██║ ██╔██╗ ██║ ██║    ██║   ',
  '██╔══╝   ██║███╗██║ ██║ ██║╚██╗██║ ██║    ██║   ',
  '██║      ╚███╔███╔╝ ██║ ██║ ╚████║ ██║    ██║   ',
  '╚═╝       ╚══╝╚══╝  ╚═╝ ╚═╝  ╚═══╝ ╚═╝    ╚═╝   ',
];

const DISPLAY_LINES = LOGO_LINES.map((line) => line.replace(/ /g, '\u00A0'));

const MONO_ADVANCE_RATIO = 0.61;
const MIN_FONT_SIZE = 4;
const LINE_HEIGHT_RATIO = 1.12;
const LONGEST_LINE = LOGO_LINES.reduce((max, line) => Math.max(max, line.length), 0);

interface FwinitLogoProps {
  fontSize?: number;
  color?: string;
}

export function FwinitLogo({ fontSize = 12, color }: FwinitLogoProps) {
  const palette = usePalette();
  const [availableWidth, setAvailableWidth] = useState(0);
  const fittedFontSize =
    availableWidth > 0
      ? Math.min(fontSize, availableWidth / (LONGEST_LINE * MONO_ADVANCE_RATIO))
      : fontSize;
  const effectiveFontSize = Math.max(MIN_FONT_SIZE, Math.floor(fittedFontSize * 100) / 100);

  const handleLayout = (event: LayoutChangeEvent) => {
    setAvailableWidth(event.nativeEvent.layout.width);
  };

  return (
    <View
      style={styles.measure}
      onLayout={handleLayout}
      accessibilityLabel="fwinit"
      accessibilityRole="image"
    >
      <View style={styles.stack}>
        {DISPLAY_LINES.map((line, index) => (
          <Text
            key={index}
            selectable={false}
            numberOfLines={1}
            allowFontScaling={false}
            style={[
              styles.logo,
              {
                color: color ?? palette.accent,
                fontSize: effectiveFontSize,
                lineHeight: effectiveFontSize * LINE_HEIGHT_RATIO,
              },
            ]}
          >
            {line}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  measure: {
    alignSelf: 'stretch',
    maxWidth: '100%',
  },
  stack: {
    alignSelf: 'flex-start',
  },
  logo: {
    fontFamily: monoFont,
    fontWeight: fontWeight.bold,
    letterSpacing: 0,
  },
});
