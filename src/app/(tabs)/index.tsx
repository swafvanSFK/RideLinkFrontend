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

  const initials = profile.displayName.trim().slice(0, 2).toUpperCase() || 'RL';

  return (
    <ScreenContainer
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
      contentStyle={styles.scrollContent}
    >
      {/* Top Brand Bar */}
      <View style={styles.topBar}>
        <View style={styles.brandPill}>
          <View style={styles.logoBadge}>
            <View style={styles.logoCurveLeft} />
            <View style={styles.logoCurveRight} />
          </View>
          <Text style={styles.brandText}>RideLink</Text>
        </View>

        <Pressable
          onPress={() => router.push('/(tabs)/profile')}
          accessibilityRole="button"
          accessibilityLabel="Open rider profile"
          style={({ pressed }) => [
            styles.avatarWrap,
            pressed && styles.buttonPressed,
          ]}
        >
          <View style={styles.avatarInner}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={styles.avatarOnlineDot} />
        </Pressable>
      </View>

      {/* Editorial Hero Section with Continuous Navigation S-Curve */}
      <View style={styles.heroSection}>
        <View style={styles.heroCopy}>
          <Text style={styles.headlineDark}>Ready for your</Text>
          <Text style={styles.headlineGreen}>next ride?</Text>
          <Text style={styles.subheadline}>Ride together. Stay connected.</Text>
        </View>

        {/* Continuous curved route path with nav arrow badge & destination pin */}
        <View pointerEvents="none" style={styles.routeArt}>
          <Image
            source={require('@/assets/images/hero-route.png')}
            style={styles.routeImage}
            contentFit="contain"
          />

          {/* Circular white navigation arrow badge anchored dead-on curve */}
          <View style={styles.navBadgeHalo}>
            <View style={styles.navBadgeCore}>
              <Ionicons
                name="navigate"
                size={15}
                color={RideTheme.colors.primary}
                style={styles.navArrowIcon}
              />
            </View>
          </View>

          {/* Main glowing green destination pin anchored at curve end */}
          <View style={styles.mainPinHalo}>
            <Ionicons
              name="location"
              size={38}
              color={RideTheme.colors.primaryLight}
              style={styles.mainPinIcon}
            />
            <View style={styles.mainPinArc} />
          </View>
        </View>
      </View>

      {/* Start a group ride card */}
      <View style={styles.actionCard}>
        <View style={styles.actionHeader}>
          <View style={styles.actionTitleRow}>
            <View style={styles.actionIconBadge}>
              <Ionicons name="people" size={23} color="#FFFFFF" />
            </View>
            <Text style={styles.actionTitle}>Start a group ride</Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={20}
            color={RideTheme.colors.text}
          />
        </View>

        <Pressable
          onPress={() => router.push('/trip/create')}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.createButton,
            pressed && styles.buttonPressed,
          ]}
        >
          <Ionicons name="location-outline" size={21} color="#FFFFFF" />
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
          <Ionicons name="person-add-outline" size={20} color={RideTheme.colors.text} />
          <Text style={styles.joinButtonText}>Join Trip</Text>
        </Pressable>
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
            <Image
              source={require('@/assets/images/recent-card-bg.png')}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
            />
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
            <Image
              source={require('@/assets/images/recent-card-bg.png')}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
            />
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
    paddingTop: RideTheme.spacing.sm + 2,
    paddingBottom: 118,
    gap: 24,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 6,
    paddingLeft: 6,
    paddingRight: 22,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.56)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.88)',
    shadowColor: RideTheme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: RideTheme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  logoCurveLeft: {
    width: 4.5,
    height: 17,
    borderRadius: 3,
    backgroundColor: RideTheme.colors.accent,
    transform: [{ rotate: '18deg' }],
  },
  logoCurveRight: {
    width: 4.5,
    height: 13,
    borderRadius: 3,
    backgroundColor: '#D9F99D',
    transform: [{ rotate: '18deg' }, { translateY: 2 }],
  },
  brandText: {
    fontSize: 19.5,
    fontWeight: '800',
    color: RideTheme.colors.text,
    letterSpacing: -0.35,
  },
  avatarWrap: {
    position: 'relative',
    width: 44,
    height: 44,
  },
  avatarInner: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: RideTheme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    ...RideTheme.shadow.card,
  },
  avatarOnlineDot: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 13,
    height: 13,
    borderRadius: 6.5,
    backgroundColor: '#4FC748',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  heroSection: {
    position: 'relative',
    paddingTop: 10,
    paddingBottom: 28,
    minHeight: 152,
    justifyContent: 'center',
  },
  heroCopy: {
    zIndex: 2,
    paddingRight: 86,
  },
  headlineDark: {
    fontSize: 35,
    lineHeight: 41,
    fontWeight: '800',
    color: RideTheme.colors.text,
    letterSpacing: -0.9,
  },
  headlineGreen: {
    fontSize: 35,
    lineHeight: 41,
    fontWeight: '800',
    color: '#22AA3E',
    letterSpacing: -0.9,
  },
  subheadline: {
    marginTop: 10,
    fontSize: 15.5,
    fontWeight: '500',
    color: RideTheme.colors.textSecondary,
    letterSpacing: -0.1,
  },
  routeArt: {
    position: 'absolute',
    right: -6,
    bottom: -8,
    width: 230,
    height: 105,
    zIndex: 1,
  },
  routeImage: {
    width: 230,
    height: 105,
  },
  navBadgeHalo: {
    position: 'absolute',
    left: 88,
    top: 42,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBadgeCore: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: RideTheme.colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  navArrowIcon: {
    transform: [{ rotate: '-78deg' }, { translateX: 0.5 }, { translateY: 0.5 }],
  },
  mainPinHalo: {
    position: 'absolute',
    left: 158,
    top: -12,
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(218, 244, 212, 0.72)',
    alignItems: 'center',
  },
  mainPinIcon: {
    position: 'absolute',
    top: 10,
  },
  mainPinArc: {
    position: 'absolute',
    top: 44,
    width: 30,
    height: 8,
    borderBottomWidth: 2.2,
    borderColor: RideTheme.colors.primaryLight,
    borderRadius: 15,
    opacity: 0.9,
  },
  actionCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.90)',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.96)',
    padding: 20,
    gap: 14,
    ...RideTheme.shadow.card,
  },
  actionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  actionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionIconBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: RideTheme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: RideTheme.colors.primaryLight,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 3,
  },
  actionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: RideTheme.colors.text,
    letterSpacing: -0.3,
  },
  createButton: {
    minHeight: 56,
    borderRadius: 18,
    backgroundColor: RideTheme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: RideTheme.colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 4,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16.5,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  joinButton: {
    minHeight: 56,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1.4,
    borderColor: '#C6D6C5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  joinButtonText: {
    color: RideTheme.colors.text,
    fontSize: 16.5,
    fontWeight: '700',
    letterSpacing: 0.1,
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
