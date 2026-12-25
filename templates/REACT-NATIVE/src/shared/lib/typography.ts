// Typography tokens copied from the Flutter template AppTypography scale so both
// templates share sizes, weights, tracking and line heights.
import { Platform, type TextStyle } from 'react-native';

export const monoFont = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

export const fontFamily = {
  sans: undefined as string | undefined,
  mono: monoFont,
};

export const fontWeight = {
  regular: '400' as TextStyle['fontWeight'],
  medium: '500' as TextStyle['fontWeight'],
  semibold: '600' as TextStyle['fontWeight'],
  bold: '700' as TextStyle['fontWeight'],
};

export const typography = {
  displayLarge: { fontSize: 44, fontWeight: '700', letterSpacing: -1.32, lineHeight: 51 },
  displayMedium: { fontSize: 36, fontWeight: '700', letterSpacing: -1.08, lineHeight: 41 },
  displaySmall: { fontSize: 30, fontWeight: '700', letterSpacing: -0.6, lineHeight: 36 },
  headlineLarge: { fontSize: 32, fontWeight: '700', letterSpacing: -0.64, lineHeight: 38 },
  headlineMedium: { fontSize: 26, fontWeight: '700', letterSpacing: -0.52, lineHeight: 33 },
  headlineSmall: { fontSize: 22, fontWeight: '700', letterSpacing: -0.22, lineHeight: 29 },
  titleLarge: { fontSize: 20, fontWeight: '600', letterSpacing: -0.2, lineHeight: 27 },
  titleMedium: { fontSize: 17, fontWeight: '600', letterSpacing: 0, lineHeight: 24 },
  titleSmall: { fontSize: 15, fontWeight: '600', letterSpacing: 0, lineHeight: 21 },
  bodyLarge: { fontSize: 16, fontWeight: '400', letterSpacing: 0, lineHeight: 26 },
  bodyMedium: { fontSize: 14, fontWeight: '400', letterSpacing: 0, lineHeight: 22 },
  bodySmall: { fontSize: 13, fontWeight: '400', letterSpacing: 0, lineHeight: 20 },
  labelLarge: { fontSize: 14, fontWeight: '600', letterSpacing: 0.28, lineHeight: 20 },
  labelMedium: { fontSize: 12, fontWeight: '600', letterSpacing: 0.2, lineHeight: 17 },
  labelSmall: { fontSize: 11, fontWeight: '600', letterSpacing: 0.2, lineHeight: 15 },
  sectionLabel: { fontSize: 12, fontWeight: '600', letterSpacing: 1.44, lineHeight: 17 },
  fontSize: {
    caption: 11,
    caption2: 12,
    body: 14,
    body2: 15,
    subtitle: 17,
    title: 22,
    title2: 26,
    display: 32,
  },
  fontWeight: {
    regular: '400' as TextStyle['fontWeight'],
    medium: '500' as TextStyle['fontWeight'],
    semibold: '600' as TextStyle['fontWeight'],
    bold: '700' as TextStyle['fontWeight'],
  },
  fontFamily,
} as const;
