// Sign-in screen: in-memory demo login with validation, loading state and tagline.
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/src/features/auth/AuthContext';
import { ScreenWrapper } from '@/src/shared/components/layout/ScreenWrapper';
import { AppButton } from '@/src/shared/components/ui/AppButton';
import { AppTextField } from '@/src/shared/components/ui/AppTextField';
import { FwinitLogo } from '@/src/shared/components/ui/FwinitLogo';
import { Hairline } from '@/src/shared/components/ui/Hairline';
import { Reveal } from '@/src/shared/components/ui/Reveal';
import { spacing, typography, usePalette } from '@/src/shared/lib';

const PANEL_MAX_WIDTH = 420;
const LOGIN_DELAY_MS = 600;
const MIN_PASSWORD_LENGTH = 4;

function validateEmail(value: string): string | undefined {
  return value.length === 0 || !value.includes('@')
    ? 'Ingresa un correo válido.'
    : undefined;
}

function validatePassword(value: string): string | undefined {
  return value.length < MIN_PASSWORD_LENGTH
    ? 'La contraseña es demasiado corta.'
    : undefined;
}

export default function LoginScreen() {
  const { login } = useAuth();
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [email, setEmail] = useState('demo@example.com');
  const [password, setPassword] = useState('password');
  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [passwordError, setPasswordError] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    };
  }, []);

  const handleSubmit = () => {
    if (submitting) return;
    const nextEmailError = validateEmail(email);
    const nextPasswordError = validatePassword(password);
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    if (nextEmailError !== undefined || nextPasswordError !== undefined) return;
    setSubmitting(true);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      login();
    }, LOGIN_DELAY_MS);
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (emailError !== undefined) setEmailError(validateEmail(value));
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    if (passwordError !== undefined) setPasswordError(validatePassword(value));
  };

  return (
    <ScreenWrapper noPadding>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: insets.top + spacing.lg,
              paddingBottom: insets.bottom + spacing.lg,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.panel}>
            <Reveal>
              <View style={styles.stack}>
                <FwinitLogo fontSize={10} />
                <Text style={[styles.title, { color: palette.textPrimary }]}>
                  Bienvenido de nuevo
                </Text>
                <Text style={[styles.subtitle, { color: palette.textMuted }]}>
                  Todavía no hay backend. Inicia sesión para ver el flujo de navegación.
                </Text>
                <Hairline style={styles.rule} />
                <View style={styles.emailField}>
                  <AppTextField
                    label="Correo"
                    value={email}
                    onChangeText={handleEmailChange}
                    prefixIcon="mail"
                    keyboardType="email-address"
                    returnKeyType="next"
                    autoCapitalize="none"
                    autoComplete="email"
                    textContentType="emailAddress"
                    error={emailError}
                  />
                </View>
                <View style={styles.passwordField}>
                  <AppTextField
                    label="Contraseña"
                    value={password}
                    onChangeText={handlePasswordChange}
                    prefixIcon="lock"
                    secure
                    returnKeyType="done"
                    onSubmitEditing={handleSubmit}
                    autoCapitalize="none"
                    textContentType="password"
                    error={passwordError}
                  />
                </View>
                <AppButton
                  label="Iniciar sesión"
                  onPress={handleSubmit}
                  isLoading={submitting}
                  expanded
                  style={styles.submit}
                />
                <Text style={[styles.tagline, { color: palette.textFaint }]}>
                  Clean Architecture, React Native y un sistema de diseño para claro y oscuro.
                </Text>
              </View>
            </Reveal>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  panel: {
    width: '100%',
    maxWidth: PANEL_MAX_WIDTH,
    alignSelf: 'center',
  },
  stack: {
    alignItems: 'stretch',
  },
  title: {
    ...typography.displaySmall,
    marginTop: spacing.xl,
  },
  subtitle: {
    ...typography.bodyLarge,
    marginTop: spacing.sm,
  },
  rule: {
    marginTop: spacing.xl,
  },
  emailField: {
    marginTop: spacing.xl,
  },
  passwordField: {
    marginTop: spacing.md,
  },
  submit: {
    marginTop: spacing.xl,
  },
  tagline: {
    ...typography.bodySmall,
    textAlign: 'center',
    marginTop: spacing.md,
  },
});
