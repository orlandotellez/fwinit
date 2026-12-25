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
  darkColors,
  lightColors,
  radius,
  spacing,
  typography,
  useIsDarkTheme,
  useIsDesktop,
  useThemeColors,
  type ThemeColors,
} from '@/src/shared/lib';

type NavHref = '/' | '/project' | '/systems';
type NavIcon = 'home' | 'folder' | 'layers';

const NAV_ITEMS: { href: NavHref; label: string; icon: NavIcon }[] = [
  { href: '/', label: 'Inicio', icon: 'home' },
  { href: '/project', label: 'Proyecto', icon: 'folder' },
  { href: '/systems', label: 'Sistemas', icon: 'layers' },
];

function isActivePath(pathname: string, href: NavHref): boolean {
  if (href === '/') return pathname === '/' || pathname === '/(tabs)';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function DesktopTabLayout() {
  const isDesktop = useIsDesktop();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const router = useRouter();
  const colors = useThemeColors();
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
            <Text style={[styles.sidebarSubtitle, { color: colors.onSurfaceVariant }]}>
              Scaffolding full stack
            </Text>
          </View>

          <View style={styles.sidebarNav}>
            {NAV_ITEMS.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <Pressable
                  key={item.href}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => navigate(item.href)}
                  style={[
                    styles.navItem,
                    active && { backgroundColor: colors.primaryContainer },
                  ]}
                >
                  <Feather
                    name={item.icon}
                    size={18}
                    color={active ? colors.onPrimaryContainer : colors.onSurfaceVariant}
                  />
                  <Text
                    style={[
                      styles.navLabel,
                      { color: active ? colors.onPrimaryContainer : colors.onSurfaceVariant },
                      active && styles.navLabelActive,
                    ]}
                  >
                    {item.label}
                  </Text>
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
              backgroundColor: colors.surface,
            },
          ]}
        >
          <Slot />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.shellColumn, { backgroundColor: colors.surface }]}>
      <View
        style={[
          styles.mobileHeader,
          {
            paddingTop: insets.top + spacing.sm,
            backgroundColor: colors.surface,
            borderBottomColor: colors.outlineVariant,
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
            height: 60 + insets.bottom,
            paddingBottom: insets.bottom,
            backgroundColor: colors.surfaceContainerLowest,
            borderTopColor: colors.outlineVariant,
          },
        ]}
      >
        {NAV_ITEMS.map((item) => {
          const active = isActivePath(pathname, item.href);
          const tint = active ? colors.primary : colors.onSurfaceVariant;
          return (
            <Pressable
              key={item.href}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => navigate(item.href)}
              style={styles.bottomNavItem}
            >
              <Feather name={item.icon} size={21} color={tint} />
              <Text style={[styles.bottomNavLabel, { color: tint }]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    shellRow: {
      flex: 1,
      width: '100%',
      flexDirection: 'row',
    },
    shellColumn: {
      flex: 1,
      width: '100%',
      flexDirection: 'column',
    },
    sidebar: {
      width: 248,
      flexShrink: 0,
      backgroundColor: colors.surfaceContainerLowest,
      borderRightWidth: 1,
      borderRightColor: colors.outlineVariant,
      paddingHorizontal: spacing.md,
    },
    sidebarBrand: {
      gap: spacing.xs,
      marginBottom: spacing.xl,
    },
    sidebarSubtitle: {
      fontSize: typography.fontSize.caption2,
    },
    sidebarNav: {
      gap: spacing.xs,
    },
    navItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm + 2,
      borderRadius: radius.full,
    },
    navLabel: {
      fontSize: typography.fontSize.body2,
    },
    navLabelActive: {
      fontWeight: typography.fontWeight.semibold,
    },
    sidebarFooter: {
      marginTop: 'auto',
      paddingTop: spacing.lg,
    },
    content: {
      flex: 1,
      minWidth: 0,
      minHeight: 0,
    },
    mobileHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.sm,
      borderBottomWidth: 1,
    },
    bottomNav: {
      flexDirection: 'row',
      alignItems: 'stretch',
      borderTopWidth: 1,
    },
    bottomNavItem: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
      paddingTop: spacing.xs,
    },
    bottomNavLabel: {
      fontSize: typography.fontSize.caption,
      fontWeight: typography.fontWeight.medium,
    },
  });

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);
