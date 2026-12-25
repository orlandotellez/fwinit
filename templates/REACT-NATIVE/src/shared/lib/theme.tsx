// Theme context: persisted system/light/dark preference, document theme attribute
// and semantic palette for light and dark modes.
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type PropsWithChildren,
} from 'react';
import { Platform, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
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

const WEB_STORAGE_KEY = 'fwinit:theme';
const NATIVE_STORAGE_KEY = 'fwiflu.theme_mode';

function resolvePreference(raw: string | null | undefined): ThemePreference {
  if (raw === 'light' || raw === 'dark' || raw === 'system') {
    return raw;
  }
  return 'system';
}

function readWebPreference(): ThemePreference {
  if (Platform.OS !== 'web') return 'system';
  try {
    return resolvePreference(window.localStorage.getItem(WEB_STORAGE_KEY));
  } catch {
    return 'system';
  }
}

function persistPreference(preference: ThemePreference) {
  if (Platform.OS === 'web') {
    try {
      if (preference === 'system') {
        window.localStorage.removeItem(WEB_STORAGE_KEY);
      } else {
        window.localStorage.setItem(WEB_STORAGE_KEY, preference);
      }
    } catch {
      return;
    }
    return;
  }
  AsyncStorage.setItem(NATIVE_STORAGE_KEY, preference).catch(() => {});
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

let currentPreference: ThemePreference = 'system';
let hydrated = false;
let preferenceTouched = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function setStoredPreference(next: ThemePreference) {
  preferenceTouched = true;
  currentPreference = next;
  persistPreference(next);
  emit();
}

function getPreferenceSnapshot(): ThemePreference {
  return currentPreference;
}

function getServerPreferenceSnapshot(): ThemePreference {
  return 'system';
}

function getHydratedSnapshot(): boolean {
  return hydrated;
}

function getServerHydratedSnapshot(): boolean {
  return false;
}

function finishHydration(stored: ThemePreference) {
  if (!preferenceTouched) {
    currentPreference = stored;
  }
  hydrated = true;
  emit();
}

function hydratePreference(): () => void {
  let cancelled = false;
  const finish = (stored: ThemePreference) => {
    if (cancelled) return;
    finishHydration(stored);
  };
  if (Platform.OS === 'web') {
    finish(readWebPreference());
    return () => {
      cancelled = true;
    };
  }
  AsyncStorage.getItem(NATIVE_STORAGE_KEY)
    .then((raw) => finish(resolvePreference(raw)))
    .catch(() => finish('system'));
  return () => {
    cancelled = true;
  };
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
    subscribe,
    getHydratedSnapshot,
    getServerHydratedSnapshot
  );

  useEffect(() => hydratePreference(), []);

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
