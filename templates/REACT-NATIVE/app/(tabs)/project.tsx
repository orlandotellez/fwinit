import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenWrapper } from '@/src/shared/components/layout/ScreenWrapper';
import { CodeBlock } from '@/src/shared/components/ui/CodeBlock';
import {
  projectStartSteps,
  reactNativeProjectTree,
} from '@/src/shared/data/project-tree';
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

export default function ProjectScreen() {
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
          <Text style={styles.eyebrow}>TEMPLATE REACT NATIVE</Text>
          <Text style={styles.title}>Tu proyecto, ya armado</Text>
          <Text style={styles.lede}>
            Este template viene con Expo SDK 58, Expo Router, TypeScript y una
            base compartida lista para escalar. Este es su árbol real:
          </Text>
        </View>

        <View style={styles.columns}>
          <View style={styles.treeColumn}>
            <CodeBlock label="mobile-app/" code={reactNativeProjectTree} compact />
          </View>

          <View style={styles.sideColumn}>
            <View style={styles.section}>
              <Text style={styles.eyebrow}>CÓMO ARRANCAR</Text>
              <Text style={styles.sectionTitle}>Tres pasos y corre</Text>
              <View style={styles.steps}>
                {projectStartSteps.map((step, index) => (
                  <View key={step.title} style={styles.step}>
                    <View style={styles.stepNumber}>
                      <Text style={styles.stepNumberText}>{index + 1}</Text>
                    </View>
                    <View style={styles.stepBody}>
                      <Text style={styles.stepTitle}>{step.title}</Text>
                      <CodeBlock code={step.command} compact />
                    </View>
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.note}>
              <Text style={styles.noteTitle}>¿Querés empezar de cero?</Text>
              <Text style={styles.noteText}>
                Corré `npm run reset-project` para mover o borrar `app/` y dejar una
                pantalla mínima con Stack. El resto de la estructura queda intacta.
              </Text>
            </View>
          </View>
        </View>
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
    header: {
      gap: spacing.sm,
      paddingTop: spacing.md,
      maxWidth: 820,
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
    section: {
      gap: spacing.sm,
    },
    sectionTitle: {
      color: colors.onSurface,
      fontSize: typography.fontSize.title,
      fontWeight: typography.fontWeight.bold,
    },
    steps: {
      gap: spacing.md,
    },
    step: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.sm,
    },
    stepNumber: {
      width: 26,
      height: 26,
      borderRadius: radius.full,
      backgroundColor: colors.primaryContainer,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 2,
    },
    stepNumberText: {
      color: colors.onPrimaryContainer,
      fontSize: typography.fontSize.caption2,
      fontWeight: typography.fontWeight.bold,
    },
    stepBody: {
      flex: 1,
      gap: spacing.xs,
    },
    stepTitle: {
      color: colors.onSurface,
      fontSize: typography.fontSize.body2,
      fontWeight: typography.fontWeight.semibold,
    },
    note: {
      backgroundColor: colors.surfaceContainerLow,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      padding: spacing.md,
      gap: spacing.xs,
    },
    noteTitle: {
      color: colors.onSurface,
      fontSize: typography.fontSize.body2,
      fontWeight: typography.fontWeight.semibold,
    },
    noteText: {
      color: colors.onSurfaceVariant,
      fontSize: typography.fontSize.body,
      lineHeight: 20,
    },
  });
}

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);
