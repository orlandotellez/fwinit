// Not-found route: centered error state with the missing path and a home action.
import { usePathname, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenWrapper } from '@/src/shared/components/layout/ScreenWrapper';
import { AppButton } from '@/src/shared/components/ui/AppButton';
import { AppIconBox } from '@/src/shared/components/ui/AppIconBox';
import { spacing, typography, usePalette } from '@/src/shared/lib';

export default function NotFoundScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const palette = usePalette();
  const insets = useSafeAreaInsets();

  return (
    <ScreenWrapper noPadding>
      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + spacing.lg,
            paddingBottom: insets.bottom + spacing.lg,
          },
        ]}
      >
        <AppIconBox icon="compass" color={palette.textMuted} />
        <Text
          accessibilityRole="text"
          style={[styles.message, { color: palette.textMuted }]}
        >
          {`Página no encontrada: ${pathname}`}
        </Text>
        <AppButton
          label="Ir al inicio"
          variant="primary"
          icon="home"
          onPress={() => router.replace('/')}
          style={styles.action}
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
  message: {
    ...typography.bodyLarge,
    textAlign: 'center',
  },
  action: {
    marginTop: spacing.sm,
  },
});
