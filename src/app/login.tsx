import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StateBanner } from '@/components/ui/StateBanner';
import { useAppStore } from '@/stores/useAppStore';
import { RideTheme } from '@/theme/tokens';

const HERO_HEIGHT = Math.round(Dimensions.get('window').height * 0.37);

export default function LoginScreen() {
  const signIn = useAppStore((s) => s.signIn);

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setErrorMessage(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (password.length < 4) {
      setErrorMessage('Please enter a password (at least 4 characters).');
      return;
    }
    if (mode === 'signup' && displayName.trim().length < 2) {
      setErrorMessage('Please enter your rider display name.');
      return;
    }

    setSubmitting(true);
    try {
      await signIn({
        email: trimmedEmail,
        displayName: mode === 'signup' ? displayName.trim() : undefined,
      });
      router.replace('/(tabs)/index');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = () => {
    setErrorMessage(null);
    setInfoMessage(
      'Password reset links are not enabled in local dev mode. Sign in with any email and password to continue.',
    );
  };

  const toggleMode = () => {
    setErrorMessage(null);
    setInfoMessage(null);
    setMode((prev) => (prev === 'signin' ? 'signup' : 'signin'));
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        bounces={false}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroWrapper}>
          <Image
            source={require('@/assets/images/login-hero.jpg')}
            style={styles.heroImage}
            contentFit="cover"
          />
        </View>

        <SafeAreaView edges={['bottom']} style={styles.sheet}>
          <View style={styles.sheetInner}>
            {/* Brand Logo */}
            <View style={styles.brandRow}>
              <View style={styles.logoBadge}>
                <View style={styles.logoCurveLeft} />
                <View style={styles.logoCurveRight} />
              </View>
              <Text style={styles.brandText}>RideLink</Text>
            </View>

            {/* Heading */}
            <View style={styles.headingBlock}>
              <Text style={styles.title}>
                {mode === 'signin' ? 'Welcome back' : 'Create your account'}
              </Text>
              <Text style={styles.subtitle}>Your next ride starts here.</Text>
            </View>

            {/* Form */}
            <View style={styles.form}>
              {mode === 'signup' ? (
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Rider name</Text>
                  <TextInput
                    value={displayName}
                    onChangeText={setDisplayName}
                    placeholder="e.g. Aarav"
                    placeholderTextColor={RideTheme.colors.textMuted}
                    autoCapitalize="words"
                    style={styles.input}
                  />
                </View>
              ) : null}

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Email address</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="rider@ridelink.in"
                  placeholderTextColor={RideTheme.colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Password</Text>
                <View style={styles.passwordWrap}>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Enter your password"
                    placeholderTextColor={RideTheme.colors.textMuted}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    style={styles.passwordInput}
                  />
                  <Pressable
                    onPress={() => setShowPassword((prev) => !prev)}
                    accessibilityRole="button"
                    accessibilityLabel={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                    hitSlop={10}
                    style={styles.eyeButton}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                      size={22}
                      color={RideTheme.colors.textSecondary}
                    />
                  </Pressable>
                </View>
              </View>

              {mode === 'signin' ? (
                <Pressable
                  onPress={handleForgotPassword}
                  accessibilityRole="button"
                  style={styles.forgotLinkWrap}
                >
                  <Text style={styles.forgotLink}>Forgot password?</Text>
                </Pressable>
              ) : null}

              {errorMessage ? (
                <StateBanner tone="danger" title="Sign in error" message={errorMessage} />
              ) : null}

              {infoMessage ? (
                <StateBanner tone="info" title="Info" message={infoMessage} />
              ) : null}

              <Pressable
                onPress={() => void handleSubmit()}
                disabled={submitting}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.signInButton,
                  pressed && styles.signInButtonPressed,
                  submitting && styles.signInButtonDisabled,
                ]}
              >
                <Text style={styles.signInButtonText}>
                  {submitting
                    ? 'Signing in...'
                    : mode === 'signin'
                      ? 'Sign in'
                      : 'Create account'}
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              {mode === 'signin'
                ? 'New to RideLink? '
                : 'Already have an account? '}
            </Text>
            <Pressable onPress={toggleMode} accessibilityRole="button">
              <Text style={styles.footerLink}>
                {mode === 'signin' ? 'Create account' : 'Sign in'}
              </Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: RideTheme.colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: RideTheme.colors.background,
  },
  heroWrapper: {
    height: HERO_HEIGHT,
    width: '100%',
    backgroundColor: '#0E291D',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  sheet: {
    flex: 1,
    backgroundColor: RideTheme.colors.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -28,
    paddingHorizontal: RideTheme.spacing.xl,
    paddingTop: RideTheme.spacing.xl,
    paddingBottom: RideTheme.spacing.lg,
    justifyContent: 'space-between',
  },
  sheetInner: {
    gap: RideTheme.spacing.lg,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#0E291D',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  logoCurveLeft: {
    width: 4,
    height: 18,
    borderRadius: 2,
    backgroundColor: RideTheme.colors.accent,
    transform: [{ rotate: '18deg' }],
  },
  logoCurveRight: {
    width: 4,
    height: 14,
    borderRadius: 2,
    backgroundColor: '#D9F99D',
    transform: [{ rotate: '18deg' }, { translateY: 2 }],
  },
  brandText: {
    fontSize: 20,
    fontWeight: '900',
    color: RideTheme.colors.text,
    letterSpacing: -0.3,
  },
  headingBlock: {
    gap: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: RideTheme.colors.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: RideTheme.colors.textSecondary,
  },
  form: {
    gap: RideTheme.spacing.md,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: RideTheme.colors.text,
  },
  input: {
    minHeight: 52,
    backgroundColor: RideTheme.colors.surface,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    borderRadius: 14,
    paddingHorizontal: RideTheme.spacing.lg,
    fontSize: 16,
    color: RideTheme.colors.text,
  },
  passwordWrap: {
    minHeight: 52,
    backgroundColor: RideTheme.colors.surface,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: RideTheme.spacing.lg,
    paddingRight: RideTheme.spacing.sm,
  },
  passwordInput: {
    flex: 1,
    fontSize: 16,
    color: RideTheme.colors.text,
    paddingVertical: RideTheme.spacing.md,
  },
  eyeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  forgotLinkWrap: {
    alignSelf: 'flex-end',
    paddingVertical: 2,
  },
  forgotLink: {
    fontSize: 14,
    fontWeight: '700',
    color: RideTheme.colors.primary,
  },
  signInButton: {
    minHeight: 54,
    borderRadius: 14,
    backgroundColor: '#0E291D',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: RideTheme.spacing.xs,
  },
  signInButtonPressed: {
    opacity: 0.9,
  },
  signInButtonDisabled: {
    opacity: 0.6,
  },
  signInButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: RideTheme.spacing.xl,
  },
  footerText: {
    fontSize: 14,
    color: RideTheme.colors.textSecondary,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
});
