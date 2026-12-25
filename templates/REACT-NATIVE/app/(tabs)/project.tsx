// Project tab: project tree and getting-started steps in the fwinit design language.
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenWrapper } from '@/src/shared/components/layout/ScreenWrapper';
import { AppCard } from '@/src/shared/components/ui/AppCard';
import { CodeBlock } from '@/src/shared/components/ui/CodeBlock';
import { Hairline } from '@/src/shared/components/ui/Hairline';
import { SectionHeader } from '@/src/shared/components/ui/SectionHeader';
import {
  projectStartSteps,
  reactNativeProjectTree,
} from '@/src/shared/data/project-tree';
import { radius, spacing, typography, usePalette } from '@/src/shared/lib';

export default function ProjectScreen() {
  const palette = usePalette();

  return (
    <ScreenWrapper>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <SectionHeader title="Template React Native" />
          <Text style={[styles.title, { color: palette.textPrimary }]}>
            Tu proyecto, ya armado
          </Text>
          <Text style={[styles.lede, { color: palette.textMuted }]}>
            Este template viene con Expo SDK 58, Expo Router, TypeScript y una
            base compartida lista para escalar. Este es su árbol real:
          </Text>
        </View>

        <View style={styles.columns}>
          <View style={styles.treeColumn}>
            <CodeBlock
              label="mobile-app/"
              code={reactNativeProjectTree}
              compact
            />
          </View>

          <View style={styles.sideColumn}>
            <View style={styles.section}>
              <SectionHeader title="Cómo arrancar" />
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                Tres pasos y corre
              </Text>
              <View style={styles.steps}>
                {projectStartSteps.map((step, index) => (
                  <View key={step.title} style={styles.stepItem}>
                    {index > 0 && <Hairline />}
                    <View style={styles.step}>
                      <View
                        style={[
                          styles.stepNumber,
                          { backgroundColor: palette.accentSoft },
                        ]}
                      >
                        <Text
                          style={[
                            styles.stepNumberText,
                            { color: palette.accent },
                          ]}
                        >
                          {index + 1}
                        </Text>
                      </View>
                      <View style={styles.stepBody}>
                        <Text
                          style={[
                            styles.stepTitle,
                            { color: palette.textPrimary },
                          ]}
                        >
                          {step.title}
                        </Text>
                        <CodeBlock code={step.command} compact />
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            </View>

            <AppCard>
              <View style={styles.noteBody}>
                <Text style={[styles.noteTitle, { color: palette.textPrimary }]}>
                  ¿Querés empezar de cero?
                </Text>
                <Text style={[styles.noteText, { color: palette.textMuted }]}>
                  Corré `npm run reset-project` para mover o borrar `app/` y
                  dejar una pantalla mínima con Stack. El resto de la estructura
                  queda intacta.
                </Text>
              </View>
            </AppCard>
          </View>
        </View>
      </ScrollView>
    </ScreenWrapper>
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
  columns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: spacing.lg,
  },
  treeColumn: {
    flexGrow: 1.3,
    flexShrink: 1,
    flexBasis: 520,
    minWidth: 0,
  },
  sideColumn: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 340,
    minWidth: 0,
    gap: spacing.lg,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.headlineSmall,
  },
  steps: {
    gap: spacing.md,
  },
  stepItem: {
    gap: spacing.md,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    ...typography.labelMedium,
  },
  stepBody: {
    flex: 1,
    gap: spacing.xs,
  },
  stepTitle: {
    ...typography.titleSmall,
  },
  noteBody: {
    gap: spacing.xs,
  },
  noteTitle: {
    ...typography.titleSmall,
  },
  noteText: {
    ...typography.bodyMedium,
  },
});
