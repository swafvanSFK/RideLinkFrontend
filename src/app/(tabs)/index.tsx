import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { Badge } from '@/components/ui/Badge';
import { StateBanner } from '@/components/ui/StateBanner';
import { TripCard } from '@/features/trips/components/TripCard';
import { useUserTrips } from '@/features/trips/hooks';
import { useAppStore } from '@/stores/useAppStore';
import { RideTheme } from '@/theme/tokens';
import type { Trip } from '@/types/ride';

function formatTripDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function HomeScreen() {
  const profile = useAppStore((s) => s.profile);
  const setActiveTripId = useAppStore((s) => s.setActiveTripId);
  const { data: trips, isLoading, isRefetching, error, refetch } = useUserTrips();

  const { activeTrip, recentTrips } = useMemo(() => {
    const list = trips ?? [];
    const current = list.find(
      (t) =>
        (t.status === 'ACTIVE' || t.status === 'DRAFT') &&
        t.members.some((m) => m.userId === profile.userId && m.isActive),
    );
    const others = list.filter((t) => t.id !== current?.id).slice(0, 4);
    return { activeTrip: current ?? null, recentTrips: others };
  }, [trips, profile.userId]);

  const openTrip = async (tripId: string) => {
    await setActiveTripId(tripId);
    router.push({ pathname: '/trip/[id]', params: { id: tripId } });
  };

  return (
    <ScreenContainer
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
      contentStyle={styles.scrollContent}
    >
      {/* Top User & Notification Bar */}
      <View style={styles.topBar}>
        <Text style={styles.userNameText} numberOfLines={1}>
          Hi, {profile.displayName}
        </Text>

        <Pressable
          onPress={() => router.push('/(tabs)/trips')}
          accessibilityRole="button"
          accessibilityLabel="Trip notifications"
          style={({ pressed }) => [
            styles.notificationButton,
            pressed && styles.buttonPressed,
          ]}
        >
          <Ionicons
            name="notifications-outline"
            size={21}
            color={RideTheme.colors.text}
          />
          {activeTrip ? <View style={styles.notificationDot} /> : null}
        </Pressable>
      </View>

      {/* Editorial Hero Section with Continuous Navigation S-Curve */}
      <View style={styles.heroSection}>
        <View style={styles.heroCopy}>
          <Text style={styles.headlineDark}>Ready for your</Text>
          <Text style={styles.headlineGreen}>next ride?</Text>
          <Text style={styles.subheadline}>Ride together. Stay connected.</Text>
        </View>

        {/* Minimal curved route path with hollow waypoint ring & clean destination pin */}
        <View pointerEvents="none" style={styles.routeArt}>
          <Image
            source={require('@/assets/images/hero-route.png')}
            style={styles.routeImage}
            contentFit="contain"
          />

          {/* Hollow waypoint ring on the curve */}
          <View style={styles.waypointRing} />

          {/* Clean destination pin with short underline bar */}
          <View style={styles.pinAnchor}>
            <Ionicons
              name="location"
              size={28}
              color={RideTheme.colors.primaryLight}
            />
            <View style={styles.pinBaseBar} />
          </View>
        </View>
      </View>

      {/* Start a group ride card with illustration on right & buttons on left */}
      <View style={styles.actionCard}>
        <Image
          source={require('@/assets/images/group-ride-card-bg.jpg')}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />

        <View style={styles.actionLeftCol}>
          <View style={styles.actionTitleRow}>
            <Text style={styles.actionTitle}>Start a group ride</Text>
            <View style={styles.actionLiveDot} />
          </View>

          <Pressable
            onPress={() => router.push('/trip/create')}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.createButton,
              pressed && styles.buttonPressed,
            ]}
          >
            <View style={styles.createIconCircle}>
              <Ionicons name="add" size={16} color={RideTheme.colors.primary} />
            </View>
            <Text style={styles.createButtonText}>Create Trip</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/trip/join')}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.joinButton,
              pressed && styles.buttonPressed,
            ]}
          >
            <View style={styles.joinIconCircle}>
              <Ionicons
                name="qr-code-outline"
                size={15}
                color={RideTheme.colors.primary}
              />
            </View>
            <Text style={styles.joinButtonText}>Join Trip</Text>
          </Pressable>
        </View>
      </View>

      {error ? (
        <StateBanner
          tone="danger"
          title="Could not load trips"
          message={error.message}
          actionLabel="Retry"
          onAction={() => void refetch()}
        />
      ) : null}

      {/* Active Trip Banner (when in lobby or live) */}
      {activeTrip ? (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="navigate-circle-outline" size={22} color={RideTheme.colors.primaryLight} />
              <Text style={styles.sectionTitle}>Active Trip</Text>
            </View>
            <Badge
              label={activeTrip.status === 'ACTIVE' ? 'LIVE' : 'LOBBY'}
              tone={activeTrip.status === 'ACTIVE' ? 'lime' : 'warning'}
            />
          </View>
          <TripCard
            trip={activeTrip}
            highlight
            onPress={() => void openTrip(activeTrip.id)}
          />
        </View>
      ) : null}

      {/* Recent Trips */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="time-outline" size={23} color={RideTheme.colors.primaryLight} />
            <Text style={styles.sectionTitle}>Recent Trips</Text>
          </View>
          <Pressable
            onPress={() => router.push('/(tabs)/trips')}
            accessibilityRole="button"
            hitSlop={8}
            style={styles.viewAllButton}
          >
            <Text style={styles.viewAllText}>View all</Text>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={RideTheme.colors.primaryLight}
            />
          </Pressable>
        </View>

        {isLoading ? (
          <View style={styles.waveStateCard}>
            <ActivityIndicator size="large" color={RideTheme.colors.primaryLight} />
            <Text style={styles.stateCardText}>Loading recent rides...</Text>
          </View>
        ) : recentTrips.length > 0 ? (
          <View style={styles.recentList}>
            {recentTrips.map((trip) => (
              <RecentTripRow
                key={trip.id}
                trip={trip}
                onPress={() => void openTrip(trip.id)}
              />
            ))}
          </View>
        ) : (
          <View style={styles.waveStateCard}>
            <Ionicons name="map-outline" size={28} color={RideTheme.colors.primaryLight} />
            <Text style={styles.emptyCardTitle}>No recent rides yet</Text>
            <Text style={styles.stateCardText}>
              Create or join a trip above to get started.
            </Text>
          </View>
        )}
      </View>
    </ScreenContainer>
  );
}

