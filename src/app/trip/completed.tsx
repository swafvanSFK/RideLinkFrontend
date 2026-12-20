import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { StateBanner } from '@/components/ui/StateBanner';
import { useTrip } from '@/features/trips/hooks';
import { useAppStore } from '@/stores/useAppStore';
import { RideTheme } from '@/theme/tokens';
import type { Trip } from '@/types/ride';

function formatElapsedDuration(trip: Trip): string {
  if (trip.startedAt && trip.endedAt) {
    const diffMs = Math.max(
      0,
      new Date(trip.endedAt).getTime() - new Date(trip.startedAt).getTime(),
    );
    const totalMins = Math.max(1, Math.round(diffMs / 60_000));
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  }
  if (trip.plannedRoute?.durationMinutes) {
    const totalMins = trip.plannedRoute.durationMinutes;
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  }
  return '—';
}

export default function RideCompletedScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const activeTripId = useAppStore((s) => s.activeTripId);
  const setActiveTripId = useAppStore((s) => s.setActiveTripId);
  const tripId = typeof id === 'string' && id ? id : activeTripId ?? '';

  const { data: trip, isLoading, error, refetch } = useTrip(tripId);

  const handleDone = async () => {
    await setActiveTripId(null);
    router.replace('/(tabs)/index');
  };

  const handleViewSummary = () => {
    if (trip) {
      router.replace({ pathname: '/trip/[id]', params: { id: trip.id } });
    } else {
      router.replace('/(tabs)/trips');
    }
  };

  if (isLoading && !trip) {
    return (
      <ScreenContainer>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={RideTheme.colors.primaryLight} />
          <Text style={styles.mutedText}>Loading ride summary...</Text>
        </View>
      </ScreenContainer>
    );
  }

  if (error || !trip) {
    return (
      <ScreenContainer>
        <StateBanner
          tone="danger"
          title="Could not load summary"
          message={error?.message ?? 'Trip not found.'}
          actionLabel="Retry"
          onAction={() => void refetch()}
        />
      </ScreenContainer>
    );
  }

  const distanceText = trip.plannedRoute?.distanceKm
    ? `${Math.round(trip.plannedRoute.distanceKm)} km`
    : '—';
  const durationText = formatElapsedDuration(trip);
  const ridersCount = trip.members.length;

  return (
    <ScreenContainer contentStyle={styles.container}>
      {/* Hero Banner with Overlapping Checkmark */}
      <View style={styles.heroWrap}>
        <View style={styles.heroCard}>
          <Image
            source={require('@/assets/images/lobby-banner.jpg')}
            style={styles.heroImage}
            contentFit="cover"
          />
          <View style={styles.arrivedPill}>
            <Ionicons name="checkmark-circle" size={14} color="#0E291D" />
            <Text style={styles.arrivedText}>Arrived</Text>
          </View>
        </View>

        <View style={styles.checkOuter}>
          <View style={styles.checkInner}>
            <Ionicons name="checkmark" size={24} color="#0E291D" />
          </View>
        </View>
      </View>

      {/* Title Block */}
      <View style={styles.titleBlock}>
        <View style={styles.tripNameRow}>
          <View style={styles.limeDot} />
          <Text style={styles.tripNameText} numberOfLines={1}>
            {trip.name}
          </Text>
          <View style={styles.limeDot} />
        </View>

        <Text style={styles.title}>Ride Completed</Text>
        <Text style={styles.subtitle}>Your crew reached the destination.</Text>
      </View>

      {/* Summary Card */}
      <View style={styles.summaryCard}>
        <View style={styles.destRow}>
          <View style={styles.destIconCircle}>
            <Ionicons name="location" size={20} color="#0E291D" />
          </View>
          <View style={styles.destText}>
            <Text style={styles.destLabel}>Destination</Text>
            <Text style={styles.destValue} numberOfLines={1}>
              {trip.destination}
            </Text>
          </View>
          <View style={styles.limeDot} />
        </View>

        <View style={styles.divider} />

        <View style={styles.metricsRow}>
          <View style={styles.metricBox}>
            <Text style={styles.metricValue}>{distanceText}</Text>
            <Text style={styles.metricLabel}>Distance</Text>
          </View>
          <View style={styles.metricBox}>
            <Text style={styles.metricValue}>{durationText}</Text>
            <Text style={styles.metricLabel}>Duration</Text>
          </View>
          <View style={styles.metricBox}>
            <Text style={styles.metricValue}>
              {ridersCount} {ridersCount === 1 ? 'Rider' : 'Riders'}
            </Text>
            <Text style={styles.metricLabel}>Crew</Text>
          </View>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <Pressable
          onPress={() => void handleDone()}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.buttonPressed,
          ]}
        >
          <Text style={styles.primaryButtonText}>Done</Text>
        </Pressable>

        <Pressable
          onPress={handleViewSummary}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.secondaryButton,
            pressed && styles.buttonPressed,
          ]}
        >
          <Text style={styles.secondaryButtonText}>View Trip Summary</Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: RideTheme.spacing.lg,
    paddingTop: RideTheme.spacing.lg,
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
  heroWrap: {
    alignItems: 'center',
    marginBottom: 14,
  },
  heroCard: {
    width: '100%',
    height: 220,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#0E291D',
    position: 'relative',
    ...RideTheme.shadow.card,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  arrivedPill: {
    position: 'absolute',
    top: 14,
    left: 14,
    backgroundColor: RideTheme.colors.accent,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  arrivedText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0E291D',
  },
  checkOuter: {
    position: 'absolute',
    bottom: -24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: RideTheme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    ...RideTheme.shadow.card,
  },
  checkInner: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: RideTheme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    alignItems: 'center',
    gap: 6,
  },
  tripNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  limeDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#84CC16',
  },
  tripNameText: {
    fontSize: 13,
    fontWeight: '700',
    color: RideTheme.colors.primary,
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
  summaryCard: {
    backgroundColor: RideTheme.colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    padding: RideTheme.spacing.md + 2,
    gap: RideTheme.spacing.md,
    ...RideTheme.shadow.card,
  },
  destRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  destIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: RideTheme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  destText: {
    flex: 1,
    gap: 2,
  },
  destLabel: {
    fontSize: 12,
    color: RideTheme.colors.textSecondary,
    fontWeight: '600',
  },
  destValue: {
    fontSize: 16,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  divider: {
    height: 1,
    backgroundColor: '#DFECE0',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: RideTheme.spacing.sm,
  },
  metricBox: {
    flex: 1,
    backgroundColor: RideTheme.colors.background,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 2,
  },
  metricValue: {
    fontSize: 16,
    fontWeight: '900',
    color: RideTheme.colors.text,
  },
  metricLabel: {
    fontSize: 12,
    color: RideTheme.colors.textSecondary,
    fontWeight: '600',
  },
  actions: {
    gap: RideTheme.spacing.sm + 2,
    marginTop: RideTheme.spacing.sm,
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
  buttonPressed: {
    opacity: 0.9,
  },
});
