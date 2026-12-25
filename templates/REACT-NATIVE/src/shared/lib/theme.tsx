// Theme context: preference persistence, web document attribute, Material 3
// scheme and semantic palette for light and dark modes.
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type PropsWithChildren,
} from 'react';
import { Platform, useColorScheme } from 'react-native';
import {
  darkColors,
  darkPalette,
  lightColors,
  lightPalette,
  type Palette,
  type ThemeColors,
} from './colors';

export type ThemePreference = 'system' | 'light' | 'dark';

interface ThemeContextValue {
  preference: ThemePreference;
  isDark: boolean;
  colors: ThemeColors;
  palette: Palette;
  setPreference: (preference: ThemePreference) => void;
  toggleTheme: () => void;
}

const STORAGE_KEY = 'fwinit:theme';

function readStoredPreference(): ThemePreference {
  if (Platform.OS !== 'web') return 'system';
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'system') {
      return stored;
    }
  } catch {
    return 'system';
  }
  return 'system';
}

function persistPreference(preference: ThemePreference) {
  if (Platform.OS !== 'web') return;
  try {
    if (preference === 'system') {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, preference);
    }
  } catch {
    return;
  }
}

function applyWebDocumentTheme(preference: ThemePreference, isDark: boolean) {
  if (Platform.OS !== 'web') return;
  const root = document.documentElement;
  if (preference === 'system') {
    root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }
}

let currentPreference: ThemePreference = readStoredPreference();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function setStoredPreference(next: ThemePreference) {
  currentPreference = next;
  persistPreference(next);
  listeners.forEach((listener) => listener());
}

function getPreferenceSnapshot(): ThemePreference {
  return currentPreference;
}

function getServerPreferenceSnapshot(): ThemePreference {
  return 'system';
}

function getHydratedSnapshot(): boolean {
  return true;
}

function getServerHydratedSnapshot(): boolean {
  return false;
}

function subscribeNoop() {
  return () => {};
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme();
  const preference = useSyncExternalStore(
    subscribe,
    getPreferenceSnapshot,
    getServerPreferenceSnapshot
  );
  const hydrated = useSyncExternalStore(
    subscribeNoop,
    getHydratedSnapshot,
    getServerHydratedSnapshot
  );

  const isDark = hydrated
    ? preference === 'system'
      ? systemScheme === 'dark'
      : preference === 'dark'
    : false;
  const colors = isDark ? darkColors : lightColors;
  const palette = isDark ? darkPalette : lightPalette;

  useEffect(() => {
    if (!hydrated) return;
    applyWebDocumentTheme(preference, isDark);
  }, [hydrated, preference, isDark]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      preference,
      isDark,
      colors,
      palette,
      setPreference: (next) => {
        setStoredPreference(next);
      },
      toggleTheme: () => {
        const next: ThemePreference = isDark ? 'light' : 'dark';
        setStoredPreference(next);
      },
    }),
    [preference, isDark, colors, palette]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return context;
}

export function useThemeColors(): ThemeColors {
  return useTheme().colors;
}

export function usePalette(): Palette {
  return useTheme().palette;
}

export function useIsDarkTheme(): boolean {
  return useTheme().isDark;
}
