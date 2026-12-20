import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppBackground } from '@/components/layout/AppBackground';
import { Card } from '@/components/ui/Card';
import { StateBanner } from '@/components/ui/StateBanner';
import { useUserTrips } from '@/features/trips/hooks';
import { useAppStore } from '@/stores/useAppStore';
import { RideTheme } from '@/theme/tokens';
import type { Trip } from '@/types/ride';

type TripsFilter = 'upcoming' | 'completed';

function formatTripDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatTripSubtitle(trip: Trip): string {
  const parts: string[] = [];
  if (trip.plannedRoute?.distanceKm) {
    parts.push(`${Math.round(trip.plannedRoute.distanceKm)} km`);
  }
  if (trip.plannedRoute?.durationMinutes) {
    const mins = trip.plannedRoute.durationMinutes;
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    parts.push(hrs > 0 ? `${hrs}h ${rem}m` : `${rem}m`);
  }
  if (parts.length === 0) {
    parts.push(trip.destination);
  }
  const activeCount = trip.members.filter((m) => m.isActive).length;
  parts.push(`${activeCount} ${activeCount === 1 ? 'rider' : 'riders'}`);
  return parts.join(' · ');
}

export default function TripsTabScreen() {
  const setActiveTripId = useAppStore((s) => s.setActiveTripId);
  const { data: trips, isLoading, error, refetch } = useUserTrips();
  const [filter, setFilter] = useState<TripsFilter>('upcoming');

  const filteredTrips = useMemo(() => {
    const list = trips ?? [];
    if (filter === 'upcoming') {
      return list.filter((t) => t.status === 'ACTIVE' || t.status === 'DRAFT');
    }
    return list.filter((t) => t.status === 'ENDED');
  }, [trips, filter]);

  const openTrip = async (tripId: string) => {
    await setActiveTripId(tripId);
    router.push({ pathname: '/trip/[id]', params: { id: tripId } });
  };

  return (
    <View style={styles.root}>
      <AppBackground />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>My Trips</Text>

        {/* Segmented Control */}
        <View style={styles.segmentContainer}>
          <Pressable
            onPress={() => setFilter('upcoming')}
            accessibilityRole="button"
            style={[
              styles.segmentTab,
              filter === 'upcoming' && styles.segmentTabActive,
            ]}
          >
            <Text
              style={[
                styles.segmentLabel,
                filter === 'upcoming' && styles.segmentLabelActive,
              ]}
            >
              Upcoming
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setFilter('completed')}
            accessibilityRole="button"
            style={[
              styles.segmentTab,
              filter === 'completed' && styles.segmentTabActive,
            ]}
          >
            <Text
              style={[
                styles.segmentLabel,
                filter === 'completed' && styles.segmentLabelActive,
              ]}
            >
              Completed
            </Text>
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

        {isLoading ? (
          <Card style={styles.centerCard}>
            <ActivityIndicator color={RideTheme.colors.primaryLight} />
            <Text style={styles.mutedText}>Loading your trips...</Text>
          </Card>
        ) : filteredTrips.length > 0 ? (
          <View style={styles.cardsList}>
            {filteredTrips.map((trip, index) => (
              <TripFeatureCard
                key={trip.id}
                trip={trip}
                useAltBanner={index % 2 === 1}
                onPress={() => void openTrip(trip.id)}
              />
            ))}
          </View>
        ) : (
          <Card variant="muted" style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              {filter === 'upcoming' ? 'No upcoming trips' : 'No completed trips'}
            </Text>
            <Text style={styles.mutedText}>
              {filter === 'upcoming'
                ? 'Tap the + button below to plan a new group ride.'
                : 'Finished rides will appear here once the lead ends a trip.'}
            </Text>
          </Card>
        )}
      </ScrollView>

      {/* Floating + Create Trip Button */}
      <Pressable
        onPress={() => router.push('/trip/create')}
        accessibilityRole="button"
        accessibilityLabel="Create new trip"
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </Pressable>
      </SafeAreaView>
    </View>
  );
}

