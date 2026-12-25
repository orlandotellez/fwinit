// Counter screen: local count state in display type with decrement, reset and increment controls.
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenWrapper } from '@/src/shared/components/layout/ScreenWrapper';
import { AppBar } from '@/src/shared/components/ui/AppBar';
import { AppIconButton } from '@/src/shared/components/ui/AppIconButton';
import { spacing, typography, usePalette } from '@/src/shared/lib';

function counterLabel(count: number): string {
  if (count === 0) return 'Has presionado el botón ninguna vez';
  if (count === 1) return 'Has presionado el botón una vez';
  return `Has presionado el botón ${count} veces`;
}

export default function CounterScreen() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const [count, setCount] = useState(0);

  return (
    <ScreenWrapper noPadding>
      <AppBar title="Contador" showBack />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.lg },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.group}>
          <Text style={[styles.count, { color: palette.accent }]}>{count}</Text>
          <Text style={[styles.caption, { color: palette.textMuted }]}>
            {counterLabel(count)}
          </Text>
        </View>
        <View style={styles.controls}>
          <AppIconButton
            icon="minus"
            variant="outlined"
            accessibilityLabel="Decrementar"
            onPress={() => setCount((value) => Math.max(0, value - 1))}
          />
          <AppIconButton
            icon="refresh-cw"
            variant="outlined"
            accessibilityLabel="Reiniciar"
            onPress={() => setCount(0)}
          />
          <AppIconButton
            icon="plus"
            variant="filled"
            accessibilityLabel="Incrementar"
            onPress={() => setCount((value) => value + 1)}
          />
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
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    gap: spacing.xl,
  },
  group: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  count: {
    ...typography.displayLarge,
  },
  caption: {
    ...typography.bodyLarge,
    textAlign: 'center',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
  },
});
