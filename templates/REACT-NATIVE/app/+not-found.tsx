import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenWrapper } from '@/src/shared/components/layout/ScreenWrapper';
import {
  darkColors,
  lightColors,
  radius,
  spacing,
  typography,
  useIsDarkTheme,
  type ThemeColors,
} from '@/src/shared/lib';

export default function NotFoundScreen() {
  const router = useRouter();
  const styles = useIsDarkTheme() ? darkStyles : lightStyles;

  return (
    <ScreenWrapper style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.emoji}>🔍</Text>
        <Text style={styles.title}>Página no encontrada</Text>
        <Text style={styles.subtitle}>
          Lo sentimos, la página que buscas no existe o fue movida.
        </Text>
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.button}
          onPress={() => router.replace('/')}
        >
          <Text style={styles.buttonText}>Volver al inicio</Text>
        </TouchableOpacity>
      </View>
    </ScreenWrapper>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      backgroundColor: colors.surface,
      justifyContent: 'center',
      alignItems: 'center',
    },
    content: {
      alignItems: 'center',
      paddingHorizontal: spacing.xl,
    },
    emoji: {
      fontSize: 64,
      marginBottom: spacing.lg,
    },
    title: {
      fontSize: typography.fontSize.title,
      fontWeight: typography.fontWeight.bold,
      color: colors.onSurface,
      marginBottom: spacing.sm,
    },
    subtitle: {
      fontSize: typography.fontSize.body2,
      color: colors.onSurfaceVariant,
      textAlign: 'center',
      lineHeight: 22,
      marginBottom: spacing.xl,
    },
    button: {
      backgroundColor: colors.primary,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.xl,
      borderRadius: radius.full,
    },
    buttonText: {
      fontSize: typography.fontSize.body2,
      fontWeight: typography.fontWeight.semibold,
      color: colors.onPrimary,
    },
  });
}

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);
