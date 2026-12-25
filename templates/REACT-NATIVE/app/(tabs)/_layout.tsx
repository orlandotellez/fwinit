// App shell layout: bottom navigation on narrow screens and left sidebar on wide screens.
import Feather from '@expo/vector-icons/Feather';
import { Slot, usePathname, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FwinitLogo } from '@/src/shared/components/ui/FwinitLogo';
import { ThemeToggle } from '@/src/shared/components/ui/ThemeToggle';
import {
  hairline,
  radius,
  spacing,
  typography,
  useIsDesktop,
  usePalette,
} from '@/src/shared/lib';

type TabHref = '/' | '/posts' | '/proyecto' | '/sistemas' | '/profile';
type TabIcon = 'home' | 'file-text' | 'folder' | 'grid' | 'user';

interface TabDestination {
  href: TabHref;
  label: string;
  icon: TabIcon;
}

const TAB_DESTINATIONS: TabDestination[] = [
  { href: '/', label: 'Inicio', icon: 'home' },
  { href: '/posts', label: 'Publicaciones', icon: 'file-text' },
  { href: '/proyecto', label: 'Proyecto', icon: 'folder' },
  { href: '/sistemas', label: 'Sistemas', icon: 'grid' },
  { href: '/profile', label: 'Perfil', icon: 'user' },
];

const SIDEBAR_WIDTH = 248;
const NAV_ITEM_HEIGHT = 48;
const BOTTOM_NAV_HEIGHT = 64;
const NAV_ICON_SIZE = 24;
const INDICATOR_WIDTH = 64;
const INDICATOR_HEIGHT = 32;

function activeHref(pathname: string): TabHref {
  if (pathname === '/posts' || pathname.startsWith('/posts/')) return '/posts';
  if (pathname === '/proyecto' || pathname.startsWith('/proyecto/')) return '/proyecto';
  if (pathname === '/sistemas' || pathname.startsWith('/sistemas/')) return '/sistemas';
  if (pathname === '/profile' || pathname.startsWith('/profile/')) return '/profile';
  return '/';
}

function SidebarItem({
  destination,
  active,
  onPress,
}: {
  destination: TabDestination;
  active: boolean;
  onPress: () => void;
}) {
  const palette = usePalette();
  const [hovered, setHovered] = useState(false);
  const tint = active ? palette.accent : palette.textMuted;

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={[
        styles.navItem,
        (active || hovered) && { backgroundColor: palette.accentSoft },
      ]}
    >
      <Feather name={destination.icon} size={NAV_ICON_SIZE} color={tint} />
      <Text
        numberOfLines={1}
        style={[styles.navLabel, { color: tint }]}
      >
        {destination.label}
      </Text>
    </Pressable>
  );
}

function BottomNavItem({
  destination,
  active,
  onPress,
}: {
  destination: TabDestination;
  active: boolean;
  onPress: () => void;
}) {
  const palette = usePalette();
  const tint = active ? palette.accent : palette.textMuted;

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={styles.bottomNavItem}
    >
      <View
        style={[
          styles.bottomNavIndicator,
          active && { backgroundColor: palette.accentSoft },
        ]}
      >
        <Feather name={destination.icon} size={NAV_ICON_SIZE} color={tint} />
      </View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        style={[styles.bottomNavLabel, { color: tint }]}
      >
        {destination.label}
      </Text>
    </Pressable>
  );
}

export default function TabLayout() {
  const isDesktop = useIsDesktop();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const router = useRouter();
  const palette = usePalette();
  const current = activeHref(pathname);

  const navigate = (href: TabHref) => {
    router.navigate(href);
  };

  if (isDesktop) {
    return (
      <View style={[styles.shellRow, { backgroundColor: palette.bgBase }]}>
        <View
          style={[
            styles.sidebar,
            {
              backgroundColor: palette.bgElevated,
              borderRightColor: palette.border,
              paddingTop: insets.top + spacing.lg,
              paddingBottom: insets.bottom + spacing.lg,
            },
          ]}
        >
          <View style={styles.sidebarBrand}>
            <FwinitLogo fontSize={7} />
          </View>
          <View style={styles.sidebarNav}>
            {TAB_DESTINATIONS.map((item) => (
              <SidebarItem
                key={item.href}
                destination={item}
                active={current === item.href}
                onPress={() => navigate(item.href)}
              />
            ))}
          </View>
          <View
            style={[
              styles.sidebarFooter,
              { borderTopColor: palette.border },
            ]}
          >
            <ThemeToggle compact />
          </View>
        </View>

        <View style={[styles.content, { backgroundColor: palette.bgBase }]}>
          <Slot />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.shellColumn, { backgroundColor: palette.bgBase }]}>
      <View style={[styles.content, { backgroundColor: palette.bgBase }]}>
        <Slot />
      </View>

      <View
        style={[
          styles.bottomNav,
          {
            height: BOTTOM_NAV_HEIGHT + insets.bottom,
            paddingBottom: insets.bottom,
            backgroundColor: palette.bgElevated,
            borderTopColor: palette.border,
          },
        ]}
      >
        {TAB_DESTINATIONS.map((item) => (
          <BottomNavItem
            key={item.href}
            destination={item}
            active={current === item.href}
            onPress={() => navigate(item.href)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
    width: SIDEBAR_WIDTH,
    flexShrink: 0,
    flexDirection: 'column',
    borderRightWidth: hairline,
    paddingHorizontal: spacing.md,
  },
  sidebarBrand: {
    marginBottom: spacing.lg,
  },
  sidebarNav: {
    flex: 1,
    gap: spacing.xs,
  },
  sidebarFooter: {
    borderTopWidth: hairline,
    paddingTop: spacing.md,
    marginTop: spacing.md,
  },
  navItem: {
    minHeight: NAV_ITEM_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  navLabel: {
    ...typography.labelLarge,
    flexShrink: 1,
  },
  content: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
  },
  bottomNav: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderTopWidth: hairline,
  },
  bottomNavItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  bottomNavIndicator: {
    width: INDICATOR_WIDTH,
    height: INDICATOR_HEIGHT,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomNavLabel: {
    ...typography.labelSmall,
    textAlign: 'center',
  },
});
