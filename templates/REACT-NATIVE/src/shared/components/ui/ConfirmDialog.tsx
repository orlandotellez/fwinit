// Confirmation modal with scrim, elevated panel and destructive confirm styling.
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  hairline,
  overlayShadow,
  radius,
  spacing,
  typography,
  useIsDarkTheme,
  usePalette,
  useReducedMotion,
} from '@/src/shared/lib';

const PANEL_MAX_WIDTH = 400;
const CANCEL_MIN_HEIGHT = 44;
const CONFIRM_MIN_HEIGHT = 48;
const FOCUS_RING = 2;

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const palette = usePalette();
  const isDark = useIsDarkTheme();
  const reducedMotion = useReducedMotion();
  const [focused, setFocused] = useState<'cancel' | 'confirm' | null>(null);
  const [cancelPressed, setCancelPressed] = useState(false);
  const [confirmPressed, setConfirmPressed] = useState(false);

  const onDanger = isDark ? palette.bgBase : palette.bgElevated;
  const confirmBackground = destructive ? palette.danger : palette.accent;
  const confirmForeground = destructive ? onDanger : palette.onAccent;

  return (
    <Modal
      transparent
      visible={visible}
      animationType={reducedMotion ? 'none' : 'fade'}
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <Pressable
          accessible={false}
          onPress={onCancel}
          style={[styles.scrim, { backgroundColor: palette.scrim }]}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.panel,
            {
              backgroundColor: palette.bgElevated,
              borderColor: palette.border,
            },
            overlayShadow(palette.overlayShadow),
          ]}
        >
          <Text
            accessibilityRole="header"
            style={[styles.title, { color: palette.textPrimary }]}
          >
            {title}
          </Text>
          <Text style={[styles.message, { color: palette.textMuted }]}>
            {message}
          </Text>
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={cancelLabel}
              onPress={onCancel}
              onPressIn={() => setCancelPressed(true)}
              onPressOut={() => setCancelPressed(false)}
              onFocus={() => setFocused('cancel')}
              onBlur={() =>
                setFocused((current) => (current === 'cancel' ? null : current))
              }
              style={[
                styles.action,
                styles.cancel,
                {
                  backgroundColor: cancelPressed
                    ? palette.accentSoft
                    : 'transparent',
                },
                focused === 'cancel' && {
                  outlineColor: palette.accent,
                  outlineStyle: 'solid',
                  outlineWidth: FOCUS_RING,
                },
              ]}
            >
              <Text style={[styles.label, { color: palette.accent }]}>
                {cancelLabel}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
              onPress={onConfirm}
              onPressIn={() => setConfirmPressed(true)}
              onPressOut={() => setConfirmPressed(false)}
              onFocus={() => setFocused('confirm')}
              onBlur={() =>
                setFocused((current) => (current === 'confirm' ? null : current))
              }
              style={[
                styles.action,
                styles.confirm,
                {
                  backgroundColor:
                    !destructive && confirmPressed
                      ? palette.accentStrong
                      : confirmBackground,
                  opacity: destructive && confirmPressed ? 0.85 : 1,
                },
                focused === 'confirm' && {
                  outlineColor: palette.accent,
                  outlineStyle: 'solid',
                  outlineWidth: FOCUS_RING,
                },
              ]}
            >
              <Text style={[styles.label, { color: confirmForeground }]}>
                {confirmLabel}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  panel: {
    width: '100%',
    maxWidth: PANEL_MAX_WIDTH,
    padding: spacing.lg,
    borderWidth: hairline,
    borderRadius: radius.lg,
  },
  title: {
    ...typography.headlineSmall,
  },
  message: {
    ...typography.bodyMedium,
    marginTop: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  action: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  cancel: {
    minHeight: CANCEL_MIN_HEIGHT,
    paddingHorizontal: spacing.md,
  },
  confirm: {
    minHeight: CONFIRM_MIN_HEIGHT,
    paddingHorizontal: spacing.lg,
  },
  label: {
    ...typography.labelLarge,
  },
});
