import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Marker, Polyline } from 'react-native-maps';
import { RideTheme } from '@/theme/tokens';
import type { PlannedRoute } from '@/types/ride';

interface PlannedRouteLayerProps {
  plannedRoute: PlannedRoute | null;
}

/**
 * Renders the lead rider's shared planned route and destination pin on the group map.
 * Intentionally separated from turn-by-turn navigation (see ./navigation/navigationAdapter.ts).
 */
export function PlannedRouteLayer({ plannedRoute }: PlannedRouteLayerProps) {
  if (!plannedRoute) {
    return null;
  }

  return (
    <>
      {plannedRoute.coordinates.length >= 2 ? (
        <>
          <Polyline
            coordinates={plannedRoute.coordinates}
            strokeColor="#0E291D"
            strokeWidth={6}
          />
          <Polyline
            coordinates={plannedRoute.coordinates}
            strokeColor={RideTheme.colors.accent}
            strokeWidth={2}
            lineDashPattern={[8, 8]}
          />
        </>
      ) : null}

      <Marker
        coordinate={{
          latitude: plannedRoute.destinationLat,
          longitude: plannedRoute.destinationLng,
        }}
        title={plannedRoute.destinationName}
        description={
          plannedRoute.distanceKm
            ? `Planned destination (~${plannedRoute.distanceKm} km)`
            : 'Planned destination'
        }
      >
        <View style={styles.destWrap}>
          <View style={styles.destLabelPill}>
            <Text style={styles.destLabelText} numberOfLines={1}>
              {plannedRoute.destinationName}
            </Text>
          </View>
          <View style={styles.destPinOuter}>
            <View style={styles.destPinInner} />
          </View>
        </View>
      </Marker>
    </>
  );
}

const styles = StyleSheet.create({
  destWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  destLabelPill: {
    backgroundColor: RideTheme.colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    maxWidth: 140,
    ...RideTheme.shadow.card,
  },
  destLabelText: {
    fontSize: 12,
    fontWeight: '700',
    color: RideTheme.colors.text,
  },
  destPinOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#0E291D',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  destPinInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: RideTheme.colors.accent,
  },
});
