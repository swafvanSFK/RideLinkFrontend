import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { StateBanner } from '@/components/ui/StateBanner';
import { useTripLocationSharing } from '@/features/location/useTripLocationSharing';
import { RoutePlannerCard } from '@/features/trips/components/RoutePlannerCard';
import {
  useEndTrip,
  useLeaveTrip,
  useStartTrip,
  useTrip,
  useTripRealtimeSync,
} from '@/features/trips/hooks';
import { useAppStore } from '@/stores/useAppStore';
import { RideTheme } from '@/theme/tokens';

export default function TripLobbyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const tripId = typeof id === 'string' ? id : '';

  const userId = useAppStore((s) => s.profile.userId);
  const setActiveTripId = useAppStore((s) => s.setActiveTripId);
  const socketConnected = useAppStore((s) => s.socketConnected);
  const locationSharing = useAppStore((s) => s.locationSharing);

  const [copiedCode, setCopiedCode] = useState(false);

  const { data: trip, isLoading, isRefetching, error, refetch } = useTrip(tripId);
  const startTrip = useStartTrip(tripId);
  const endTrip = useEndTrip(tripId);
  const leaveTrip = useLeaveTrip(tripId);

  useTripRealtimeSync(tripId);
  useTripLocationSharing(trip);

  if (isLoading && !trip) {
    return (
      <ScreenContainer>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={RideTheme.colors.primaryLight} />
          <Text style={styles.mutedText}>Loading trip lobby...</Text>
        </View>
      </ScreenContainer>
    );
  }

  if (error || !trip) {
    return (
      <ScreenContainer>
        <StateBanner
          tone="danger"
          title="Could not load trip"
          message={error?.message ?? 'Trip not found.'}
          actionLabel="Retry"
          onAction={() => void refetch()}
        />
      </ScreenContainer>
    );
  }

  const isLead = trip.leadUserId === userId;
  const activeMembers = trip.members.filter((m) => m.isActive);
  const isActiveMember = activeMembers.some((m) => m.userId === userId);

  const handleCopyInviteCode = async () => {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(trip.inviteCode);
      } catch {
        // Fallback to Share below
      }
    } else {
      await Share.share({
        message: trip.inviteCode,
      });
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleInviteRiders = async () => {
    await Share.share({
      message: `Join my RideLink trip "${trip.name}" to ${trip.destination}. Invite code: ${trip.inviteCode}`,
    });
  };

  const handleOpenMap = async () => {
    await setActiveTripId(trip.id);
    router.push('/(tabs)/map');
  };

  const handleLeave = async () => {
    await leaveTrip.mutateAsync();
    router.replace('/(tabs)/index');
  };

  const statusText =
    trip.status === 'DRAFT'
      ? 'Waiting to start'
      : trip.status === 'ACTIVE'
        ? 'Ride in progress'
        : 'Trip ended';

  return (
    <ScreenContainer
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
      contentStyle={styles.container}
    >
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={20} color={RideTheme.colors.text} />
        </Pressable>
        <Text style={styles.topBarTitle}>Trip Lobby</Text>
        <View style={styles.topBarSpacer} />
      </View>

      {!socketConnected ? (
        <StateBanner
          tone="warning"
          title="Connecting to live updates..."
          message="Waiting for Socket.IO connection."
        />
      ) : null}

      {trip.status === 'ACTIVE' && locationSharing.error ? (
        <StateBanner
          tone="danger"
          title="Location sharing issue"
          message={locationSharing.error}
        />
      ) : null}

      {/* Title & Status */}
      <View style={styles.headerBlock}>
        <Text style={styles.tripTitle}>{trip.name}</Text>
        <View style={styles.destinationRow}>
          <View style={styles.destinationLeft}>
            <Ionicons
              name="location-outline"
              size={16}
              color={RideTheme.colors.textSecondary}
            />
            <Text style={styles.destinationText} numberOfLines={1}>
              {trip.destination}
            </Text>
          </View>

          <View style={styles.statusPill}>
            <View
              style={[
                styles.statusDot,
                trip.status === 'ENDED' && styles.statusDotEnded,
              ]}
            />
            <Text style={styles.statusPillText}>{statusText}</Text>
          </View>
        </View>
      </View>

      {/* Scenic Banner */}
      <View style={styles.bannerCard}>
        <Image
          source={require('@/assets/images/lobby-banner.jpg')}
          style={styles.bannerImage}
          contentFit="cover"
        />
      </View>

      {/* Ride Crew List */}
      <View style={styles.crewSection}>
        <Text style={styles.crewTitle}>Ride Crew · {activeMembers.length}</Text>
        <View style={styles.crewCard}>
          {activeMembers.map((member, index) => {
            const isSelf = member.userId === userId;
            const initials =
              member.displayName.trim().slice(0, 2).toUpperCase() || 'R';
            const isLast = index === activeMembers.length - 1;

            return (
              <View
                key={member.id}
                style={[styles.crewRow, !isLast && styles.crewRowDivider]}
              >
                <View style={styles.crewAvatar}>
                  <Text style={styles.crewAvatarText}>{initials}</Text>
                </View>

                <View style={styles.crewNameWrap}>
                  <Text style={styles.crewName} numberOfLines={1}>
                    {member.displayName}
                    {isSelf ? ' (You)' : ''}
                  </Text>
                  {member.role === 'LEAD' ? (
                    <View style={styles.leadBadge}>
                      <Text style={styles.leadBadgeText}>Lead</Text>
                    </View>
                  ) : null}
                </View>

                <Ionicons
                  name={member.vehicleType === 'CAR' ? 'car-outline' : 'bicycle-outline'}
                  size={20}
                  color={RideTheme.colors.text}
                />
              </View>
            );
          })}
        </View>
      </View>

      {/* Invite Code Card */}
      <View style={styles.inviteCard}>
        <View style={styles.inviteLeft}>
          <Text style={styles.inviteLabel}>Invite code</Text>
          <Text style={styles.inviteCode}>{trip.inviteCode}</Text>
        </View>
        <Pressable
          onPress={() => void handleCopyInviteCode()}
          accessibilityRole="button"
          style={styles.copyButton}
        >
          <Ionicons
            name={copiedCode ? 'checkmark-outline' : 'copy-outline'}
            size={16}
            color={RideTheme.colors.text}
          />
          <Text style={styles.copyButtonText}>
            {copiedCode ? 'Copied' : 'Copy'}
          </Text>
        </Pressable>
      </View>

      {/* Shared Route Planner */}
      <RoutePlannerCard trip={trip} isLead={isLead} />

      {startTrip.error ? (
        <StateBanner tone="danger" title="Start failed" message={startTrip.error.message} />
      ) : null}
      {endTrip.error ? (
        <StateBanner tone="danger" title="End failed" message={endTrip.error.message} />
      ) : null}
      {leaveTrip.error ? (
        <StateBanner tone="danger" title="Leave failed" message={leaveTrip.error.message} />
      ) : null}

      {/* Actions */}
      <View style={styles.actions}>
        {trip.status === 'DRAFT' && isLead ? (
          <Pressable
            onPress={() => void startTrip.mutateAsync()}
            disabled={startTrip.isPending}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.buttonPressed,
              startTrip.isPending && styles.buttonDisabled,
            ]}
          >
            {startTrip.isPending ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>Start Ride</Text>
            )}
          </Pressable>
        ) : null}

        {trip.status === 'ACTIVE' ? (
          <Pressable
            onPress={() => void handleOpenMap()}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.buttonPressed,
            ]}
          >
            <Text style={styles.primaryButtonText}>Open Live Group Map</Text>
          </Pressable>
        ) : null}

        {trip.status !== 'ENDED' ? (
          <Pressable
            onPress={() => void handleInviteRiders()}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.buttonPressed,
            ]}
          >
            <Text style={styles.secondaryButtonText}>Invite Riders</Text>
          </Pressable>
        ) : null}

        {trip.status === 'ACTIVE' && isLead ? (
          <Pressable
            onPress={() => {
              void endTrip.mutateAsync().then(() => {
                router.replace({ pathname: '/trip/completed', params: { id: trip.id } });
              });
            }}
            disabled={endTrip.isPending}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.dangerButton,
              pressed && styles.buttonPressed,
              endTrip.isPending && styles.buttonDisabled,
            ]}
          >
            {endTrip.isPending ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>End Trip for Everyone</Text>
            )}
          </Pressable>
        ) : null}

        {!isLead && isActiveMember && trip.status !== 'ENDED' ? (
          <Pressable
            onPress={() => void handleLeave()}
            disabled={leaveTrip.isPending}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.buttonPressed,
              leaveTrip.isPending && styles.buttonDisabled,
            ]}
          >
            {leaveTrip.isPending ? (
              <ActivityIndicator color={RideTheme.colors.text} />
            ) : (
              <Text style={styles.secondaryButtonText}>Leave Trip</Text>
            )}
          </Pressable>
        ) : null}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: RideTheme.spacing.md + 2,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: RideTheme.spacing.md,
    paddingTop: 80,
  },
  mutedText: {
    fontSize: 14,
    color: RideTheme.colors.textSecondary,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  topBarTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: RideTheme.colors.text,
  },
  topBarSpacer: {
    width: 42,
  },
  headerBlock: {
    gap: 6,
  },
  tripTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: RideTheme.colors.text,
    letterSpacing: -0.5,
  },
  destinationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: RideTheme.spacing.sm,
  },
  destinationLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  destinationText: {
    flex: 1,
    fontSize: 14,
    color: RideTheme.colors.textSecondary,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E8EEEA',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RideTheme.radius.pill,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#84CC16',
  },
  statusDotEnded: {
    backgroundColor: RideTheme.colors.offline,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: RideTheme.colors.text,
  },
  bannerCard: {
    height: 164,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#0E291D',
    ...RideTheme.shadow.card,
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  crewSection: {
    gap: RideTheme.spacing.sm,
  },
  crewTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  crewCard: {
    backgroundColor: RideTheme.colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    paddingHorizontal: RideTheme.spacing.md,
  },
  crewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: RideTheme.spacing.md,
    paddingVertical: 12,
  },
  crewRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#E3EFE0',
  },
  crewAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: RideTheme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crewAvatarText: {
    fontSize: 13,
    fontWeight: '800',
    color: RideTheme.colors.primary,
  },
  crewNameWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  crewName: {
    fontSize: 15,
    fontWeight: '700',
    color: RideTheme.colors.text,
  },
  leadBadge: {
    backgroundColor: RideTheme.colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RideTheme.radius.pill,
  },
  leadBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  inviteCard: {
    backgroundColor: RideTheme.colors.surfaceMuted,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    padding: RideTheme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: RideTheme.spacing.md,
  },
  inviteLeft: {
    gap: 2,
  },
  inviteLabel: {
    fontSize: 12,
    color: RideTheme.colors.textSecondary,
    fontWeight: '600',
  },
  inviteCode: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 3,
    color: RideTheme.colors.text,
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: RideTheme.colors.surface,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  copyButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: RideTheme.colors.text,
  },
  actions: {
    gap: RideTheme.spacing.sm + 2,
    marginTop: 4,
  },
  primaryButton: {
    minHeight: 54,
    borderRadius: 14,
    backgroundColor: '#0E291D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  secondaryButton: {
    minHeight: 54,
    borderRadius: 14,
    backgroundColor: RideTheme.colors.surface,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: RideTheme.colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  dangerButton: {
    minHeight: 54,
    borderRadius: 14,
    backgroundColor: RideTheme.colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: {
    opacity: 0.9,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
