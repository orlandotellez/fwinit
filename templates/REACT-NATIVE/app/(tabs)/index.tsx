// Home tab: brand hero, install command selector and fwinit feature/command overview.
import { useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { openBrowserAsync } from 'expo-web-browser';
import { ScreenWrapper } from '@/src/shared/components/layout/ScreenWrapper';
import { AppCard } from '@/src/shared/components/ui/AppCard';
import { CodeBlock } from '@/src/shared/components/ui/CodeBlock';
import { FwinitLogo } from '@/src/shared/components/ui/FwinitLogo';
import { Hairline } from '@/src/shared/components/ui/Hairline';
import { SectionHeader } from '@/src/shared/components/ui/SectionHeader';
import {
  SegmentedControl,
  type SegmentedControlOption,
} from '@/src/shared/components/ui/SegmentedControl';
import { fwinitInfo } from '@/src/shared/data/fwinit';
import {
  hairline,
  radius,
  spacing,
  typography,
  usePalette,
} from '@/src/shared/lib';
import type { InstallCommand } from '@/src/shared/types';

type PackageManager = InstallCommand['pm'];

const HERO_WIDE_BREAKPOINT = 600;
const FOCUS_RING = 2;

const PM_OPTIONS: readonly SegmentedControlOption<PackageManager>[] =
  fwinitInfo.installCommands.map((item) => ({
    value: item.pm,
    label: item.pm,
  }));

export default function HomeScreen() {
  const palette = usePalette();
  const { width } = useWindowDimensions();
  const [selectedPm, setSelectedPm] = useState<PackageManager>('pnpm');

  const installCommand =
    fwinitInfo.installCommands.find((item) => item.pm === selectedPm) ??
    fwinitInfo.installCommands[0];
  const heroTitle =
    width >= HERO_WIDE_BREAKPOINT
      ? typography.displayLarge
      : typography.displayMedium;

  return (
    <ScreenWrapper>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <FwinitLogo fontSize={6.4} />
          <View style={styles.badges}>
            <View
              style={[
                styles.badge,
                { backgroundColor: palette.bgMuted, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.badgeText, { color: palette.textPrimary }]}>
                CLI open source · MIT
              </Text>
            </View>
            <View
              style={[
                styles.badge,
                { backgroundColor: palette.bgMuted, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.badgeText, { color: palette.textPrimary }]}>
                Node.js 22+
              </Text>
            </View>
          </View>

          <Text style={[heroTitle, { color: palette.textPrimary }]}>
            <Text style={{ color: palette.accent }}>Scaffolding full stack.</Text>{' '}
            Todo adentro.
          </Text>
          <Text style={[styles.lede, { color: palette.textMuted }]}>
            {fwinitInfo.description}
          </Text>
          <Hairline style={styles.heroRule} />
        </View>

        <View style={styles.factsGrid}>
          {fwinitInfo.facts.map((fact) => (
            <AppCard key={fact.label} style={styles.factCard}>
              <View style={styles.factBody}>
                <Text style={[styles.factValue, { color: palette.accent }]}>
                  {fact.value}
                </Text>
                <Text style={[styles.factLabel, { color: palette.textMuted }]}>
                  {fact.label}
                </Text>
              </View>
            </AppCard>
          ))}
        </View>

        <View style={styles.section}>
          <SectionHeader title="Instalar" />
          <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
            Instalá fwinit
          </Text>
          <SegmentedControl
            options={PM_OPTIONS}
            value={selectedPm}
            onChange={setSelectedPm}
            style={styles.segmented}
          />
          <CodeBlock
            label={`instalación global con ${selectedPm}`}
            code={installCommand.command}
          />
        </View>

        <View style={styles.section}>
          <SectionHeader title="Qué trae" />
          <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
            Un scaffold que ya piensa
          </Text>
          <View style={styles.highlights}>
            {fwinitInfo.highlights.map((highlight) => (
              <AppCard key={highlight.title} style={styles.highlightCard}>
                <View style={styles.highlightBody}>
                  <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
                    {highlight.title}
                  </Text>
                  <Text style={[styles.cardText, { color: palette.textMuted }]}>
                    {highlight.text}
                  </Text>
                </View>
              </AppCard>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader title="Comandos" />
          <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
            Los comandos que hacen el trabajo
          </Text>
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
          <LinkButton
            label="Ver en GitHub"
            variant="primary"
            style={styles.linkButton}
            onPress={() => {
              void openBrowserAsync(fwinitInfo.repoUrl);
            }}
          />
          <LinkButton
            label="Paquete en npm"
            variant="secondary"
            style={styles.linkButton}
            onPress={() => {
              void openBrowserAsync(fwinitInfo.npmUrl);
            }}
          />
        </View>

        <Text style={[styles.footer, { color: palette.textFaint }]}>
          Hecho con fwinit · React Native + Expo 58
        </Text>
      </ScrollView>
    </ScreenWrapper>
  );
}

type LinkButtonVariant = 'primary' | 'secondary';

interface LinkButtonProps {
  label: string;
  onPress: () => void;
  variant: LinkButtonVariant;
  style?: StyleProp<ViewStyle>;
}

function LinkButton({ label, onPress, variant, style }: LinkButtonProps) {
  const palette = usePalette();
  const [focused, setFocused] = useState(false);
  const primary = variant === 'primary';

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.linkButtonBase,
        primary
          ? {
              backgroundColor: pressed ? palette.accentStrong : palette.accent,
            }
          : {
              backgroundColor: pressed ? palette.accentSoft : 'transparent',
              borderColor: palette.borderStrong,
              borderWidth: hairline,
            },
        focused &&
          Platform.OS === 'web' && {
            outlineColor: palette.accent,
            outlineStyle: 'solid',
            outlineWidth: FOCUS_RING,
          },
        style,
      ]}
    >
      <Text
        style={[
          styles.linkButtonLabel,
          { color: primary ? palette.onAccent : palette.textPrimary },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.md,
    width: '100%',
  },
  hero: {
    gap: spacing.sm,
    paddingTop: spacing.md,
    maxWidth: 820,
  },
  heroRule: {
    marginTop: spacing.sm,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  badge: {
    borderRadius: radius.sm,
    borderWidth: hairline,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  badgeText: {
    ...typography.labelMedium,
  },
  lede: {
    ...typography.bodyLarge,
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
  },
  factBody: {
    gap: spacing.xs,
  },
  factValue: {
    ...typography.headlineMedium,
  },
  factLabel: {
    ...typography.labelSmall,
    textTransform: 'uppercase',
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.headlineSmall,
  },
  segmented: {
    marginBottom: spacing.xs,
  },
  highlights: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  highlightCard: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 280,
    minWidth: 0,
  },
  highlightBody: {
    gap: spacing.xs,
  },
  cardTitle: {
    ...typography.titleMedium,
  },
  cardText: {
    ...typography.bodyMedium,
  },
  commands: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  commandItem: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 420,
    minWidth: 0,
  },
  links: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    width: '100%',
    maxWidth: 560,
  },
  linkButton: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 150,
    minWidth: 0,
  },
  linkButtonBase: {
    minHeight: 48,
    minWidth: 64,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
  },
  linkButtonLabel: {
    ...typography.labelLarge,
    textAlign: 'center',
  },
  footer: {
    ...typography.labelSmall,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
});
