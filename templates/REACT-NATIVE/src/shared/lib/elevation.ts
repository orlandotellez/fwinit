// Surface stroke and overlay shadow tokens mirroring Flutter AppSpacing.
import type { ViewStyle } from 'react-native';

export const hairline = 1;

export function overlayShadow(shadowColor: string): ViewStyle {
  return {
    shadowColor,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 30,
    shadowOpacity: 1,
    elevation: 8,
  };
}
