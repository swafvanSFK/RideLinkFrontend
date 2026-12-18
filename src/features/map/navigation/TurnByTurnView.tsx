import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import { estimateDistanceKm, INDIA_DEFAULT_REGION } from '@/features/map/indiaPresets';
import { PlannedRouteLayer } from '@/features/map/PlannedRouteLayer';
import { getTurnByTurnStatus } from '@/features/map/navigation/navigationAdapter';
import { useAppStore } from '@/stores/useAppStore';
import { RideTheme } from '@/theme/tokens';
import type { LiveLocation, Trip, TripMember } from '@/types/ride';

interface TurnByTurnViewProps {
  trip: Trip;
}

export function TurnByTurnView({ trip }: TurnByTurnViewProps) {
  const mapRef = useRef<MapView | null>(null);
  const currentUserId = useAppStore((s) => s.profile.userId);
  const liveLocations = useAppStore((s) => s.liveLocations);
  const socketConnected = useAppStore((s) => s.socketConnected);
  const locationSharing = useAppStore((s) => s.locationSharing);

  const navStatus = getTurnByTurnStatus();

  const activeMembers = useMemo(
    () => trip.members.filter((m) => m.isActive),
    [trip.members],
  );

  const memberLocations = useMemo(() => {
    return activeMembers.map((member) => {
      const loc: LiveLocation | undefined =
        liveLocations[member.userId] ??
        trip.locations.find((l) => l.userId === member.userId);
      return { member, location: loc ?? null };
    });
  }, [activeMembers, liveLocations, trip.locations]);

  const selfLocation = liveLocations[currentUserId] ?? null;

  const destinationLat =
    trip.plannedRoute?.destinationLat ?? trip.destinationLat ?? null;
  const destinationLng =
    trip.plannedRoute?.destinationLng ?? trip.destinationLng ?? null;

  const remainingKm =
    selfLocation && destinationLat !== null && destinationLng !== null
      ? estimateDistanceKm(
          { latitude: selfLocation.latitude, longitude: selfLocation.longitude },
          { latitude: destinationLat, longitude: destinationLng },
        )
      : trip.plannedRoute?.distanceKm ?? null;

  const remainingMinutes =
    remainingKm !== null
      ? Math.max(1, Math.round((remainingKm / 45) * 60))
      : trip.plannedRoute?.durationMinutes ?? null;

  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const arrivalText = useMemo(() => {
    if (remainingMinutes === null) {
      return 'ETA pending GPS';
    }
    const eta = new Date(nowMs + remainingMinutes * 60_000);
    return `Arrival ${eta.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
  }, [nowMs, remainingMinutes]);

  const initialRegion = useMemo(() => {
    if (selfLocation) {
      return {
        latitude: selfLocation.latitude,
        longitude: selfLocation.longitude,
        latitudeDelta: 0.025,
        longitudeDelta: 0.025,
      };
    }
    if (destinationLat !== null && destinationLng !== null) {
      return {
        latitude: destinationLat,
        longitude: destinationLng,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      };
    }
    return INDIA_DEFAULT_REGION;
  }, [selfLocation, destinationLat, destinationLng]);

  useEffect(() => {
    if (!selfLocation || !mapRef.current) {
      return;
    }
    mapRef.current.animateCamera(
      {
        center: {
          latitude: selfLocation.latitude,
          longitude: selfLocation.longitude,
        },
        heading: selfLocation.heading ?? 0,
        pitch: 40,
        zoom: 15,
      },
      { duration: 600 },
    );
  }, [selfLocation]);

  const bannerHeadline =
    remainingKm !== null
      ? `${remainingKm} km to ${trip.destination}`
      : `Head to ${trip.destination}`;

  const bannerSubline = navStatus.isAvailableInCurrentBinary
    ? trip.destination
    : 'Follow shared route • Turn guidance needs dev build';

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

        {memberLocations.map(({ member, location }) => {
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
              <NavRiderMarker member={member} isSelf={isSelf} isLead={isLead} />
            </Marker>
          );
        })}
      </MapView>

      {/* Top Maneuver / Route Banner */}
      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topOverlay}>
        <View style={styles.maneuverCard}>
          <View style={styles.maneuverIconBox}>
            <Ionicons
              name="return-up-forward"
              size={26}
              color={RideTheme.colors.accent}
            />
          </View>
          <View style={styles.maneuverText}>
            <Text style={styles.maneuverTitle} numberOfLines={1}>
              {bannerHeadline}
            </Text>
            <Text style={styles.maneuverSubtitle} numberOfLines={1}>
              {bannerSubline}
            </Text>
          </View>
        </View>
      </SafeAreaView>

      {/* Bottom ETA & End Navigation Sheet */}
      <SafeAreaView edges={['bottom']} style={styles.bottomSheet}>
        <View style={styles.etaRow}>
          <View style={styles.etaLeft}>
            <Text style={styles.etaDuration}>
              {remainingMinutes !== null ? `${remainingMinutes} min` : '-- min'}
            </Text>
            <Text style={styles.etaDistance}>
              {remainingKm !== null ? `${remainingKm} km` : 'Waiting for GPS'}
            </Text>
          </View>

          <View style={styles.etaRight}>
            <Text style={styles.arrivalText}>{arrivalText}</Text>
            <Text style={styles.crewSyncText}>
              {socketConnected ? 'On route with crew' : 'Reconnecting...'}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.endButton,
            pressed && styles.endButtonPressed,
          ]}
        >
          <Text style={styles.endButtonText}>End Navigation</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

function NavRiderMarker({
  member,
  isSelf,
  isLead,
}: {
  member: TripMember;
  isSelf: boolean;
  isLead: boolean;
}) {
  const vehicleIcon = member.vehicleType === 'CAR' ? 'car-outline' : 'bicycle-outline';

  return (
    <View style={styles.markerWrap}>
      {isLead ? (
        <View style={styles.leadPill}>
          <Text style={styles.leadPillText}>LEAD</Text>
        </View>
      ) : null}

      <View
        style={[
          styles.markerCircle,
          isSelf
            ? styles.markerSelf
            : isLead
              ? styles.markerLead
              : styles.markerMember,
        ]}
      >
        <Ionicons
          name={isSelf ? 'navigate' : vehicleIcon}
          size={isSelf ? 18 : 15}
          color={isSelf ? '#0E291D' : isLead ? '#FFFFFF' : '#0E291D'}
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
  },
  maneuverCard: {
    marginTop: RideTheme.spacing.sm,
    backgroundColor: '#0E291D',
    borderRadius: 20,
    padding: RideTheme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: RideTheme.spacing.md,
    ...RideTheme.shadow.card,
  },
  maneuverIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#1B4332',
    alignItems: 'center',
    justifyContent: 'center',
  },
  maneuverText: {
    flex: 1,
    gap: 2,
  },
  maneuverTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  maneuverSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: RideTheme.colors.accent,
  },
  bottomSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: RideTheme.colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: RideTheme.spacing.lg,
    paddingTop: RideTheme.spacing.lg,
    paddingBottom: RideTheme.spacing.md,
    borderTopWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    gap: RideTheme.spacing.md,
    ...RideTheme.shadow.card,
  },
  etaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  etaLeft: {
    gap: 2,
  },
  etaDuration: {
    fontSize: 22,
    fontWeight: '900',
    color: RideTheme.colors.text,
  },
  etaDistance: {
    fontSize: 14,
    color: RideTheme.colors.textSecondary,
    fontWeight: '600',
  },
  etaRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  arrivalText: {
    fontSize: 15,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  crewSyncText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#65A30D',
  },
  endButton: {
    minHeight: 50,
    borderRadius: 14,
    backgroundColor: RideTheme.colors.surface,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endButtonPressed: {
    opacity: 0.85,
  },
  endButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  markerWrap: {
    alignItems: 'center',
    gap: 4,
  },
  leadPill: {
    backgroundColor: RideTheme.colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  leadPillText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#0E291D',
  },
  markerCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  markerSelf: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: RideTheme.colors.accent,
    borderColor: '#0E291D',
  },
  markerLead: {
    backgroundColor: '#0E291D',
    borderColor: '#FFFFFF',
  },
  markerMember: {
    backgroundColor: '#FFFFFF',
    borderColor: '#0E291D',
  },
});
