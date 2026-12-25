// Root layout: theme and auth providers, auth guard, navigation theme, system bar chrome and root stack.
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, usePathname, useRouter, useSegments } from 'expo-router';
import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import 'react-native-reanimated';
import { AuthProvider, useAuth } from '@/src/features/auth/AuthContext';
import { SnackBarProvider } from '@/src/shared/components/ui/SnackBar';
import {
  ThemeProvider as FwinitThemeProvider,
  useIsDarkTheme,
  usePalette,
} from '@/src/shared/lib';

type RootRoutes = '(tabs)';

interface StackConfig {
  name: RootRoutes;
  headerShown: boolean;
  title?: string;
  presentation?: 'modal' | 'card' | 'fullScreenModal';
}

const ROOT_STACK: StackConfig[] = [
  {
    name: '(tabs)',
    headerShown: false,
  },
];

function AuthGuard() {
  const { loggedIn } = useAuth();
  const pathname = usePathname();
  const segments = useSegments();
  const router = useRouter();
  const segmentsReady = segments.length > 0;

  useEffect(() => {
    if (!segmentsReady || !pathname) return;
    const onLogin = pathname === '/login';
    if (!loggedIn && !onLogin) {
      router.replace('/login');
      return;
    }
    if (loggedIn && onLogin) {
      router.replace('/');
    }
  }, [loggedIn, pathname, router, segmentsReady]);

  return null;
}

function RootLayoutContent() {
  const palette = usePalette();
  const isDark = useIsDarkTheme();
  const baseTheme = isDark ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      primary: palette.accent,
      background: palette.bgBase,
      card: palette.bgBase,
      text: palette.textPrimary,
      border: palette.border,
      notification: palette.danger,
    },
  };

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    SystemUI.setBackgroundColorAsync(palette.bgElevated).catch(() => {});
  }, [palette.bgElevated]);

  return (
    <ThemeProvider value={navigationTheme}>
      <AuthGuard />
      <View style={[styles.container, { backgroundColor: palette.bgBase }]}>
        <NavigationBar style={isDark ? 'light' : 'dark'} />
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: palette.bgBase },
            animation: 'none',
          }}
        >
          {ROOT_STACK.map((route) => (
            <Stack.Screen
              key={route.name}
              name={route.name}
              options={{
                headerShown: route.headerShown,
                title: route.title,
                presentation: route.presentation,
              }}
            />
          ))}
        </Stack>
      </View>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <FwinitThemeProvider>
      <AuthProvider>
        <SnackBarProvider>
          <RootLayoutContent />
        </SnackBarProvider>
      </AuthProvider>
    </FwinitThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
  },
});
