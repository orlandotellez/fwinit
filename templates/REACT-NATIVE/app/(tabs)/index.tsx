// Home tab: brand welcome, design-system narrative and example navigation rows.
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenWrapper } from '@/src/shared/components/layout/ScreenWrapper';
import { AppBar } from '@/src/shared/components/ui/AppBar';
import { AppCard } from '@/src/shared/components/ui/AppCard';
import { FwinitLogo } from '@/src/shared/components/ui/FwinitLogo';
import { Hairline } from '@/src/shared/components/ui/Hairline';
import { NavRow } from '@/src/shared/components/ui/NavRow';
import { Reveal } from '@/src/shared/components/ui/Reveal';
import { SectionHeader } from '@/src/shared/components/ui/SectionHeader';
import { spacing, typography, usePalette } from '@/src/shared/lib';

export default function HomeScreen() {
  const palette = usePalette();
  const router = useRouter();

  return (
    <ScreenWrapper noPadding>
      <AppBar title="Inicio" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Reveal>
          <View>
            <FwinitLogo fontSize={11} />
            <Text style={[styles.title, { color: palette.textPrimary }]}>
              Empieza desde un sistema de diseño real.
            </Text>
            <Text style={[styles.subtitle, { color: palette.textMuted }]}>
              Cada token de color, tamaño y movimiento se define una vez y se usa en todas partes.
            </Text>
            <Hairline style={styles.rule} />
          </View>
        </Reveal>
        <View style={styles.examples}>
          <SectionHeader title="Ejemplos" />
          <AppCard padding={0}>
            <NavRow
              icon="plus-circle"
              title="Contador"
              subtitle="Una pantalla, un estado local síncrono."
              onPress={() => router.push('/counter')}
            />
            <Hairline indent={spacing.md} endIndent={spacing.md} />
            <NavRow
              icon="layers"
              title="Componentes"
              subtitle="Todos los widgets compartidos, con sus estados."
              onPress={() => router.push('/components')}
            />
          </AppCard>
        </View>
      </ScrollView>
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
  title: {
    ...typography.displaySmall,
    marginTop: spacing.xl,
  },
  subtitle: {
    ...typography.bodyLarge,
    marginTop: spacing.sm,
  },
  rule: {
    marginTop: spacing.xl,
  },
  examples: {
    marginTop: spacing.lg,
  },
});
