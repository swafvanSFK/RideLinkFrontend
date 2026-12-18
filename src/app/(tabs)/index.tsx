import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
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
    <ScreenContainer refreshing={isRefetching} onRefresh={() => void refetch()}>
      {/* Top Brand Bar */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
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
          style={styles.avatarButton}
        >
          <Text style={styles.avatarText}>{initials}</Text>
        </Pressable>
      </View>

      {/* Headline */}
      <View style={styles.headlineBlock}>
        <Text style={styles.headline}>Ready for your next ride?</Text>
        <Text style={styles.subheadline}>Ride together. Stay connected.</Text>
      </View>

      {/* Cartoon Hero Banner */}
      <View style={styles.heroBanner}>
        <Image
          source={require('@/assets/images/home-hero-cartoon.jpg')}
          style={styles.heroImage}
          contentFit="cover"
        />
      </View>

      {/* Start a group ride card */}
      <Card style={styles.actionCard}>
        <View style={styles.actionHeader}>
          <Text style={styles.actionTitle}>Start a group ride</Text>
          <View style={styles.limeDot} />
        </View>

        <Pressable
          onPress={() => router.push('/trip/create')}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.createButton,
            pressed && styles.buttonPressed,
          ]}
        >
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
          <Text style={styles.joinButtonText}>Join Trip</Text>
        </Pressable>
      </Card>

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
            <Text style={styles.sectionTitle}>Active Trip</Text>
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
          <Text style={styles.sectionTitle}>Recent Trips</Text>
          <Pressable
            onPress={() => router.push('/(tabs)/trips')}
            accessibilityRole="button"
            hitSlop={8}
          >
            <Text style={styles.viewAllText}>View all</Text>
          </Pressable>
        </View>

        {isLoading ? (
          <Card style={styles.loadingCard}>
            <ActivityIndicator color={RideTheme.colors.primary} />
            <Text style={styles.mutedText}>Loading recent rides...</Text>
          </Card>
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
          <Card variant="muted">
            <Text style={styles.mutedText}>
              No recent trips yet. Create or join a ride above to get started.
            </Text>
          </Card>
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
        <Ionicons name={iconName} size={22} color={RideTheme.colors.primary} />
      </View>

      <View style={styles.recentInfo}>
        <Text style={styles.recentTitle} numberOfLines={1}>
          {trip.name}
        </Text>
        <Text style={styles.recentDate}>
          {formatTripDate(trip.createdAt)}
        </Text>
      </View>

      <Text style={styles.recentMetric}>{rightMetric}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#0E291D',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  logoCurveLeft: {
    width: 4,
    height: 16,
    borderRadius: 2,
    backgroundColor: RideTheme.colors.accent,
    transform: [{ rotate: '18deg' }],
  },
  logoCurveRight: {
    width: 4,
    height: 12,
    borderRadius: 2,
    backgroundColor: '#D9F99D',
    transform: [{ rotate: '18deg' }, { translateY: 2 }],
  },
  brandText: {
    fontSize: 19,
    fontWeight: '900',
    color: RideTheme.colors.text,
    letterSpacing: -0.3,
  },
  avatarButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#1B4332',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#D9F99D',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  headlineBlock: {
    gap: 4,
  },
  headline: {
    fontSize: 26,
    fontWeight: '900',
    color: RideTheme.colors.text,
    letterSpacing: -0.5,
  },
  subheadline: {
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
  actionCard: {
    borderRadius: 20,
    padding: RideTheme.spacing.lg,
    gap: RideTheme.spacing.md,
  },
  actionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  limeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#84CC16',
  },
  createButton: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: '#0E291D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  joinButton: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: RideTheme.colors.surface,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinButtonText: {
    color: RideTheme.colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  buttonPressed: {
    opacity: 0.88,
  },
  section: {
    gap: RideTheme.spacing.sm + 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '700',
    color: RideTheme.colors.textSecondary,
  },
  loadingCard: {
    alignItems: 'center',
    gap: RideTheme.spacing.sm,
    paddingVertical: RideTheme.spacing.lg,
  },
  mutedText: {
    fontSize: 14,
    color: RideTheme.colors.textSecondary,
    lineHeight: 20,
  },
  recentList: {
    gap: RideTheme.spacing.sm + 2,
  },
  recentRow: {
    backgroundColor: RideTheme.colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    padding: RideTheme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: RideTheme.spacing.md,
    minHeight: 68,
  },
  recentIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EBF0EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentInfo: {
    flex: 1,
    gap: 2,
  },
  recentTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  recentDate: {
    fontSize: 13,
    color: RideTheme.colors.textMuted,
  },
  recentMetric: {
    fontSize: 14,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
});
