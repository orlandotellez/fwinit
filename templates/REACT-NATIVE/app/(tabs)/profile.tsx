// Profile tab: account summary, persisted theme preference, notifications, about and logout.
import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useAuth } from '@/src/features/auth/AuthContext';
import { ScreenWrapper } from '@/src/shared/components/layout/ScreenWrapper';
import { AppAvatar } from '@/src/shared/components/ui/AppAvatar';
import { AppBar } from '@/src/shared/components/ui/AppBar';
import { AppButton } from '@/src/shared/components/ui/AppButton';
import { AppCard } from '@/src/shared/components/ui/AppCard';
import { AppIconBox } from '@/src/shared/components/ui/AppIconBox';
import { ConfirmDialog } from '@/src/shared/components/ui/ConfirmDialog';
import { Hairline } from '@/src/shared/components/ui/Hairline';
import { NavRow } from '@/src/shared/components/ui/NavRow';
import { SectionHeader } from '@/src/shared/components/ui/SectionHeader';
import {
  SegmentedControl,
  type SegmentedControlOption,
} from '@/src/shared/components/ui/SegmentedControl';
import { useSnackBar } from '@/src/shared/components/ui/SnackBar';
import {
  spacing,
  typography,
  usePalette,
  useTheme,
  type ThemePreference,
} from '@/src/shared/lib';

const THEME_OPTIONS: readonly SegmentedControlOption<ThemePreference>[] = [
  { value: 'system', label: 'Sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
];

const noop = () => undefined;

export default function ProfileScreen() {
  const palette = usePalette();
  const { preference, setPreference } = useTheme();
  const { logout } = useAuth();
  const snackBar = useSnackBar();
  const [confirmVisible, setConfirmVisible] = useState(false);

  const handleConfirmLogout = () => {
    setConfirmVisible(false);
    logout();
  };

  return (
    <ScreenWrapper noPadding>
      <AppBar title="Perfil" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <AppCard>
          <View style={styles.accountRow}>
            <AppAvatar name="Demo User" radius={28} />
            <View style={styles.accountText}>
              <Text style={[styles.accountName, { color: palette.textPrimary }]}>
                Usuario Demo
              </Text>
              <Text style={[styles.accountEmail, { color: palette.textMuted }]}>
                demo@example.com
              </Text>
            </View>
          </View>
        </AppCard>

        <View style={styles.section}>
          <SectionHeader
            title="Apariencia"
            subtitle="Sigue tu dispositivo de forma predeterminada."
          />
          <AppCard>
            <View style={styles.row}>
              <AppIconBox icon="sun" color={palette.accent} />
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                Tema
              </Text>
            </View>
            <SegmentedControl
              options={THEME_OPTIONS}
              value={preference}
              onChange={setPreference}
              style={styles.segmented}
            />
          </AppCard>
        </View>

        <View style={styles.section}>
          <SectionHeader title="Cuenta" />
          <AppCard padding={0}>
            <View style={styles.notificationRow}>
              <AppIconBox icon="bell" color={palette.accent} />
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                Notificaciones
              </Text>
              <Switch
                value
                onValueChange={noop}
                trackColor={{ false: palette.border, true: palette.accent }}
                thumbColor={palette.onAccent}
                accessibilityLabel="Notificaciones"
              />
            </View>
            <Hairline indent={spacing.md} endIndent={spacing.md} />
            <NavRow
              icon="info"
              title="Acerca de"
              subtitle="Clean Architecture, React Native y un sistema de diseño para claro y oscuro."
              onPress={() => snackBar.show('Próximamente.')}
            />
          </AppCard>
        </View>

        <AppButton
          label="Cerrar sesión"
          onPress={() => setConfirmVisible(true)}
          variant="outline"
          icon="log-out"
          expanded
          style={styles.logout}
        />
      </ScrollView>
      <ConfirmDialog
        visible={confirmVisible}
        title="¿Cerrar sesión?"
        message="Tendrás que iniciar sesión de nuevo."
        confirmLabel="Cerrar sesión"
        cancelLabel="Cancelar"
        destructive
        onConfirm={handleConfirmLogout}
        onCancel={() => setConfirmVisible(false)}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    padding: spacing.md,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  accountText: {
    flex: 1,
    gap: spacing.xs,
  },
  accountName: {
    ...typography.titleMedium,
  },
  accountEmail: {
    ...typography.bodySmall,
  },
  section: {
    marginTop: spacing.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rowTitle: {
    ...typography.titleMedium,
    flex: 1,
  },
  segmented: {
    marginTop: spacing.md,
  },
  notificationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
  },
  logout: {
    marginTop: spacing.xl,
  },
});
