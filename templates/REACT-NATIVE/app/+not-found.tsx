// Not-found route: centered error state with icon box and home action.
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenWrapper } from '@/src/shared/components/layout/ScreenWrapper';
import { AppButton } from '@/src/shared/components/ui/AppButton';
import { AppIconBox } from '@/src/shared/components/ui/AppIconBox';
import { spacing, typography, usePalette } from '@/src/shared/lib';

export default function NotFoundScreen() {
  const router = useRouter();
  const palette = usePalette();

  return (
    <ScreenWrapper>
      <View style={styles.content}>
        <AppIconBox icon="alert-triangle" color={palette.danger} />
        <View style={styles.text}>
          <Text style={[styles.title, { color: palette.textPrimary }]}>
            Página no encontrada
          </Text>
          <Text style={[styles.subtitle, { color: palette.textMuted }]}>
            Lo sentimos, la página que buscas no existe o fue movida.
          </Text>
        </View>
        <AppButton
          label="Volver al inicio"
          variant="primary"
          style={styles.action}
          onPress={() => router.replace('/')}
        />
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  text: {
    alignItems: 'center',
    gap: spacing.xs,
    maxWidth: 420,
  },
  title: {
    ...typography.headlineSmall,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.bodyLarge,
    textAlign: 'center',
  },
  action: {
    marginTop: spacing.sm,
  },
});
