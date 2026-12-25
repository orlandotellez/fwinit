// Systems tab: catalog of bundled design systems rendered as fwinit cards.
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenWrapper } from '@/src/shared/components/layout/ScreenWrapper';
import { AppCard } from '@/src/shared/components/ui/AppCard';
import { CodeBlock } from '@/src/shared/components/ui/CodeBlock';
import { SectionHeader } from '@/src/shared/components/ui/SectionHeader';
import { designSystems } from '@/src/shared/data/design-systems';
import {
  lightPalette,
  monoFont,
  radius,
  spacing,
  typography,
  usePalette,
} from '@/src/shared/lib';
import type { DesignSystemInfo } from '@/src/shared/types';

export default function SystemsScreen() {
  const palette = usePalette();

  return (
    <ScreenWrapper>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <SectionHeader title="Diseño" />
          <Text style={[styles.title, { color: palette.textPrimary }]}>
            {designSystems.length} sistemas de diseño
          </Text>
          <Text style={[styles.lede, { color: palette.textMuted }]}>
            Cada sistema llega con las 8 apps de gestión (barbería, inventario,
            POS, agenda, restaurante, finanzas, RRHH y CRM) y su template.json.
            `fwinit design` los copia completos en la raíz de tu proyecto.
          </Text>
        </View>

        <View style={styles.list}>
          {designSystems.map((system) => (
            <SystemCard key={system.id} system={system} />
          ))}
        </View>

        <AppCard style={styles.footerCard}>
          <View style={styles.footerBody}>
            <Text style={[styles.footerTitle, { color: palette.textPrimary }]}>
              Sistema completo en una línea
            </Text>
            <CodeBlock code="fwinit design md3 mi-proyecto" compact />
          </View>
        </AppCard>
      </ScrollView>
    </ScreenWrapper>
  );
}

function SystemCard({ system }: { system: DesignSystemInfo }) {
  const palette = usePalette();

  return (
    <AppCard style={styles.cardItem}>
      <View style={styles.cardBody}>
        <View style={styles.cardHeader}>
          <View style={[styles.swatch, { backgroundColor: system.accent }]}>
            <Text style={styles.swatchText}>
              {system.id.slice(0, 2).toUpperCase()}
            </Text>
          </View>
          <View style={styles.cardTitleWrap}>
            <Text style={[styles.cardName, { color: palette.textPrimary }]}>
              {system.name}
            </Text>
            <Text style={[styles.cardId, { color: palette.textFaint }]}>
              /{system.id}
            </Text>
          </View>
        </View>
        <Text style={[styles.cardTagline, { color: palette.textMuted }]}>
          {system.tagline}
        </Text>
        <Text selectable style={[styles.command, { color: palette.accent }]}>
          {system.command}
        </Text>
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.md,
  },
  header: {
    gap: spacing.sm,
    paddingTop: spacing.md,
    maxWidth: 820,
  },
  title: {
    ...typography.headlineLarge,
  },
  lede: {
    ...typography.bodyLarge,
  },
  list: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
    gap: spacing.sm,
  },
  cardItem: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 300,
    minWidth: 0,
  },
  cardBody: {
    gap: spacing.xs,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  swatch: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchText: {
    ...typography.labelMedium,
    color: lightPalette.onAccent,
  },
  cardTitleWrap: {
    flex: 1,
    gap: spacing.xs,
  },
  cardName: {
    ...typography.titleSmall,
  },
  cardId: {
    ...typography.bodySmall,
    fontFamily: monoFont,
  },
  cardTagline: {
    ...typography.bodyMedium,
    marginTop: spacing.xs,
  },
  command: {
    ...typography.bodySmall,
    fontFamily: monoFont,
    marginTop: spacing.xs,
  },
  footerCard: {
    width: '100%',
    maxWidth: 560,
  },
  footerBody: {
    gap: spacing.sm,
  },
  footerTitle: {
    ...typography.titleSmall,
  },
});
