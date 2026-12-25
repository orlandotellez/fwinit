// Floating snackbar provider with semantic icon tones and auto-dismiss.
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import Feather from '@expo/vector-icons/Feather';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  easeOut,
  hairline,
  motion,
  motionDuration,
  radius,
  spacing,
  typography,
  usePalette,
  useReducedMotion,
} from '@/src/shared/lib';

export type SnackBarTone = 'neutral' | 'success' | 'danger';

export interface SnackBarOptions {
  tone?: SnackBarTone;
}

export interface SnackBarApi {
  show: (message: string, options?: SnackBarOptions) => void;
}

interface SnackState {
  message: string;
  tone: SnackBarTone;
}

const SnackBarContext = createContext<SnackBarApi | undefined>(undefined);

const AUTO_DISMISS_MS = 3000;
const SNACK_PADDING_VERTICAL = 12;
const ICON_SIZE = 20;

const TONE_ICON = {
  neutral: 'info',
  success: 'check-circle',
  danger: 'alert-circle',
} as const;

export function SnackBarProvider({ children }: PropsWithChildren) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const [snack, setSnack] = useState<SnackState | null>(null);
  const [progress] = useState(() => new Animated.Value(0));
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const hide = useCallback(() => {
    clearTimer();
    Animated.timing(progress, {
      toValue: 0,
      duration: motionDuration(motion.durationFast, reducedMotion),
      easing: easeOut,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setSnack(null);
    });
  }, [clearTimer, progress, reducedMotion]);

  const show = useCallback(
    (message: string, options?: SnackBarOptions) => {
      clearTimer();
      setSnack({ message, tone: options?.tone ?? 'neutral' });
      progress.stopAnimation();
      progress.setValue(0);
      Animated.timing(progress, {
        toValue: 1,
        duration: motionDuration(motion.durationBase, reducedMotion),
        easing: easeOut,
        useNativeDriver: true,
      }).start();
      timerRef.current = setTimeout(hide, AUTO_DISMISS_MS);
    },
    [clearTimer, hide, progress, reducedMotion]
  );

  useEffect(
    () => () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    },
    []
  );

  const value = useMemo<SnackBarApi>(() => ({ show }), [show]);

  const tone = snack?.tone ?? 'neutral';
  const toneColor =
    tone === 'success'
      ? palette.success
      : tone === 'danger'
        ? palette.danger
        : palette.info;

  return (
    <SnackBarContext.Provider value={value}>
      <View style={styles.root}>
        {children}
        {snack !== null && (
          <View
            pointerEvents="box-none"
            style={[styles.host, { bottom: spacing.md + insets.bottom }]}
          >
            <Animated.View
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              style={[
                styles.bar,
                {
                  backgroundColor: palette.bgElevated,
                  borderColor: palette.border,
                  opacity: progress,
                  transform: [
                    {
                      translateY: progress.interpolate({
                        inputRange: [0, 1],
                        outputRange: [motion.revealOffset, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Feather name={TONE_ICON[tone]} size={ICON_SIZE} color={toneColor} />
              <Text style={[styles.text, { color: palette.textPrimary }]}>
                {snack.message}
              </Text>
            </Animated.View>
          </View>
        )}
      </View>
    </SnackBarContext.Provider>
  );
}

export function useSnackBar(): SnackBarApi {
  const context = useContext(SnackBarContext);
  if (context === undefined) {
    throw new Error('useSnackBar must be used inside SnackBarProvider');
  }
  return context;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  host: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: SNACK_PADDING_VERTICAL,
    paddingHorizontal: spacing.md,
    borderWidth: hairline,
    borderRadius: radius.md,
  },
  text: {
    ...typography.bodyMedium,
    flex: 1,
  },
});