function RecentTripRow({ trip, onPress }: { trip: Trip; onPress: () => void }) {
  const iconName =
    trip.vehicleType === 'CAR' ? 'car-outline' : 'bicycle-outline';
  const rightMetric = trip.plannedRoute?.distanceKm
    ? `${Math.round(trip.plannedRoute.distanceKm)} km`
    : `${trip.members.filter((m) => m.isActive).length} riders`;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.recentRow, pressed && styles.buttonPressed]}
    >
      <View style={styles.recentIconBox}>
        <Ionicons name={iconName} size={22} color={RideTheme.colors.primaryLight} />
      </View>

      <View style={styles.recentInfo}>
        <Text style={styles.recentTitle} numberOfLines={1}>
          {trip.name}
        </Text>
        <Text style={styles.recentDate}>{formatTripDate(trip.createdAt)}</Text>
      </View>

      <View style={styles.recentRight}>
        <Text style={styles.recentMetric}>{rightMetric}</Text>
        <Ionicons name="chevron-forward" size={16} color={RideTheme.colors.textMuted} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: RideTheme.spacing.lg,
    paddingTop: RideTheme.spacing.xs,
    paddingBottom: 118,
    gap: RideTheme.spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  userNameText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: RideTheme.colors.text,
    letterSpacing: -0.1,
    paddingRight: RideTheme.spacing.md,
  },
  notificationButton: {
    position: 'relative',
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    ...RideTheme.shadow.card,
  },
  notificationDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: RideTheme.colors.primaryLight,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  heroSection: {
    position: 'relative',
    paddingTop: 0,
    paddingBottom: 12,
    minHeight: 116,
    justifyContent: 'center',
  },
  heroCopy: {
    zIndex: 2,
    paddingRight: 86,
  },
  headlineDark: {
    fontSize: 35,
    lineHeight: 41,
    fontWeight: '600',
    color: RideTheme.colors.text,
    letterSpacing: -0.8,
  },
  headlineGreen: {
    fontSize: 35,
    lineHeight: 41,
    fontWeight: '800',
    color: '#22AA3E',
    letterSpacing: -0.8,
  },
  subheadline: {
    marginTop: 6,
    fontSize: 15.5,
    fontWeight: '500',
    color: RideTheme.colors.textSecondary,
    letterSpacing: -0.1,
  },
  routeArt: {
    position: 'absolute',
    right: -6,
    bottom: -4,
    width: 230,
    height: 105,
    zIndex: 1,
  },
  routeImage: {
    width: 230,
    height: 105,
    opacity: 0.42,
  },
  waypointRing: {
    position: 'absolute',
    left: 106,
    top: 54,
    width: 11,
    height: 11,
    borderRadius: 5.5,
    borderWidth: 2,
    borderColor: RideTheme.colors.primaryLight,
    backgroundColor: RideTheme.colors.background,
  },
  pinAnchor: {
    position: 'absolute',
    left: 179,
    top: 11,
    width: 28,
    alignItems: 'center',
  },
  pinBaseBar: {
    marginTop: -3,
    width: 14,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: RideTheme.colors.primaryLight,
  },
  actionCard: {
    borderRadius: 24,
    overflow: 'hidden',
    minHeight: 190,
    backgroundColor: '#F7FAF2',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    justifyContent: 'center',
    ...RideTheme.shadow.card,
  },
  actionLeftCol: {
    width: '58%',
    padding: 16,
    gap: 10,
  },
  actionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  actionTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: RideTheme.colors.text,
    letterSpacing: -0.3,
  },
  actionLiveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: RideTheme.colors.accent,
  },
  createButton: {
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: RideTheme.colors.primary,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: RideTheme.colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 3,
  },
  createIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 9,
    backgroundColor: RideTheme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
  },
  joinButton: {
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(15, 51, 37, 0.14)',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  joinIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 9,
    backgroundColor: 'rgba(45, 122, 86, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinButtonText: {
    color: RideTheme.colors.text,
    fontSize: 14.5,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.86,
  },
  section: {
    gap: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: RideTheme.colors.text,
    letterSpacing: -0.3,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewAllText: {
    fontSize: 15,
    fontWeight: '700',
    color: RideTheme.colors.primaryLight,
  },
  waveStateCard: {
    minHeight: 166,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.96)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: RideTheme.spacing.xl,
    backgroundColor: 'rgba(248, 252, 246, 0.9)',
    ...RideTheme.shadow.card,
  },
  emptyCardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  stateCardText: {
    fontSize: 15,
    color: RideTheme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
  },
  recentList: {
    gap: 12,
  },
  recentRow: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.96)',
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 72,
    ...RideTheme.shadow.card,
  },
  recentIconBox: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: '#E4F5DF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentInfo: {
    flex: 1,
    gap: 3,
  },
  recentTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  recentDate: {
    fontSize: 13,
    color: RideTheme.colors.textMuted,
  },
  recentRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  recentMetric: {
    fontSize: 14,
    fontWeight: '800',
    color: RideTheme.colors.primaryLight,
  },
});
