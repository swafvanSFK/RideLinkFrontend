import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useRef } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StateBanner } from '@/components/ui/StateBanner';
import { useAppStore } from '@/stores/useAppStore';
import { RideTheme } from '@/theme/tokens';
import type { LiveLocation, Trip, TripMember } from '@/types/ride';
import {
  formatLastSeen,
  getLocationHealth,
  INDIA_DEFAULT_REGION,
} from './indiaPresets';
import { PlannedRouteLayer } from './PlannedRouteLayer';

interface GroupMapViewProps {
  trip: Trip;
  onRefresh?: () => void;
}

export function GroupMapView({ trip }: GroupMapViewProps) {
  const mapRef = useRef<MapView | null>(null);
  const currentUserId = useAppStore((s) => s.profile.userId);
  const liveLocations = useAppStore((s) => s.liveLocations);
  const socketConnected = useAppStore((s) => s.socketConnected);
  const locationSharing = useAppStore((s) => s.locationSharing);

  const activeMembers = useMemo(
    () => trip.members.filter((m) => m.isActive),
    [trip.members],
  );

  const memberLocations = useMemo(() => {
    return activeMembers.map((member) => {
      const loc: LiveLocation | undefined =
        liveLocations[member.userId] ??
        trip.locations.find((l) => l.userId === member.userId);
      const health = getLocationHealth(loc?.updatedAt);
      return {
        member,
        location: loc ?? null,
        health,
      };
    });
  }, [activeMembers, liveLocations, trip.locations]);

  const initialRegion = useMemo(() => {
    const firstWithLoc = memberLocations.find((item) => item.location);
    if (firstWithLoc?.location) {
      return {
        latitude: firstWithLoc.location.latitude,
        longitude: firstWithLoc.location.longitude,
        latitudeDelta: 0.08,
        longitudeDelta: 0.08,
      };
    }
    if (trip.destinationLat !== null && trip.destinationLng !== null) {
      return {
        latitude: trip.destinationLat,
        longitude: trip.destinationLng,
        latitudeDelta: 0.12,
        longitudeDelta: 0.12,
      };
    }
    return INDIA_DEFAULT_REGION;
  }, [memberLocations, trip.destinationLat, trip.destinationLng]);

  const fitGroupOnMap = () => {
    const coords = memberLocations
      .filter((item) => item.location !== null)
      .map((item) => ({
        latitude: item.location!.latitude,
        longitude: item.location!.longitude,
      }));

    if (trip.plannedRoute) {
      coords.push(...trip.plannedRoute.coordinates);
    }

    if (coords.length > 0 && mapRef.current) {
      mapRef.current.fitToCoordinates(coords, {
        edgePadding: { top: 110, right: 60, bottom: 230, left: 60 },
        animated: true,
      });
    }
  };

  useEffect(() => {
    const timer = setTimeout(fitGroupOnMap, 500);
    return () => clearTimeout(timer);
    // Fit once when trip ID or route changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip.id, trip.plannedRoute?.updatedAt]);

  const routeSubtitleParts: string[] = [];
  if (trip.plannedRoute?.distanceKm) {
    routeSubtitleParts.push(`${Math.round(trip.plannedRoute.distanceKm)} km`);
  }
  if (trip.plannedRoute?.durationMinutes) {
    const mins = trip.plannedRoute.durationMinutes;
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    routeSubtitleParts.push(hrs > 0 ? `${hrs} hr ${rem} min` : `${rem} min`);
  }
  const routeSubtitle =
    routeSubtitleParts.length > 0 ? routeSubtitleParts.join(' · ') : trip.name;

  const statusPillLabel =
    trip.status === 'ACTIVE'
      ? 'Ride active'
      : trip.status === 'DRAFT'
        ? 'Lobby'
        : 'Trip ended';

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        initialRegion={initialRegion}
        showsUserLocation={locationSharing.permissionStatus === 'granted'}
        showsMyLocationButton={false}
      >
        <PlannedRouteLayer plannedRoute={trip.plannedRoute} />

        {memberLocations.map(({ member, location, health }) => {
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
              title={`${member.displayName}${isSelf ? ' (You)' : ''}`}
              description={`${isLead ? 'Lead Rider' : 'Member'} • ${formatLastSeen(location.updatedAt)}`}
            >
              <RiderMarkerPin member={member} isSelf={isSelf} health={health} />
            </Marker>
          );
        })}
      </MapView>

      {/* Floating Top Bar & Status Banners */}
      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topOverlay}>
        <View style={styles.topFloatingCard}>
          <Pressable
            onPress={() =>
              router.push({ pathname: '/trip/[id]', params: { id: trip.id } })
            }
            accessibilityRole="button"
            accessibilityLabel="Back to trip lobby"
            style={styles.backCircle}
          >
            <Ionicons name="arrow-back" size={18} color={RideTheme.colors.text} />
          </Pressable>

          <View style={styles.topCardText}>
            <Text style={styles.topTitle} numberOfLines={1}>
              {trip.destination}
            </Text>
            <Text style={styles.topSubtitle} numberOfLines={1}>
              {routeSubtitle}
            </Text>
          </View>

          <View
            style={[
              styles.statusPill,
              trip.status === 'ACTIVE'
                ? styles.statusPillActive
                : styles.statusPillMuted,
            ]}
          >
            <View
              style={[
                styles.statusDotInner,
                trip.status === 'ACTIVE' && styles.statusDotDark,
              ]}
            />
            <Text style={styles.statusPillText}>{statusPillLabel}</Text>
          </View>
        </View>

        {trip.status === 'ENDED' ? (
          <StateBanner
            tone="warning"
            title="Trip ended"
            message="Location sharing has stopped for everyone."
          />
        ) : null}

        {!socketConnected ? (
          <StateBanner
            tone="warning"
            title="Reconnecting to live trip..."
            message="Internet or real-time socket is temporarily unavailable."
          />
        ) : null}

        {locationSharing.permissionStatus === 'denied' ? (
          <StateBanner
            tone="danger"
            title="Location permission denied"
            message="Enable location access so your group can see you."
            actionLabel="Settings"
            onAction={() => void Linking.openSettings()}
          />
        ) : !locationSharing.gpsAvailable ? (
          <StateBanner
            tone="danger"
            title="GPS unavailable"
            message="Turn on device location services to share your GPS position."
          />
        ) : locationSharing.error ? (
          <StateBanner
            tone="warning"
            title="Location notice"
            message={locationSharing.error}
          />
        ) : null}
      </SafeAreaView>

      {/* Recenter / Fit Group Floating Button */}
      <Pressable
        onPress={fitGroupOnMap}
        accessibilityRole="button"
        accessibilityLabel="Fit all riders on map"
        style={styles.recenterButton}
      >
        <Ionicons name="locate-outline" size={22} color={RideTheme.colors.text} />
      </Pressable>

      {/* Bottom Ride Crew Sheet */}
      <View style={styles.bottomSheet}>
        <View style={styles.sheetHandle} />

        <View style={styles.sheetHeader}>
          <View>
            <Text style={styles.sheetTitle}>Ride Crew</Text>
            <Text style={styles.sheetSubtitle}>
              {activeMembers.length}{' '}
              {activeMembers.length === 1 ? 'rider' : 'riders'} on route
            </Text>
          </View>

          <View style={styles.sheetActions}>
            {trip.status === 'ACTIVE' ? (
              <Pressable
                onPress={() =>
                  router.push({ pathname: '/trip/navigate', params: { id: trip.id } })
                }
                accessibilityRole="button"
                style={styles.navigateButton}
              >
                <Ionicons name="navigate" size={14} color="#0E291D" />
                <Text style={styles.navigateText}>Navigate</Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={() =>
                router.push({ pathname: '/trip/crew', params: { id: trip.id } })
              }
              accessibilityRole="button"
              style={styles.viewCrewButton}
            >
              <Text style={styles.viewCrewText}>View Crew</Text>
            </Pressable>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.crewRow}
        >
          {memberLocations.map(({ member, location, health }) => {
            const isSelf = member.userId === currentUserId;
            const initials =
              member.displayName.trim().slice(0, 2).toUpperCase() || 'R';
            const firstName = member.displayName.trim().split(' ')[0] || 'Rider';
            const isOnline = health === 'online' && Boolean(location);

            return (
              <View key={member.id} style={styles.crewItem}>
                <View style={styles.avatarWrap}>
                  <View
                    style={[
                      styles.crewAvatar,
                      isOnline && styles.crewAvatarLive,
                    ]}
                  >
                    <Text style={styles.crewInitials}>{initials}</Text>
                  </View>
                  {isOnline ? <View style={styles.avatarLimeDot} /> : null}
                </View>

                <Text style={styles.crewName} numberOfLines={1}>
                  {firstName}
                  {isSelf ? ' (You)' : ''}
                </Text>

                <Text
                  style={[
                    styles.crewStatus,
                    isOnline && styles.crewStatusLive,
                  ]}
                  numberOfLines={1}
                >
                  {isOnline
                    ? 'Live'
                    : location
                      ? formatLastSeen(location.updatedAt)
                      : 'Waiting'}
                </Text>
              </View>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

function RiderMarkerPin({
  member,
  isSelf,
  health,
}: {
  member: TripMember;
  isSelf: boolean;
  health: 'online' | 'stale' | 'offline';
}) {
  const isLead = member.role === 'LEAD';
  const firstName = member.displayName.trim().split(' ')[0] || 'Rider';
  const vehicleIcon = member.vehicleType === 'CAR' ? 'car-outline' : 'bicycle-outline';

  return (
    <View style={styles.markerWrap}>
      {isSelf && !isLead ? (
        <View style={styles.youPill}>
          <Text style={styles.youPillText}>You</Text>
        </View>
      ) : (
        <View style={styles.namePill}>
          {isLead ? (
            <View style={styles.leadTag}>
              <Text style={styles.leadTagText}>LEAD</Text>
            </View>
          ) : null}
          <Text style={styles.namePillText} numberOfLines={1}>
            {firstName}
          </Text>
        </View>
      )}

      <View
        style={[
          styles.markerCircle,
          isLead
            ? styles.markerLead
            : isSelf
              ? styles.markerSelf
              : styles.markerMember,
          health === 'offline' && styles.markerOffline,
        ]}
      >
        <Ionicons
          name={isSelf && !isLead ? 'navigate' : vehicleIcon}
          size={16}
          color={isSelf && !isLead ? '#0E291D' : isLead ? '#FFFFFF' : '#0E291D'}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: RideTheme.spacing.md,
    right: RideTheme.spacing.md,
    gap: RideTheme.spacing.sm,
  },
  topFloatingCard: {
    marginTop: RideTheme.spacing.xs,
    backgroundColor: RideTheme.colors.surface,
    borderRadius: 24,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    ...RideTheme.shadow.card,
  },
  backCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#EBF0EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCardText: {
    flex: 1,
    gap: 1,
  },
  topTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  topSubtitle: {
    fontSize: 12,
    color: RideTheme.colors.textSecondary,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  statusPillActive: {
    backgroundColor: RideTheme.colors.accent,
  },
  statusPillMuted: {
    backgroundColor: RideTheme.colors.surfaceMuted,
  },
  statusDotInner: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: RideTheme.colors.textSecondary,
  },
  statusDotDark: {
    backgroundColor: '#0E291D',
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0E291D',
  },
  recenterButton: {
    position: 'absolute',
    right: RideTheme.spacing.md,
    bottom: 204,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: RideTheme.colors.surface,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    alignItems: 'center',
    justifyContent: 'center',
    ...RideTheme.shadow.card,
  },
  bottomSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: RideTheme.colors.background,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: RideTheme.spacing.lg,
    paddingTop: 10,
    paddingBottom: RideTheme.spacing.lg,
    borderTopWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    gap: RideTheme.spacing.md,
    ...RideTheme.shadow.card,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D5CFC0',
    alignSelf: 'center',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: RideTheme.colors.text,
  },
  sheetSubtitle: {
    fontSize: 13,
    color: RideTheme.colors.textSecondary,
  },
  sheetActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  navigateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: RideTheme.colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
  },
  navigateText: {
    color: '#0E291D',
    fontSize: 13,
    fontWeight: '800',
  },
  viewCrewButton: {
    backgroundColor: '#0E291D',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  viewCrewText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  crewRow: {
    gap: 18,
    paddingRight: RideTheme.spacing.md,
  },
  crewItem: {
    alignItems: 'center',
    gap: 4,
    minWidth: 60,
  },
  avatarWrap: {
    position: 'relative',
  },
  crewAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: RideTheme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: RideTheme.colors.surfaceBorder,
  },
  crewAvatarLive: {
    borderWidth: 2,
    borderColor: '#0E291D',
  },
  crewInitials: {
    fontSize: 15,
    fontWeight: '800',
    color: RideTheme.colors.primary,
  },
  avatarLimeDot: {
    position: 'absolute',
    top: 1,
    right: 1,
    width: 11,
    height: 11,
    borderRadius: 5.5,
    backgroundColor: '#84CC16',
    borderWidth: 1.5,
    borderColor: RideTheme.colors.background,
  },
  crewName: {
    fontSize: 13,
    fontWeight: '700',
    color: RideTheme.colors.text,
    maxWidth: 74,
  },
  crewStatus: {
    fontSize: 11,
    color: RideTheme.colors.textMuted,
    fontWeight: '600',
  },
  crewStatusLive: {
    color: '#65A30D',
  },
  markerWrap: {
    alignItems: 'center',
    gap: 4,
  },
  youPill: {
    backgroundColor: '#0E291D',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  youPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  namePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: RideTheme.colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    ...RideTheme.shadow.card,
  },
  leadTag: {
    backgroundColor: RideTheme.colors.accent,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
  },
  leadTagText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#0E291D',
  },
  namePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: RideTheme.colors.text,
    maxWidth: 90,
  },
  markerCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  markerLead: {
    backgroundColor: '#0E291D',
    borderColor: '#FFFFFF',
  },
  markerSelf: {
    backgroundColor: RideTheme.colors.accent,
    borderColor: '#0E291D',
  },
  markerMember: {
    backgroundColor: '#FFFFFF',
    borderColor: '#0E291D',
  },
  markerOffline: {
    opacity: 0.55,
  },
});
