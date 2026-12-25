import { Platform, type TextStyle } from 'react-native';

export const monoFont = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

export const typography = {
  fontFamily: {
    display: undefined as string | undefined,
    body: undefined as string | undefined,
    mono: monoFont,
  },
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
} as const;
