// Theme preference switcher rendered as the Flutter segmented control.
import { useTheme, type ThemePreference } from '@/src/shared/lib';
import { SegmentedControl, type SegmentedControlOption } from './SegmentedControl';

interface ThemeToggleProps {
  compact?: boolean;
}

const THEME_OPTIONS: readonly SegmentedControlOption<ThemePreference>[] = [
  {
    value: 'system',
    icon: 'smartphone',
    accessibilityLabel: 'Seguir el tema del sistema',
  },
  { value: 'light', icon: 'sun', accessibilityLabel: 'Cambiar a modo claro' },
  { value: 'dark', icon: 'moon', accessibilityLabel: 'Cambiar a modo oscuro' },
];

export function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const { preference, setPreference } = useTheme();

  return (
    <SegmentedControl
      options={THEME_OPTIONS}
      value={preference}
      onChange={setPreference}
      style={compact ? { alignSelf: 'flex-end' } : undefined}
    />
  );
}
