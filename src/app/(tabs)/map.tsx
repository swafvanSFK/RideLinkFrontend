import { router } from 'expo-router';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StateBanner } from '@/components/ui/StateBanner';
import { useTripLocationSharing } from '@/features/location/useTripLocationSharing';
import { GroupMapView } from '@/features/map/GroupMapView';
import { useTrip, useTripRealtimeSync } from '@/features/trips/hooks';
import { useAppStore } from '@/stores/useAppStore';
import { RideTheme } from '@/theme/tokens';

export default function LiveMapTabScreen() {
  const activeTripId = useAppStore((s) => s.activeTripId);
  const { data: trip, isLoading, error, refetch } = useTrip(activeTripId);

  useTripRealtimeSync(activeTripId);
  useTripLocationSharing(trip);

  if (!activeTripId) {
    return (
      <ScreenContainer>
        <Card style={styles.emptyCard}>
          <Text style={styles.title}>No Active Trip Selected</Text>
          <Text style={styles.subtitle}>
            Create a trip or join one using an invite code to see your group on the live map.
          </Text>
          <View style={styles.actions}>
            <Button
              title="Create Trip"
              onPress={() => router.push('/trip/create')}
              style={styles.flexBtn}
            />
            <Button
              title="Join Trip"
              variant="accent"
              onPress={() => router.push('/trip/join')}
              style={styles.flexBtn}
            />
          </View>
        </Card>
      </ScreenContainer>
    );
  }

  if (isLoading && !trip) {
    return (
      <ScreenContainer>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={RideTheme.colors.primaryLight} />
          <Text style={styles.subtitle}>Loading group map...</Text>
        </View>
      </ScreenContainer>
    );
  }

  if (error || !trip) {
    return (
      <ScreenContainer>
        <StateBanner
          tone="danger"
          title="Unable to load trip map"
          message={error?.message ?? 'Trip could not be found.'}
          actionLabel="Retry"
          onAction={() => void refetch()}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer scroll={false}>
      <GroupMapView trip={trip} onRefresh={() => void refetch()} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  emptyCard: {
    gap: RideTheme.spacing.md,
    marginTop: RideTheme.spacing.xl,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: RideTheme.spacing.md,
    paddingTop: 80,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: RideTheme.colors.textSecondary,
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    gap: RideTheme.spacing.md,
  },
  flexBtn: {
    flex: 1,
  },
});