function TripFeatureCard({
  trip,
  useAltBanner,
  onPress,
}: {
  trip: Trip;
  useAltBanner: boolean;
  onPress: () => void;
}) {
  const isLive = trip.status === 'ACTIVE';
  const vehicleIcon = trip.vehicleType === 'CAR' ? 'car-outline' : 'bicycle-outline';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.tripCard, pressed && styles.cardPressed]}
    >
      <View style={styles.cardImageWrap}>
        <Image
          source={
            useAltBanner
              ? require('@/assets/images/home-hero-cartoon.jpg')
              : require('@/assets/images/lobby-banner.jpg')
          }
          style={styles.cardImage}
          contentFit="cover"
        />

        <View
          style={[
            styles.datePill,
            isLive ? styles.datePillLive : styles.datePillDefault,
          ]}
        >
          {isLive ? <View style={styles.liveDot} /> : null}
          <Text
            style={[
              styles.datePillText,
              isLive && styles.datePillTextLive,
            ]}
          >
            {formatTripDate(trip.startedAt ?? trip.createdAt)}
          </Text>
        </View>
      </View>

      <View style={styles.cardBody}>
        <View style={styles.cardTextBlock}>
          <View style={styles.cardTitleRow}>
            <Ionicons name={vehicleIcon} size={18} color={RideTheme.colors.text} />
            <Text style={styles.cardTitle} numberOfLines={1}>
              {trip.name}
            </Text>
          </View>
          <Text style={styles.cardSubtitle} numberOfLines={1}>
            {formatTripSubtitle(trip)}
          </Text>
        </View>

        <View style={styles.chevronCircle}>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={RideTheme.colors.textSecondary}
          />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: RideTheme.colors.background,
  },
  safe: {
    flex: 1,
    backgroundColor: 'transparent',
    position: 'relative',
  },
  scrollContent: {
    padding: RideTheme.spacing.lg,
    gap: RideTheme.spacing.lg,
    paddingBottom: 176,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: RideTheme.colors.text,
    letterSpacing: -0.5,
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(234, 244, 231, 0.85)',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    padding: 4,
  },
  segmentTab: {
    flex: 1,
    minHeight: 42,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentTabActive: {
    backgroundColor: '#0E291D',
  },
  segmentLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: RideTheme.colors.textSecondary,
  },
  segmentLabelActive: {
    color: '#FFFFFF',
  },
  cardsList: {
    gap: RideTheme.spacing.lg,
  },
  tripCard: {
    backgroundColor: RideTheme.colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    overflow: 'hidden',
    ...RideTheme.shadow.card,
  },
  cardPressed: {
    opacity: 0.92,
  },
  cardImageWrap: {
    height: 152,
    width: '100%',
    position: 'relative',
    backgroundColor: '#0E291D',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  datePill: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  datePillLive: {
    backgroundColor: RideTheme.colors.accent,
  },
  datePillDefault: {
    backgroundColor: RideTheme.colors.surface,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#0E291D',
  },
  datePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: RideTheme.colors.text,
  },
  datePillTextLive: {
    color: '#0E291D',
    fontWeight: '800',
  },
  cardBody: {
    padding: RideTheme.spacing.md + 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: RideTheme.spacing.md,
  },
  cardTextBlock: {
    flex: 1,
    gap: 4,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  cardTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  cardSubtitle: {
    fontSize: 13,
    color: RideTheme.colors.textSecondary,
  },
  chevronCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: RideTheme.colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerCard: {
    alignItems: 'center',
    gap: RideTheme.spacing.sm,
    paddingVertical: RideTheme.spacing.xl,
  },
  emptyCard: {
    gap: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  mutedText: {
    fontSize: 14,
    color: RideTheme.colors.textSecondary,
    lineHeight: 20,
  },
  fab: {
    position: 'absolute',
    right: RideTheme.spacing.lg,
    bottom: 108,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: RideTheme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...RideTheme.shadow.floating,
  },
  fabPressed: {
    opacity: 0.9,
  },
});
