import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { openBrowserAsync } from 'expo-web-browser';
import { ScreenWrapper } from '@/src/shared/components/layout/ScreenWrapper';
import { CodeBlock } from '@/src/shared/components/ui/CodeBlock';
import { FwinitLogo } from '@/src/shared/components/ui/FwinitLogo';
import { fwinitInfo } from '@/src/shared/data/fwinit';
import {
  CONTENT_MAX_WIDTH,
  darkColors,
  lightColors,
  radius,
  spacing,
  typography,
  useIsDarkTheme,
  type ThemeColors,
} from '@/src/shared/lib';
import type { InstallCommand } from '@/src/shared/types';

type PackageManager = InstallCommand['pm'];

export default function HomeScreen() {
  const styles = useIsDarkTheme() ? darkStyles : lightStyles;
  const [selectedPm, setSelectedPm] = useState<PackageManager>('pnpm');

  const installCommand =
    fwinitInfo.installCommands.find((item) => item.pm === selectedPm) ??
    fwinitInfo.installCommands[0];

  return (
    <ScreenWrapper style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { maxWidth: CONTENT_MAX_WIDTH, width: '100%', alignSelf: 'center' },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <FwinitLogo fontSize={6.4} />
          <View style={styles.badges}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>CLI open source · MIT</Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Node.js 22+</Text>
            </View>
          </View>

          <Text style={styles.title}>
            <Text style={styles.accent}>Scaffolding full stack.</Text> Todo
            adentro.
          </Text>
          <Text style={styles.lede}>{fwinitInfo.description}</Text>
        </View>

        <View style={styles.factsGrid}>
          {fwinitInfo.facts.map((fact) => (
            <View key={fact.label} style={styles.factCard}>
              <Text style={styles.factValue}>{fact.value}</Text>
              <Text style={styles.factLabel}>{fact.label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.eyebrow}>INSTALAR</Text>
          <Text style={styles.sectionTitle}>Instalá fwinit</Text>
          <View style={styles.pmTabs}>
            {fwinitInfo.installCommands.map((item) => {
              const selected = item.pm === selectedPm;
              return (
                <Pressable
                  key={item.pm}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setSelectedPm(item.pm)}
                  style={[
                    styles.pmTab,
                    selected && styles.pmTabSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.pmTabText,
                      selected && styles.pmTabTextSelected,
                    ]}
                  >
                    {item.pm}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <CodeBlock
            label={`instalación global con ${selectedPm}`}
            code={installCommand.command}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.eyebrow}>QUÉ TRAE</Text>
          <Text style={styles.sectionTitle}>Un scaffold que ya piensa</Text>
          <View style={styles.highlights}>
            {fwinitInfo.highlights.map((highlight) => (
              <View key={highlight.title} style={styles.card}>
                <Text style={styles.cardTitle}>{highlight.title}</Text>
                <Text style={styles.cardText}>{highlight.text}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.eyebrow}>COMANDOS</Text>
          <Text style={styles.sectionTitle}>Los comandos que hacen el trabajo</Text>
          <View style={styles.commands}>
            {fwinitInfo.commands.map((item) => (
              <CodeBlock
                key={item.label}
                label={item.label}
                code={item.command}
                compact
                style={styles.commandItem}
              />
            ))}
          </View>
        </View>

        <View style={styles.links}>
          <Pressable
            accessibilityRole="link"
            style={styles.primaryButton}
            onPress={() => {
              void openBrowserAsync(fwinitInfo.repoUrl);
            }}
          >
            <Text style={styles.primaryButtonText}>Ver en GitHub</Text>
          </Pressable>
          <Pressable
            accessibilityRole="link"
            style={styles.secondaryButton}
            onPress={() => {
              void openBrowserAsync(fwinitInfo.npmUrl);
            }}
          >
            <Text style={styles.secondaryButtonText}>Paquete en npm</Text>
          </Pressable>
        </View>

        <Text style={styles.footer}>
          Hecho con fwinit · React Native + Expo 58
        </Text>
      </ScrollView>
    </ScreenWrapper>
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
    hero: {
      gap: spacing.sm,
      paddingTop: spacing.md,
      maxWidth: 820,
    },
    badges: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.xs,
    },
    badge: {
      backgroundColor: colors.primaryContainer,
      borderRadius: radius.full,
      paddingHorizontal: spacing.sm,
      paddingVertical: 3,
    },
    badgeText: {
      color: colors.onPrimaryContainer,
      fontSize: typography.fontSize.caption,
      fontWeight: typography.fontWeight.medium,
    },
    title: {
      color: colors.onSurface,
      fontSize: typography.fontSize.display,
      lineHeight: 38,
      fontWeight: typography.fontWeight.bold,
    },
    accent: {
      color: colors.primary,
    },
    lede: {
      color: colors.onSurfaceVariant,
      fontSize: typography.fontSize.body2,
      lineHeight: 22,
    },
    factsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    factCard: {
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 150,
      minWidth: 0,
      backgroundColor: colors.surfaceContainerLow,
      borderColor: colors.outlineVariant,
      borderWidth: 1,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: 2,
    },
    factValue: {
      color: colors.primary,
      fontSize: typography.fontSize.title2,
      fontWeight: typography.fontWeight.bold,
    },
    factLabel: {
      color: colors.onSurfaceVariant,
      fontSize: typography.fontSize.caption2,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    section: {
      gap: spacing.sm,
    },
    eyebrow: {
      color: colors.primary,
      fontSize: typography.fontSize.caption,
      fontWeight: typography.fontWeight.semibold,
      letterSpacing: 1,
    },
    sectionTitle: {
      color: colors.onSurface,
      fontSize: typography.fontSize.title,
      fontWeight: typography.fontWeight.bold,
      marginBottom: spacing.xs,
    },
    pmTabs: {
      flexDirection: 'row',
      gap: spacing.xs,
      marginBottom: spacing.xs,
    },
    pmTab: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs + 2,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
    },
    pmTabSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    pmTabText: {
      color: colors.onSurfaceVariant,
      fontSize: typography.fontSize.caption2,
      fontWeight: typography.fontWeight.medium,
    },
    pmTabTextSelected: {
      color: colors.onPrimary,
    },
    highlights: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    card: {
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 280,
      minWidth: 0,
      backgroundColor: colors.surfaceContainerLow,
      borderColor: colors.outlineVariant,
      borderWidth: 1,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: spacing.xs,
    },
    cardTitle: {
      color: colors.onSurface,
      fontSize: typography.fontSize.subtitle,
      fontWeight: typography.fontWeight.semibold,
    },
    cardText: {
      color: colors.onSurfaceVariant,
      fontSize: typography.fontSize.body,
      lineHeight: 20,
    },
    commands: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.xs,
    },
    commandItem: {
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 420,
      minWidth: 0,
    },
    links: {
      flexDirection: 'row',
      gap: spacing.sm,
      width: '100%',
      maxWidth: 560,
    },
    primaryButton: {
      flex: 1,
      alignItems: 'center',
      backgroundColor: colors.primary,
      borderRadius: radius.full,
      paddingVertical: spacing.sm + 2,
      paddingHorizontal: spacing.md,
    },
    primaryButtonText: {
      color: colors.onPrimary,
      fontSize: typography.fontSize.body,
      fontWeight: typography.fontWeight.semibold,
    },
    secondaryButton: {
      flex: 1,
      alignItems: 'center',
      borderColor: colors.outlineVariant,
      borderWidth: 1,
      borderRadius: radius.full,
      paddingVertical: spacing.sm + 2,
      paddingHorizontal: spacing.md,
    },
    secondaryButtonText: {
      color: colors.primary,
      fontSize: typography.fontSize.body,
      fontWeight: typography.fontWeight.semibold,
    },
    footer: {
      color: colors.onSurfaceVariant,
      fontSize: typography.fontSize.caption2,
      textAlign: 'center',
      marginTop: spacing.sm,
    },
  });
}

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);
