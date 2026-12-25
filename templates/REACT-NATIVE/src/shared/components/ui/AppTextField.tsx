// Labeled text input with floating label, focus and error borders and a password toggle.
import React, { useState } from 'react';
import Feather from '@expo/vector-icons/Feather';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import {
  hairline,
  radius,
  spacing,
  typography,
  usePalette,
} from '@/src/shared/lib';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

const FIELD_MIN_HEIGHT = 56;
const ICON_SIZE = 20;
const TOUCH_TARGET = 44;
const FOCUS_WIDTH = 2;

interface AppTextFieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  error?: string;
  helper?: string;
  secure?: boolean;
  prefixIcon?: FeatherIconName;
  keyboardType?: TextInputProps['keyboardType'];
  returnKeyType?: TextInputProps['returnKeyType'];
  onSubmitEditing?: () => void;
  editable?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  textContentType?: TextInputProps['textContentType'];
  autoComplete?: TextInputProps['autoComplete'];
}

export function AppTextField({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  helper,
  secure = false,
  prefixIcon,
  keyboardType,
  returnKeyType,
  onSubmitEditing,
  editable = true,
  autoCapitalize,
  textContentType,
  autoComplete,
}: AppTextFieldProps) {
  const palette = usePalette();
  const [focused, setFocused] = useState(false);
  const [obscured, setObscured] = useState(secure);

  const hasError = Boolean(error);
  const labelColor = hasError ? palette.danger : palette.textFaint;
  const borderColor = hasError
    ? palette.danger
    : focused
      ? palette.accent
      : palette.border;
  const borderWidth = focused ? FOCUS_WIDTH : hairline;
  const textColor = editable ? palette.textPrimary : palette.textFaint;

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: labelColor }]}>{label.toUpperCase()}</Text>
      <View
        style={[
          styles.field,
          secure && styles.fieldWithToggle,
          {
            borderColor,
            borderWidth,
            backgroundColor: editable ? palette.bgInset : palette.bgMuted,
          },
        ]}
      >
        {prefixIcon !== undefined && (
          <Feather name={prefixIcon} size={ICON_SIZE} color={palette.textFaint} />
        )}
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={palette.textFaint}
          secureTextEntry={secure ? obscured : false}
          keyboardType={keyboardType}
          returnKeyType={returnKeyType}
          onSubmitEditing={() => onSubmitEditing?.()}
          editable={editable}
          autoCapitalize={autoCapitalize}
          textContentType={textContentType}
          autoComplete={autoComplete}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, { color: textColor }]}
        />
        {secure && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              obscured ? 'Mostrar contraseña' : 'Ocultar contraseña'
            }
            onPress={() => setObscured((current) => !current)}
            style={styles.toggle}
          >
            <Feather
              name={obscured ? 'eye-off' : 'eye'}
              size={ICON_SIZE}
              color={palette.textFaint}
            />
          </Pressable>
        )}
      </View>
      {hasError ? (
        <Text style={[styles.support, { color: palette.danger }]}>{error}</Text>
      ) : helper !== undefined ? (
        <Text style={[styles.support, { color: palette.textMuted }]}>{helper}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  label: {
    ...typography.sectionLabel,
  },
  field: {
    minHeight: FIELD_MIN_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  fieldWithToggle: {
    paddingRight: spacing.xs,
  },
  input: {
    ...typography.bodyLarge,
    flex: 1,
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  toggle: {
    width: TOUCH_TARGET,
    height: TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  support: {
    fontSize: typography.labelMedium.fontSize,
    lineHeight: typography.labelMedium.lineHeight,
  },
});
