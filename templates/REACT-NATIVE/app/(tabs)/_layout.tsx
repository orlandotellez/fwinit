// App shell layout: desktop sidebar and mobile header with bottom navigation.
import { Slot, usePathname, useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FwinitLogo } from '@/src/shared/components/ui/FwinitLogo';
import { ThemeToggle } from '@/src/shared/components/ui/ThemeToggle';
import {
  darkPalette,
  hairline,
  lightPalette,
  radius,
  spacing,
  typography,
  useIsDarkTheme,
  useIsDesktop,
  usePalette,
  type Palette,
} from '@/src/shared/lib';

type NavHref = '/' | '/project' | '/systems';
type NavIcon = 'home' | 'folder' | 'layers';

const NAV_ITEMS: { href: NavHref; label: string; icon: NavIcon }[] = [
  { href: '/', label: 'Inicio', icon: 'home' },
  { href: '/project', label: 'Proyecto', icon: 'folder' },
  { href: '/systems', label: 'Sistemas', icon: 'layers' },
];

const SIDEBAR_WIDTH = 248;
const HEADER_TOOLBAR_HEIGHT = 56;
const BOTTOM_NAV_HEIGHT = 64;
const NAV_ICON_SIZE = 24;

function isActivePath(pathname: string, href: NavHref): boolean {
  if (href === '/') return pathname === '/' || pathname === '/(tabs)';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function DesktopTabLayout() {
  const isDesktop = useIsDesktop();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const router = useRouter();
  const palette = usePalette();
  const styles = useIsDarkTheme() ? darkStyles : lightStyles;

  const navigate = (href: NavHref) => {
    router.navigate(href);
  };

  if (isDesktop) {
    return (
      <View style={styles.shellRow}>
        <View
          style={[
            styles.sidebar,
            {
              paddingTop: insets.top + spacing.lg,
              paddingBottom: insets.bottom + spacing.lg,
            },
          ]}
        >
          <View style={styles.sidebarBrand}>
            <FwinitLogo fontSize={4.4} />
            <Text style={styles.sidebarSubtitle}>Scaffolding full stack</Text>
          </View>

          <View style={styles.sidebarNav}>
            {NAV_ITEMS.map((item) => {
              const active = isActivePath(pathname, item.href);
              const tint = active ? palette.accent : palette.textMuted;
              return (
                <Pressable
                  key={item.href}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => navigate(item.href)}
                  style={[
                    styles.navItem,
                    active && { backgroundColor: palette.accentSoft },
                  ]}
                >
                  <Feather name={item.icon} size={NAV_ICON_SIZE} color={tint} />
                  <Text style={[styles.navLabel, { color: tint }]}>{item.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.sidebarFooter}>
            <ThemeToggle />
          </View>
        </View>

        <View
          style={[
            styles.content,
            {
              paddingTop: insets.top,
            },
          ]}
        >
          <Slot />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.shellColumn}>
      <View
        style={[
          styles.mobileHeader,
          {
            minHeight: HEADER_TOOLBAR_HEIGHT + insets.top,
            paddingTop: insets.top,
          },
        ]}
      >
        <FwinitLogo fontSize={3.4} />
        <ThemeToggle compact />
      </View>

      <View style={styles.content}>
        <Slot />
      </View>

      <View
        style={[
          styles.bottomNav,
          {
            height: BOTTOM_NAV_HEIGHT + insets.bottom,
            paddingBottom: insets.bottom,
          },
        ]}
      >
        {NAV_ITEMS.map((item) => {
          const active = isActivePath(pathname, item.href);
          const tint = active ? palette.accent : palette.textMuted;
          return (
            <Pressable
              key={item.href}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => navigate(item.href)}
              style={styles.bottomNavItem}
            >
              <View
                style={[
                  styles.bottomNavIndicator,
                  active && { backgroundColor: palette.accentSoft },
                ]}
              >
                <Feather name={item.icon} size={NAV_ICON_SIZE} color={tint} />
              </View>
              <Text style={[styles.bottomNavLabel, { color: tint }]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    shellRow: {
      flex: 1,
      width: '100%',
      flexDirection: 'row',
      backgroundColor: palette.bgBase,
    },
    shellColumn: {
      flex: 1,
      width: '100%',
      flexDirection: 'column',
      backgroundColor: palette.bgBase,
    },
    sidebar: {
      width: SIDEBAR_WIDTH,
      flexShrink: 0,
      backgroundColor: palette.bgElevated,
      borderRightWidth: hairline,
      borderRightColor: palette.border,
      paddingHorizontal: spacing.md,
    },
    sidebarBrand: {
      gap: spacing.xs,
      marginBottom: spacing.xl,
    },
    sidebarSubtitle: {
      ...typography.bodySmall,
      color: palette.textMuted,
    },
    sidebarNav: {
      gap: spacing.xs,
    },
    navItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.md,
      paddingVertical: 10,
      borderRadius: radius.md,
    },
    navLabel: {
      ...typography.labelLarge,
    },
    sidebarFooter: {
      marginTop: 'auto',
      paddingTop: spacing.lg,
    },
    content: {
      flex: 1,
      minWidth: 0,
      minHeight: 0,
      backgroundColor: palette.bgBase,
    },
    mobileHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.md,
      backgroundColor: palette.bgBase,
      borderBottomWidth: hairline,
      borderBottomColor: palette.border,
    },
    bottomNav: {
      flexDirection: 'row',
      alignItems: 'stretch',
      backgroundColor: palette.bgElevated,
      borderTopWidth: hairline,
      borderTopColor: palette.border,
    },
    bottomNavItem: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.xs,
    },
    bottomNavIndicator: {
      width: 64,
      height: 32,
      borderRadius: radius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    bottomNavLabel: {
      ...typography.labelMedium,
    },
  });

const lightStyles = createStyles(lightPalette);
const darkStyles = createStyles(darkPalette);
