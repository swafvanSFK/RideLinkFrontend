import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { StateBanner } from '@/components/ui/StateBanner';
import { useTripLocationSharing } from '@/features/location/useTripLocationSharing';
import {
  estimateDistanceKm,
  formatLastSeen,
  getLocationHealth,
  INDIA_DEFAULT_REGION,
} from '@/features/map/indiaPresets';
import { PlannedRouteLayer } from '@/features/map/PlannedRouteLayer';
import { useTrip, useTripRealtimeSync } from '@/features/trips/hooks';
import { useAppStore } from '@/stores/useAppStore';
import { RideTheme } from '@/theme/tokens';
import type { LiveLocation } from '@/types/ride';

type QuickStatusType = 'break' | 'wait' | 'sos';

export default function RideCrewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const activeTripId = useAppStore((s) => s.activeTripId);
  const currentUserId = useAppStore((s) => s.profile.userId);
  const liveLocations = useAppStore((s) => s.liveLocations);

  const tripId = typeof id === 'string' && id ? id : activeTripId ?? '';
  const { data: trip, isLoading, isRefetching, error, refetch } = useTrip(tripId);

  useTripRealtimeSync(tripId);
  useTripLocationSharing(trip);

  const [selectedQuickStatus, setSelectedQuickStatus] =
    useState<QuickStatusType | null>(null);

  const activeMembers = useMemo(
    () => trip?.members.filter((m) => m.isActive) ?? [],
    [trip?.members],
  );

  const leadLocation: LiveLocation | null = useMemo(() => {
    if (!trip) {
      return null;
    }
    return (
      liveLocations[trip.leadUserId] ??
      trip.locations.find((l) => l.userId === trip.leadUserId) ??
      null
    );
  }, [trip, liveLocations]);

  const crewRows = useMemo(() => {
    return activeMembers.map((member) => {
      const loc: LiveLocation | undefined =
        liveLocations[member.userId] ??
        trip?.locations.find((l) => l.userId === member.userId);
      const health = getLocationHealth(loc?.updatedAt);

      let distanceLabel = 'Waiting for GPS';
      if (member.role === 'LEAD') {
        distanceLabel = '0 m · Leading pack';
      } else if (loc && leadLocation) {
        const km = estimateDistanceKm(
          { latitude: loc.latitude, longitude: loc.longitude },
          { latitude: leadLocation.latitude, longitude: leadLocation.longitude },
        );
        distanceLabel =
          km < 1
            ? `${Math.round(km * 1000)} m from lead`
            : `${km.toFixed(1)} km from lead`;
      }

      const isStopped =
        health === 'online' &&
        loc?.speed !== null &&
        loc?.speed !== undefined &&
        loc.speed < 0.5;

      return {
        member,
        location: loc ?? null,
        health,
        isStopped,
        distanceLabel,
      };
    });
  }, [activeMembers, liveLocations, trip?.locations, leadLocation]);

  if (isLoading && !trip) {
    return (
      <ScreenContainer>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={RideTheme.colors.primaryLight} />
          <Text style={styles.mutedText}>Loading ride crew...</Text>
        </View>
      </ScreenContainer>
    );
  }

  if (error || !trip) {
    return (
      <ScreenContainer>
        <StateBanner
          tone="danger"
          title="Could not load crew"
          message={error?.message ?? 'Trip not found.'}
          actionLabel="Retry"
          onAction={() => void refetch()}
        />
      </ScreenContainer>
    );
  }

  const hasAnyCoords =
    crewRows.some((r) => r.location !== null) ||
    (trip.destinationLat !== null && trip.destinationLng !== null);

  const previewRegion = leadLocation
    ? {
        latitude: leadLocation.latitude,
        longitude: leadLocation.longitude,
        latitudeDelta: 0.08,
        longitudeDelta: 0.08,
      }
    : trip.destinationLat !== null && trip.destinationLng !== null
      ? {
          latitude: trip.destinationLat,
          longitude: trip.destinationLng,
          latitudeDelta: 0.12,
          longitudeDelta: 0.12,
        }
      : INDIA_DEFAULT_REGION;

  const statusPillLabel =
    trip.status === 'ACTIVE'
      ? 'Ride active'
      : trip.status === 'DRAFT'
        ? 'Lobby'
        : 'Trip ended';

  return (
    <ScreenContainer
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
      contentStyle={styles.container}
    >
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.topLeft}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={20} color={RideTheme.colors.text} />
          </Pressable>
          <Text style={styles.topTitle}>Ride Crew</Text>
        </View>

        <View
          style={[
            styles.statusPill,
            trip.status === 'ACTIVE'
              ? styles.statusPillActive
              : styles.statusPillMuted,
          ]}
        >
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>{statusPillLabel}</Text>
        </View>
      </View>

      {/* Mini Route Map */}
      <Pressable
        onPress={() => router.push('/(tabs)/map')}
        accessibilityRole="button"
        accessibilityLabel="Open full map"
        style={styles.miniMapCard}
      >
        {hasAnyCoords ? (
          <MapView
            style={styles.miniMap}
            provider={PROVIDER_DEFAULT}
            pointerEvents="none"
            region={previewRegion}
          >
            <PlannedRouteLayer plannedRoute={trip.plannedRoute} />
            {crewRows.map(({ member, location }) => {
              if (!location) {
                return null;
              }
              const isLead = member.role === 'LEAD';
              const isSelf = member.userId === currentUserId;
              return (
                <Marker
                  key={member.userId}
                  coordinate={{
                    latitude: location.latitude,
                    longitude: location.longitude,
                  }}
                >
                  <View
                    style={[
                      styles.miniDot,
                      isLead
                        ? styles.miniDotLead
                        : isSelf
                          ? styles.miniDotSelf
                          : styles.miniDotMember,
                    ]}
                  />
                </Marker>
              );
            })}
          </MapView>
        ) : (
          <Image
            source={require('@/assets/images/route-preview-bg.jpg')}
            style={styles.miniMap}
            contentFit="cover"
          />
        )}
      </Pressable>

      {/* Rider Cards */}
      <View style={styles.cardsList}>
        {crewRows.map(({ member, location, health, isStopped, distanceLabel }) => {
          const isLead = member.role === 'LEAD';
          const isSelf = member.userId === currentUserId;
          const initials =
            member.displayName.trim().slice(0, 2).toUpperCase() || 'R';

          return (
            <View
              key={member.id}
              style={[styles.riderCard, isLead && styles.riderCardLead]}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>

              <View style={styles.riderInfo}>
                <View style={styles.nameRow}>
                  <Text style={styles.riderName} numberOfLines={1}>
                    {member.displayName}
                    {isSelf ? ' (You)' : ''}
                  </Text>
                  {isLead ? (
                    <View style={styles.leadBadge}>
                      <Text style={styles.leadBadgeText}>Lead</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.distanceText}>{distanceLabel}</Text>
              </View>

              {health === 'online' && !isStopped ? (
                <View style={styles.livePill}>
                  <View style={styles.liveDot} />
                  <Text style={styles.livePillText}>Live</Text>
                </View>
              ) : isStopped ? (
                <View style={styles.mutedPill}>
                  <Ionicons
                    name="pause-circle-outline"
                    size={14}
                    color={RideTheme.colors.textSecondary}
                  />
                  <Text style={styles.mutedPillText}>Stopped</Text>
                </View>
              ) : (
                <View style={styles.mutedPill}>
                  <Ionicons
                    name="time-outline"
                    size={14}
                    color={RideTheme.colors.textSecondary}
                  />
                  <Text style={styles.mutedPillText}>
                    {location ? `Last seen ${formatLastSeen(location.updatedAt)}` : 'Offline'}
                  </Text>
                </View>
              )}
            </View>
          );
        })}
      </View>

      {selectedQuickStatus ? (
        <StateBanner
          tone={selectedQuickStatus === 'sos' ? 'danger' : 'info'}
          title={
            selectedQuickStatus === 'break'
              ? 'Status set: Taking a break'
              : selectedQuickStatus === 'wait'
                ? 'Status set: Wait for me'
                : 'SOS alert highlighted'
          }
          message="Your local status is selected. Share directly with your lead if you need to pull over."
        />
      ) : null}

      {/* Quick Status */}
      <View style={styles.quickSection}>
        <Text style={styles.quickTitle}>Quick status</Text>
        <View style={styles.quickRow}>
          <Pressable
            onPress={() => setSelectedQuickStatus('break')}
            accessibilityRole="button"
            style={[
              styles.quickCard,
              selectedQuickStatus === 'break' && styles.quickCardSelected,
            ]}
          >
            <Ionicons name="cafe-outline" size={20} color={RideTheme.colors.text} />
            <Text style={styles.quickLabel}>Taking a break</Text>
          </Pressable>

          <Pressable
            onPress={() => setSelectedQuickStatus('wait')}
            accessibilityRole="button"
            style={[
              styles.quickCard,
              selectedQuickStatus === 'wait' && styles.quickCardSelected,
            ]}
          >
            <Ionicons
              name="hand-left-outline"
              size={20}
              color={RideTheme.colors.text}
            />
            <Text style={styles.quickLabel}>Wait for me</Text>
          </Pressable>

          <Pressable
            onPress={() => setSelectedQuickStatus('sos')}
            accessibilityRole="button"
            style={[
              styles.quickCard,
              styles.sosCard,
              selectedQuickStatus === 'sos' && styles.sosCardSelected,
            ]}
          >
            <Text style={styles.sosBadge}>SOS</Text>
            <Text style={styles.sosLabel}>Need help</Text>
          </Pressable>
        </View>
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
  topLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
  topTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: RideTheme.colors.text,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  statusPillActive: {
    backgroundColor: RideTheme.colors.accent,
  },
  statusPillMuted: {
    backgroundColor: RideTheme.colors.surfaceMuted,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#0E291D',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0E291D',
  },
  miniMapCard: {
    height: 144,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    backgroundColor: '#EBF0EC',
  },
  miniMap: {
    width: '100%',
    height: '100%',
  },
  miniDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  miniDotLead: {
    backgroundColor: '#0E291D',
  },
  miniDotSelf: {
    backgroundColor: RideTheme.colors.accent,
  },
  miniDotMember: {
    backgroundColor: RideTheme.colors.primaryLight,
  },
  cardsList: {
    gap: RideTheme.spacing.sm + 2,
  },
  riderCard: {
    backgroundColor: RideTheme.colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    paddingHorizontal: RideTheme.spacing.md,
    paddingVertical: RideTheme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: RideTheme.spacing.md,
  },
  riderCardLead: {
    borderWidth: 1.5,
    borderColor: '#0E291D',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: RideTheme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '800',
    color: RideTheme.colors.primary,
  },
  riderInfo: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  riderName: {
    fontSize: 15,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  leadBadge: {
    backgroundColor: RideTheme.colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  leadBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0E291D',
  },
  distanceText: {
    fontSize: 13,
    color: RideTheme.colors.textSecondary,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E8EEEA',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#65A30D',
  },
  livePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: RideTheme.colors.primary,
  },
  mutedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: RideTheme.colors.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  mutedPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: RideTheme.colors.textSecondary,
  },
  quickSection: {
    gap: RideTheme.spacing.sm + 2,
    marginTop: RideTheme.spacing.xs,
  },
  quickTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  quickRow: {
    flexDirection: 'row',
    gap: RideTheme.spacing.sm,
  },
  quickCard: {
    flex: 1,
    backgroundColor: RideTheme.colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 68,
  },
  quickCardSelected: {
    borderWidth: 2,
    borderColor: '#0E291D',
  },
  quickLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: RideTheme.colors.text,
    textAlign: 'center',
  },
  sosCard: {
    backgroundColor: RideTheme.colors.dangerSoft,
    borderColor: '#FCA5A5',
  },
  sosCardSelected: {
    borderWidth: 2,
    borderColor: RideTheme.colors.danger,
  },
  sosBadge: {
    fontSize: 14,
    fontWeight: '900',
    color: RideTheme.colors.danger,
    letterSpacing: 0.5,
  },
  sosLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: RideTheme.colors.danger,
    textAlign: 'center',
  },
});
