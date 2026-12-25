import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider as FwinitThemeProvider, useIsDarkTheme, useThemeColors } from '@/src/shared/lib';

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

function RootLayoutContent() {
  const colors = useThemeColors();
  const isDark = useIsDarkTheme();
  const baseTheme = isDark ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      primary: colors.primary,
      background: colors.surface,
      card: colors.surface,
      text: colors.onSurface,
      border: colors.outlineVariant,
      notification: colors.primary,
    },
  };

  return (
    <ThemeProvider value={navigationTheme}>
      <SafeAreaProvider>
        <View style={[styles.container, { backgroundColor: colors.surface }]}>
          <NavigationBar style="auto" />
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.surface },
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
      </SafeAreaProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <FwinitThemeProvider>
      <RootLayoutContent />
    </FwinitThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
  },
});
