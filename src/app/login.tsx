import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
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
import { AppBackground } from '@/components/layout/AppBackground';
import { StateBanner } from '@/components/ui/StateBanner';
import { authApi } from '@/services/api';
import {
  formatFirebaseAuthError,
  sendPasswordReset,
  signInWithEmailAndFirebase,
  signInWithGoogleAndFirebase,
  signUpWithEmailAndFirebase,
} from '@/services/firebase';
import { useAppStore } from '@/stores/useAppStore';
import { RideTheme } from '@/theme/tokens';

const HERO_HEIGHT = Math.round(Dimensions.get('window').height * 0.37);

export default function LoginScreen() {
  const signInWithProfile = useAppStore((s) => s.signInWithProfile);

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setInfoMessage(null);
    setGoogleSubmitting(true);
    try {
      const authResult = await signInWithGoogleAndFirebase();
      const { user } = await authApi.syncGoogleUser(authResult.idToken);
      await signInWithProfile({
        userId: user.id,
        displayName: user.displayName,
        email: user.email,
        defaultVehicleType: user.defaultVehicleType,
      });
      router.replace('/(tabs)');
    } catch (err) {
      setErrorMessage(formatFirebaseAuthError(err));
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    setErrorMessage(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim();
    const trimmedName = displayName.trim();
    if (mode === 'signup' && trimmedName.length < 2) {
      setErrorMessage('Please enter your rider display name (at least 2 characters).');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const authResult =
        mode === 'signup'
          ? await signUpWithEmailAndFirebase({
              email: trimmedEmail,
              password,
              displayName: trimmedName,
            })
          : await signInWithEmailAndFirebase({
              email: trimmedEmail,
              password,
            });

      const { user } = await authApi.syncGoogleUser(
        authResult.idToken,
        mode === 'signup' ? trimmedName : undefined,
      );

      await signInWithProfile({
        userId: user.id,
        displayName: user.displayName,
        email: user.email,
        defaultVehicleType: user.defaultVehicleType,
      });
      router.replace('/(tabs)');
    } catch (err) {
      setErrorMessage(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDevBypass = async () => {
    setErrorMessage(null);
    setInfoMessage(null);
    await signInWithProfile({
      userId: 'dev-rider-tide',
      displayName: displayName.trim() || 'Tide',
      email: email.trim() || 'tide@ridelink.in',
      defaultVehicleType: 'MOTORCYCLE',
    });
    router.replace('/(tabs)');
  };

  const handleForgotPassword = async () => {
    setErrorMessage(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMessage('Enter your email address above first to receive a password reset link.');
      return;
    }

    try {
      await sendPasswordReset(trimmedEmail);
      setInfoMessage(`Password reset email sent to ${trimmedEmail}.`);
    } catch (err) {
      setErrorMessage(formatFirebaseAuthError(err));
    }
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
          <AppBackground />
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

            {/* Google Sign-In */}
            <Pressable
              onPress={() => void handleGoogleSignIn()}
              disabled={googleSubmitting || submitting}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.googleButton,
                pressed && styles.signInButtonPressed,
                (googleSubmitting || submitting) && styles.signInButtonDisabled,
              ]}
            >
              {googleSubmitting ? (
                <ActivityIndicator size="small" color={RideTheme.colors.primary} />
              ) : (
                <>
                  <Ionicons name="logo-google" size={20} color={RideTheme.colors.primary} />
                  <Text style={styles.googleButtonText}>Continue with Google</Text>
                </>
              )}
            </Pressable>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or continue with email</Text>
              <View style={styles.dividerLine} />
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
                  onPress={() => void handleForgotPassword()}
                  accessibilityRole="button"
                  style={styles.forgotLinkWrap}
                >
                  <Text style={styles.forgotLink}>Forgot password?</Text>
                </Pressable>
              ) : null}

              {errorMessage ? (
                <StateBanner
                  tone="danger"
                  title={mode === 'signup' ? 'Account creation failed' : 'Sign in error'}
                  message={errorMessage}
                />
              ) : null}

              {infoMessage ? (
                <StateBanner tone="info" title="Info" message={infoMessage} />
              ) : null}

              <Pressable
                onPress={() => void handleSubmit()}
                disabled={submitting || googleSubmitting}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.signInButton,
                  pressed && styles.signInButtonPressed,
                  (submitting || googleSubmitting) && styles.signInButtonDisabled,
                ]}
              >
                <Text style={styles.signInButtonText}>
                  {submitting
                    ? mode === 'signup'
                      ? 'Creating account...'
                      : 'Signing in...'
                    : mode === 'signin'
                      ? 'Sign in'
                      : 'Create account'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void handleDevBypass()}
                disabled={submitting || googleSubmitting}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.devBypassButton,
                  pressed && styles.signInButtonPressed,
                ]}
              >
                <Text style={styles.devBypassText}>
                  Continue Offline (UI Dev Mode)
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
    overflow: 'hidden',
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
  googleButton: {
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1.5,
    borderColor: RideTheme.colors.surfaceBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    ...RideTheme.shadow.card,
  },
  googleButtonText: {
    color: RideTheme.colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: RideTheme.colors.surfaceBorder,
  },
  dividerText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: RideTheme.colors.textMuted,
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
  devBypassButton: {
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(45, 122, 86, 0.10)',
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  devBypassText: {
    color: RideTheme.colors.primary,
    fontSize: 14,
    fontWeight: '700',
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
