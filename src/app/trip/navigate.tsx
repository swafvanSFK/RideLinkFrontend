import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { StateBanner } from '@/components/ui/StateBanner';
import { useTripLocationSharing } from '@/features/location/useTripLocationSharing';
import { TurnByTurnView } from '@/features/map/navigation/TurnByTurnView';
import { useTrip, useTripRealtimeSync } from '@/features/trips/hooks';
import { useAppStore } from '@/stores/useAppStore';
import { RideTheme } from '@/theme/tokens';

export default function NavigateTripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const activeTripId = useAppStore((s) => s.activeTripId);
  const tripId = typeof id === 'string' && id ? id : activeTripId ?? '';

  const { data: trip, isLoading, error, refetch } = useTrip(tripId);
  useTripRealtimeSync(tripId);
  useTripLocationSharing(trip);

  if (isLoading && !trip) {
    return (
      <ScreenContainer>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={RideTheme.colors.primaryLight} />
          <Text style={styles.muted}>Starting navigation view...</Text>
        </View>
      </ScreenContainer>
    );
  }

  if (error || !trip) {
    return (
      <ScreenContainer>
        <StateBanner
          tone="danger"
          title="Unable to open navigation"
          message={error?.message ?? 'Trip not found.'}
          actionLabel="Retry"
          onAction={() => void refetch()}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer scroll={false}>
      <TurnByTurnView trip={trip} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: RideTheme.spacing.md,
    paddingTop: 80,
  },
  muted: {
    fontSize: 14,
    color: RideTheme.colors.textSecondary,
  },
});
