import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { type ComponentRef, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { StateBanner } from '@/components/ui/StateBanner';
import { useJoinTrip, useTripByCode } from '@/features/trips/hooks';
import { getVehicleLabel, useAppStore } from '@/stores/useAppStore';
import { RideTheme } from '@/theme/tokens';

const CODE_LENGTH = 6;
const PLACEHOLDER_CHARS = ['R', 'L', '8', '4', 'K', '9'];

export default function JoinTripScreen() {
  const profile = useAppStore((s) => s.profile);
  const inputRef = useRef<ComponentRef<typeof TextInput> | null>(null);
  const [inviteCode, setInviteCode] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const normalizedCode = inviteCode.trim().toUpperCase();

  const {
    data: previewTrip,
    isLoading: isLookingUp,
    error: lookupError,
  } = useTripByCode(normalizedCode);
  const joinTrip = useJoinTrip();

  const handleCodeChange = (raw: string) => {
    setValidationError(null);
    const cleaned = raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, CODE_LENGTH);
    setInviteCode(cleaned);
  };

  const handleJoin = async () => {
    setValidationError(null);
    if (normalizedCode.length < CODE_LENGTH) {
      setValidationError('Enter the full 6-character invite code.');
      return;
    }

    const codeToJoin = previewTrip?.inviteCode ?? normalizedCode;
    const joined = await joinTrip.mutateAsync({
      inviteCode: codeToJoin,
      userId: profile.userId,
      displayName: profile.displayName,
      vehicleType: profile.defaultVehicleType,
    });
    router.replace({ pathname: '/trip/[id]', params: { id: joined.id } });
  };

  const canJoin =
    normalizedCode.length === CODE_LENGTH &&
    previewTrip?.status !== 'ENDED' &&
    !joinTrip.isPending;

  return (
    <ScreenContainer contentStyle={styles.container}>
      {/* Back button */}
      <Pressable
        onPress={() => router.back()}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={styles.backButton}
      >
        <Ionicons name="arrow-back" size={20} color={RideTheme.colors.text} />
      </Pressable>

      {/* Heading */}
      <View style={styles.headingBlock}>
        <Text style={styles.title}>Join a Trip</Text>
        <Text style={styles.subtitle}>Enter your crew&apos;s invite code.</Text>
      </View>

      {/* Hero Banner */}
      <View style={styles.heroBanner}>
        <Image
          source={require('@/assets/images/home-hero-cartoon.jpg')}
          style={styles.heroImage}
          contentFit="cover"
        />
      </View>

      {/* 6-Box Invite Code */}
      <View style={styles.codeSection}>
        <View style={styles.codeHeader}>
          <Text style={styles.label}>Invite code</Text>
          <View style={styles.limeDot} />
        </View>

        <Pressable
          onPress={() => inputRef.current?.focus()}
          accessibilityRole="button"
          accessibilityLabel="Enter 6-character invite code"
          style={styles.codeBoxesRow}
        >
          {PLACEHOLDER_CHARS.map((placeholderChar, index) => {
            const char = normalizedCode[index];
            const isCurrent = normalizedCode.length === index;
            return (
              <View
                key={index}
                style={[
                  styles.codeBox,
                  char ? styles.codeBoxFilled : null,
                  isCurrent ? styles.codeBoxActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.codeChar,
                    !char && styles.codePlaceholder,
                  ]}
                >
                  {char ?? placeholderChar}
                </Text>
              </View>
            );
          })}

          <TextInput
            ref={inputRef}
            value={inviteCode}
            onChangeText={handleCodeChange}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={CODE_LENGTH}
            caretHidden
            style={styles.hiddenInput}
          />
        </Pressable>
      </View>

      {/* Live Trip Lookup Preview */}
      {normalizedCode.length === CODE_LENGTH && isLookingUp ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={RideTheme.colors.primary} />
          <Text style={styles.mutedText}>Checking invite code...</Text>
        </View>
      ) : null}

      {normalizedCode.length === CODE_LENGTH && lookupError ? (
        <StateBanner
          tone="danger"
          title="Trip not found"
          message={lookupError.message}
        />
      ) : null}

      {previewTrip ? (
        <Card variant="highlight" style={styles.previewCard}>
          <View style={styles.previewTop}>
            <Text style={styles.previewTitle}>{previewTrip.name}</Text>
            <Badge
              label={previewTrip.status}
              tone={previewTrip.status === 'ENDED' ? 'danger' : 'lime'}
            />
          </View>
          <Text style={styles.previewMeta}>
            Destination: {previewTrip.destination}
          </Text>
          <Text style={styles.previewMeta}>
            {getVehicleLabel(previewTrip.vehicleType)} •{' '}
            {previewTrip.members.filter((m) => m.isActive).length} active riders
          </Text>
        </Card>
      ) : null}

      {validationError ? (
        <StateBanner tone="warning" title="Invite code required" message={validationError} />
      ) : null}

      {joinTrip.error ? (
        <StateBanner
          tone="danger"
          title="Could not join trip"
          message={joinTrip.error.message}
        />
      ) : null}

      {/* Primary CTA */}
      <Pressable
        onPress={() => void handleJoin()}
        disabled={!canJoin && normalizedCode.length === CODE_LENGTH && previewTrip?.status === 'ENDED'}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.joinButton,
          pressed && styles.buttonPressed,
          joinTrip.isPending && styles.buttonDisabled,
        ]}
      >
        {joinTrip.isPending ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.joinButtonText}>Join Trip</Text>
        )}
      </Pressable>

      <Text style={styles.helperCaption}>
        Ask your trip lead for the invite code.
      </Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: RideTheme.spacing.lg,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: RideTheme.colors.surface,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    alignItems: 'center',
    justifyContent: 'center',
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
  heroBanner: {
    height: 176,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#0E291D',
    ...RideTheme.shadow.card,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  codeSection: {
    gap: RideTheme.spacing.sm + 2,
  },
  codeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: RideTheme.colors.text,
  },
  limeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#84CC16',
  },
  codeBoxesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    position: 'relative',
  },
  codeBox: {
    flex: 1,
    height: 54,
    borderRadius: 14,
    backgroundColor: RideTheme.colors.surface,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeBoxActive: {
    borderColor: RideTheme.colors.primaryLight,
    borderWidth: 1.5,
  },
  codeBoxFilled: {
    borderColor: '#0E291D',
    borderWidth: 1.5,
  },
  codeChar: {
    fontSize: 20,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  codePlaceholder: {
    color: '#B8B8B0',
  },
  hiddenInput: {
    position: 'absolute',
    inset: 0,
    opacity: 0.01,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: RideTheme.spacing.sm,
  },
  mutedText: {
    fontSize: 14,
    color: RideTheme.colors.textSecondary,
  },
  previewCard: {
    gap: 4,
  },
  previewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: RideTheme.spacing.sm,
  },
  previewTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  previewMeta: {
    fontSize: 13,
    color: RideTheme.colors.textSecondary,
  },
  joinButton: {
    minHeight: 54,
    borderRadius: 14,
    backgroundColor: '#0E291D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  buttonPressed: {
    opacity: 0.9,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  helperCaption: {
    textAlign: 'center',
    fontSize: 13,
    color: RideTheme.colors.textMuted,
  },
});
