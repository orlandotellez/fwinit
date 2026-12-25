import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { monoFont, spacing, useThemeColors } from '@/src/shared/lib';

const LOGO_LINES = [
  '███████╗ ██╗    ██╗ ██╗ ███╗   ██╗ ██╗ ████████╗',
  '██╔════╝ ██║    ██║ ██║ ████╗  ██║ ██║ ╚══██╔══╝',
  '█████╗   ██║ █╗ ██║ ██║ ██╔██╗ ██║ ██║    ██║   ',
  '██╔══╝   ██║███╗██║ ██║ ██║╚██╗██║ ██║    ██║   ',
  '██║      ╚███╔███╔╝ ██║ ██║ ╚████║ ██║    ██║   ',
  '╚═╝       ╚══╝╚══╝  ╚═╝ ╚═╝  ╚═══╝ ╚═╝    ╚═╝   ',
];

interface FwinitLogoProps {
  fontSize?: number;
}

export function FwinitLogo({ fontSize = 7 }: FwinitLogoProps) {
  const colors = useThemeColors();

  return (
    <View accessibilityLabel="fwinit" accessibilityRole="image">
      <Text
        selectable={false}
        style={[
          styles.logo,
          {
            color: colors.primary,
            fontSize,
            lineHeight: fontSize * 1.08,
          },
        ]}
      >
        {LOGO_LINES.join('\n')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  logo: {
    fontFamily: monoFont,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginBottom: spacing.xs,
  },
});
