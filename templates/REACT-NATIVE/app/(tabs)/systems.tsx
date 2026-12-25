import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenWrapper } from '@/src/shared/components/layout/ScreenWrapper';
import { designSystems } from '@/src/shared/data/design-systems';
import {
  CONTENT_MAX_WIDTH,
  darkColors,
  lightColors,
  monoFont,
  radius,
  spacing,
  typography,
  useIsDarkTheme,
  type ThemeColors,
} from '@/src/shared/lib';
import type { DesignSystemInfo } from '@/src/shared/types';

export default function SystemsScreen() {
  const styles = useIsDarkTheme() ? darkStyles : lightStyles;

  return (
    <ScreenWrapper style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { maxWidth: CONTENT_MAX_WIDTH, width: '100%', alignSelf: 'center' },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.eyebrow}>DISEÑO</Text>
          <Text style={styles.title}>{designSystems.length} sistemas de diseño</Text>
          <Text style={styles.lede}>
            Cada sistema llega con las 8 apps de gestión (barbería, inventario,
            POS, agenda, restaurante, finanzas, RRHH y CRM) y su template.json.
            `fwinit design` los copia completos en la raíz de tu proyecto.
          </Text>
        </View>

        <View style={styles.list}>
          {designSystems.map((system) => (
            <View key={system.id} style={styles.cardItem}>
              <SystemCard system={system} styles={styles} />
            </View>
          ))}
        </View>

        <View style={styles.footerCard}>
          <Text style={styles.footerTitle}>Sistema completo en una línea</Text>
          <Text style={styles.footerCode}>fwinit design md3 mi-proyecto</Text>
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}

function SystemCard({
  system,
  styles,
}: {
  system: DesignSystemInfo;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={[styles.swatch, { backgroundColor: system.accent }]}>
          <Text style={styles.swatchText}>{system.id.slice(0, 2).toUpperCase()}</Text>
        </View>
        <View style={styles.cardTitleWrap}>
          <Text style={styles.cardName}>{system.name}</Text>
          <Text style={styles.cardId}>/{system.id}</Text>
        </View>
      </View>
      <Text style={styles.cardTagline}>{system.tagline}</Text>
      <Text selectable style={styles.command}>
        {system.command}
      </Text>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    screen: {
      backgroundColor: colors.surface,
    },
    content: {
      gap: spacing.lg,
      paddingBottom: spacing.md,
    },
    header: {
      gap: spacing.sm,
      paddingTop: spacing.md,
      maxWidth: 820,
    },
    eyebrow: {
      color: colors.primary,
      fontSize: typography.fontSize.caption,
      fontWeight: typography.fontWeight.semibold,
      letterSpacing: 1,
    },
    title: {
      color: colors.onSurface,
      fontSize: typography.fontSize.title2,
      fontWeight: typography.fontWeight.bold,
    },
    lede: {
      color: colors.onSurfaceVariant,
      fontSize: typography.fontSize.body2,
      lineHeight: 22,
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
    card: {
      flex: 1,
      backgroundColor: colors.surfaceContainerLow,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      borderRadius: radius.lg,
      padding: spacing.md,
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
      borderRadius: radius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    swatchText: {
      color: '#FFFFFF',
      fontSize: typography.fontSize.caption2,
      fontWeight: typography.fontWeight.bold,
      letterSpacing: 0.5,
    },
    cardTitleWrap: {
      flex: 1,
      gap: 1,
    },
    cardName: {
      color: colors.onSurface,
      fontSize: typography.fontSize.body2,
      fontWeight: typography.fontWeight.semibold,
    },
    cardId: {
      color: colors.onSurfaceVariant,
      fontSize: typography.fontSize.caption,
      fontFamily: monoFont,
    },
    cardTagline: {
      color: colors.onSurfaceVariant,
      fontSize: typography.fontSize.body,
      lineHeight: 20,
      marginTop: spacing.xs,
    },
    command: {
      color: colors.primary,
      fontFamily: monoFont,
      fontSize: typography.fontSize.caption2,
      marginTop: spacing.xs,
    },
    footerCard: {
      backgroundColor: colors.primaryContainer,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: spacing.xs,
      width: '100%',
      maxWidth: 560,
    },
    footerTitle: {
      color: colors.onPrimaryContainer,
      fontSize: typography.fontSize.body,
      fontWeight: typography.fontWeight.semibold,
    },
    footerCode: {
      color: colors.onPrimaryContainer,
      fontFamily: monoFont,
      fontSize: typography.fontSize.caption2,
    },
  });
}

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);
