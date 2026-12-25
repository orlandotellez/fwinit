// Components gallery: living catalog of design tokens and shared widget states.
import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  type TextStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenWrapper } from '@/src/shared/components/layout/ScreenWrapper';
import { AppAvatar } from '@/src/shared/components/ui/AppAvatar';
import { AppBar } from '@/src/shared/components/ui/AppBar';
import { AppButton } from '@/src/shared/components/ui/AppButton';
import { AppCard } from '@/src/shared/components/ui/AppCard';
import { AppTextField } from '@/src/shared/components/ui/AppTextField';
import { ConfirmDialog } from '@/src/shared/components/ui/ConfirmDialog';
import { EmptyView } from '@/src/shared/components/ui/EmptyView';
import { ErrorView } from '@/src/shared/components/ui/ErrorView';
import { FwinitLogo } from '@/src/shared/components/ui/FwinitLogo';
import { Hairline } from '@/src/shared/components/ui/Hairline';
import { LoadingOverlay } from '@/src/shared/components/ui/LoadingOverlay';
import { NavRow } from '@/src/shared/components/ui/NavRow';
import { Reveal } from '@/src/shared/components/ui/Reveal';
import { SectionHeader } from '@/src/shared/components/ui/SectionHeader';
import { Spinner } from '@/src/shared/components/ui/Spinner';
import { useSnackBar } from '@/src/shared/components/ui/SnackBar';
import {
  hairline,
  radius,
  spacing,
  typography,
  usePalette,
  useReducedMotion,
} from '@/src/shared/lib';

const noop = () => undefined;

const SWATCH_WIDTH = 96;
const SWATCH_HEIGHT = 44;
const RADIUS_BOX_WIDTH = 72;
const RADIUS_BOX_HEIGHT = 48;
const SPACE_LABEL_WIDTH = 64;
const SPACE_BAR_HEIGHT = 8;
const SPACE_BAR_MULTIPLIER = 3;
const TYPE_LABEL_WIDTH = 72;
const LOADING_STATE_HEIGHT = 96;
const EMPTY_STATE_HEIGHT = 260;
const ERROR_STATE_HEIGHT = 300;
const SPINNER_STATE_HEIGHT = 72;
const CHEVRON_SIZE = 20;

const SPACE_TOKENS = [
  ['xs 4', spacing.xs],
  ['sm 8', spacing.sm],
  ['md 16', spacing.md],
  ['lg 24', spacing.lg],
  ['xl 32', spacing.xl],
  ['xxl 48', spacing.xxl],
] as const;

function Swatch({ label, color }: { label: string; color: string }) {
  const palette = usePalette();

  return (
    <View style={styles.swatch}>
      <View
        style={[
          styles.swatchColor,
          { backgroundColor: color, borderColor: palette.border },
        ]}
      />
      <Text
        numberOfLines={1}
        style={[styles.swatchLabel, { color: palette.textMuted }]}
      >
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

function RadiusBox({ label, value }: { label: string; value: number }) {
  const palette = usePalette();

  return (
    <View style={styles.radiusItem}>
      <View
        style={[
          styles.radiusBox,
          {
            backgroundColor: palette.bgMuted,
            borderColor: palette.borderStrong,
            borderRadius: value,
          },
        ]}
      />
      <Text style={[styles.radiusLabel, { color: palette.textMuted }]}>
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

function SpaceScale() {
  const palette = usePalette();

  return (
    <View style={styles.spaceScale}>
      {SPACE_TOKENS.map(([label, value]) => (
        <View key={label} style={styles.spaceRow}>
          <Text style={[styles.spaceLabel, { color: palette.textMuted }]}>
            {label.toUpperCase()}
          </Text>
          <View style={styles.spaceTrack}>
            <View
              style={[
                styles.spaceBar,
                {
                  width: value * SPACE_BAR_MULTIPLIER,
                  backgroundColor: palette.accent,
                },
              ]}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

function TypeSample({ style, name }: { style: TextStyle; name: string }) {
  const palette = usePalette();

  return (
    <View style={styles.typeRow}>
      <Text style={[styles.typeName, { color: palette.textMuted }]}>
        {name.toUpperCase()}
      </Text>
      <Text
        numberOfLines={1}
        style={[style, styles.typeValue, { color: palette.textPrimary }]}
      >
        Design systems
      </Text>
    </View>
  );
}

export default function ComponentsScreen() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const snack = useSnackBar();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [revealTick, setRevealTick] = useState(0);
  const [confirmVisible, setConfirmVisible] = useState(false);

  const handleConfirm = () => {
    setConfirmVisible(false);
    snack.show('Confirmed');
  };

  const handleCancel = () => {
    setConfirmVisible(false);
    snack.show('Cancelled');
  };

  return (
    <ScreenWrapper noPadding>
      <AppBar title="Componentes" showBack />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.intro, { color: palette.textMuted }]}>
          Tokens, color, tipografía, espaciado y movimiento.
        </Text>

        <View style={styles.block}>
          <SectionHeader title="Marca" />
          <FwinitLogo fontSize={10} />
        </View>

        <View style={styles.block}>
          <SectionHeader title="Fundamentos" />
          <View style={styles.swatchWrap}>
            <Swatch label="base" color={palette.bgBase} />
            <Swatch label="elevated" color={palette.bgElevated} />
            <Swatch label="inset" color={palette.bgInset} />
            <Swatch label="muted" color={palette.bgMuted} />
            <Swatch label="border" color={palette.border} />
            <Swatch label="border+" color={palette.borderStrong} />
          </View>
          <View style={[styles.radiusWrap, styles.gapSmTop]}>
            <RadiusBox label="sm 8" value={radius.sm} />
            <RadiusBox label="md 12" value={radius.md} />
            <RadiusBox label="lg 16" value={radius.lg} />
          </View>
        </View>

        <View style={styles.block}>
          <SectionHeader title="Color" />
          <View style={styles.swatchWrap}>
            <Swatch label="accent" color={palette.accent} />
            <Swatch label="accent+" color={palette.accentStrong} />
            <Swatch label="text" color={palette.textPrimary} />
            <Swatch label="muted" color={palette.textMuted} />
            <Swatch label="faint" color={palette.textFaint} />
            <Swatch label="success" color={palette.success} />
            <Swatch label="danger" color={palette.danger} />
            <Swatch label="warning" color={palette.warning} />
            <Swatch label="info" color={palette.info} />
          </View>
        </View>

        <View style={styles.block}>
          <SectionHeader title="Tipografía" />
          <View>
            <TypeSample style={typography.displaySmall} name="display" />
            <TypeSample style={typography.headlineSmall} name="headline" />
            <TypeSample style={typography.titleLarge} name="title" />
            <TypeSample style={typography.bodyLarge} name="body" />
            <TypeSample style={typography.bodySmall} name="body.small" />
          </View>
          <Text style={[styles.sectionLabel, { color: palette.textFaint }]}>
            SECTION LABEL
          </Text>
        </View>

        <View style={styles.block}>
          <SectionHeader title="Espaciado y radios" />
          <SpaceScale />
          <View style={[styles.radiusWrap, styles.gapMdTop]}>
            <RadiusBox label="sm 8" value={radius.sm} />
            <RadiusBox label="md 12" value={radius.md} />
            <RadiusBox label="lg 16" value={radius.lg} />
          </View>
        </View>

        <View style={styles.block}>
          <SectionHeader title="Movimiento" />
          <View>
            <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>
              {reducedMotion
                ? 'fast 150 · base 220 · enter 550 · REDUCED MOTION ON'
                : 'fast 150 · base 220 · enter 550 · cubic(0.16, 1, 0.3, 1)'}
            </Text>
            <Reveal key={revealTick} style={styles.revealWrap}>
              <AppCard>
                <Text style={[styles.cardText, { color: palette.textPrimary }]}>
                  12px travel, 550ms, ease-out-expo.
                </Text>
              </AppCard>
            </Reveal>
            <AppButton
              label="Replay"
              variant="text"
              icon="rotate-ccw"
              onPress={() => setRevealTick((tick) => tick + 1)}
              style={styles.replayButton}
            />
          </View>
        </View>

        <View style={styles.block}>
          <SectionHeader title="Estados" />
          <View style={styles.statesList}>
            <View style={styles.loadingBox}>
              <LoadingOverlay loading>
                <AppCard>
                  <Text style={[styles.cardText, { color: palette.textPrimary }]}>
                    Las tarjetas agrupan contenido relacionado.
                  </Text>
                </AppCard>
              </LoadingOverlay>
            </View>
            <View style={styles.emptyBox}>
              <EmptyView
                message="Aún no hay publicaciones para mostrar."
                icon="file-text"
                action={{ label: 'Reintentar', onPress: noop }}
              />
            </View>
            <View style={styles.errorBox}>
              <ErrorView
                message="Sin conexión a internet. Inténtalo de nuevo."
                onRetry={noop}
              />
            </View>
            <View style={styles.spinnerBox}>
              <Spinner />
            </View>
          </View>
        </View>

        <View style={styles.block}>
          <SectionHeader title="Botones" />
          <View style={styles.buttonsWrap}>
            <AppButton label="Primary" onPress={noop} />
            <AppButton label="Secondary" variant="secondary" onPress={noop} />
            <AppButton label="Outline" variant="outline" onPress={noop} />
            <AppButton label="Text" variant="text" onPress={noop} />
            <AppButton label="Loading" onPress={noop} isLoading />
            <AppButton label="With icon" icon="star" onPress={noop} />
            <AppButton label="Disabled" onPress={noop} disabled />
          </View>
        </View>

        <View style={styles.block}>
          <SectionHeader title="Entradas" />
          <View style={styles.inputs}>
            <AppTextField
              label="Email"
              placeholder="you@example.com"
              prefixIcon="mail"
              value={email}
              onChangeText={setEmail}
            />
            <AppTextField
              label="Password"
              prefixIcon="lock"
              secure
              value={password}
              onChangeText={setPassword}
            />
          </View>
        </View>

        <View style={styles.block}>
          <SectionHeader title="Retroalimentación" />
          <View style={styles.buttonsWrap}>
            <AppButton
              label="Info"
              variant="secondary"
              onPress={() => snack.show('Heads up', { tone: 'neutral' })}
            />
            <AppButton
              label="Success"
              variant="secondary"
              onPress={() => snack.show('Saved', { tone: 'success' })}
            />
            <AppButton
              label="Error"
              variant="secondary"
              onPress={() => snack.show('Failed', { tone: 'danger' })}
            />
            <AppButton
              label="Confirm dialog"
              variant="secondary"
              onPress={() => setConfirmVisible(true)}
            />
          </View>
        </View>

        <View style={styles.block}>
          <SectionHeader title="Visualización de datos" />
          <AppCard onPress={noop}>
            <View style={styles.dataRow}>
              <AppAvatar name="Ada Lovelace" />
              <Text style={[styles.dataText, { color: palette.textPrimary }]}>
                Las tarjetas agrupan contenido relacionado.
              </Text>
              <Feather
                name="chevron-right"
                size={CHEVRON_SIZE}
                color={palette.textMuted}
              />
            </View>
          </AppCard>
          <AppCard padding={0} style={styles.dataListCard}>
            <NavRow
              icon="info"
              title="Rows"
              subtitle="Separated by hairlines."
              onPress={noop}
            />
            <Hairline indent={spacing.md} endIndent={spacing.md} />
            <NavRow
              icon="layers"
              title="Icon box"
              subtitle="24px glyph, 40x40 muted square."
              onPress={noop}
            />
          </AppCard>
          <View style={styles.spinnerWrap}>
            <Spinner />
          </View>
        </View>
      </ScrollView>
      <ConfirmDialog
        visible={confirmVisible}
        title="Delete item?"
        message="This action cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancelar"
        destructive
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  intro: {
    ...typography.bodyMedium,
  },
  block: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  swatchWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  swatch: {
    width: SWATCH_WIDTH,
    gap: spacing.xs,
  },
  swatchColor: {
    height: SWATCH_HEIGHT,
    borderRadius: radius.sm,
    borderWidth: hairline,
  },
  swatchLabel: {
    ...typography.sectionLabel,
  },
  radiusWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  gapSmTop: {
    marginTop: spacing.sm,
  },
  gapMdTop: {
    marginTop: spacing.md,
  },
  radiusItem: {
    gap: spacing.xs,
  },
  radiusBox: {
    width: RADIUS_BOX_WIDTH,
    height: RADIUS_BOX_HEIGHT,
    borderWidth: hairline,
  },
  radiusLabel: {
    ...typography.sectionLabel,
  },
  sectionLabel: {
    ...typography.sectionLabel,
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  typeName: {
    ...typography.sectionLabel,
    width: TYPE_LABEL_WIDTH,
  },
  typeValue: {
    flex: 1,
  },
  spaceScale: {
    gap: spacing.sm,
  },
  spaceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  spaceLabel: {
    ...typography.sectionLabel,
    width: SPACE_LABEL_WIDTH,
  },
  spaceTrack: {
    flex: 1,
    alignItems: 'flex-start',
  },
  spaceBar: {
    height: SPACE_BAR_HEIGHT,
    borderRadius: radius.sm,
  },
  revealWrap: {
    marginTop: spacing.md,
  },
  replayButton: {
    marginTop: spacing.sm,
    alignSelf: 'flex-start',
  },
  cardText: {
    ...typography.bodyMedium,
  },
  statesList: {
    gap: spacing.md,
  },
  loadingBox: {
    height: LOADING_STATE_HEIGHT,
  },
  emptyBox: {
    height: EMPTY_STATE_HEIGHT,
    justifyContent: 'center',
  },
  errorBox: {
    height: ERROR_STATE_HEIGHT,
    justifyContent: 'center',
  },
  spinnerBox: {
    height: SPINNER_STATE_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  inputs: {
    gap: spacing.md,
  },
  dataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  dataText: {
    ...typography.bodyMedium,
    flex: 1,
  },
  dataListCard: {
    marginTop: spacing.sm,
  },
  spinnerWrap: {
    alignItems: 'center',
    marginTop: spacing.md,
  },
});
