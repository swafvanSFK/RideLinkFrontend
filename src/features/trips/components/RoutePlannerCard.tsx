import * as Location from 'expo-location';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import {
  buildPlannedRoute,
  INDIA_DESTINATION_PRESETS,
} from '@/features/map/indiaPresets';
import { getTurnByTurnStatus } from '@/features/map/navigation/navigationAdapter';
import { useUpdateRoute } from '@/features/trips/hooks';
import { RideTheme } from '@/theme/tokens';
import type { Trip } from '@/types/ride';

interface RoutePlannerCardProps {
  trip: Trip;
  isLead: boolean;
}

export function RoutePlannerCard({ trip, isLead }: RoutePlannerCardProps) {
  const [editing, setEditing] = useState(false);
  const [destinationName, setDestinationName] = useState(trip.destination);
  const [destLat, setDestLat] = useState(
    trip.destinationLat !== null ? String(trip.destinationLat) : '18.7042',
  );
  const [destLng, setDestLng] = useState(
    trip.destinationLng !== null ? String(trip.destinationLng) : '73.3774',
  );
  const [formError, setFormError] = useState<string | null>(null);

  const updateRoute = useUpdateRoute(trip.id);
  const navStatus = getTurnByTurnStatus();

  const handleSaveRoute = async () => {
    setFormError(null);
    const lat = Number(destLat);
    const lng = Number(destLng);
    if (!destinationName.trim()) {
      setFormError('Enter a destination name.');
      return;
    }
    if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setFormError('Enter valid destination coordinates.');
      return;
    }

    let originLat: number | undefined;
    let originLng: number | undefined;
    try {
      const fg = await Location.getForegroundPermissionsAsync();
      if (fg.status === Location.PermissionStatus.GRANTED) {
        const pos = await Location.getLastKnownPositionAsync();
        if (pos) {
          originLat = pos.coords.latitude;
          originLng = pos.coords.longitude;
        }
      }
    } catch {
      // Origin is optional; destination polyline still works
    }

    const plannedRoute = buildPlannedRoute({
      destinationName: destinationName.trim(),
      destinationLat: lat,
      destinationLng: lng,
      originLat,
      originLng,
    });

    await updateRoute.mutateAsync(plannedRoute);
    setEditing(false);
  };

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Shared Route</Text>
          <Text style={styles.subtitle}>
            {trip.plannedRoute
              ? `${trip.plannedRoute.destinationName}${
                  trip.plannedRoute.distanceKm
                    ? ` • ~${trip.plannedRoute.distanceKm} km`
                    : ''
                }`
              : `Destination: ${trip.destination}`}
          </Text>
        </View>
        <Badge
          label={trip.plannedRoute ? 'ROUTE SHARED' : 'NO POLYLINE'}
          tone={trip.plannedRoute ? 'success' : 'neutral'}
        />
      </View>

      <Text style={styles.navNote}>{navStatus.notes[0]}</Text>

      {isLead && trip.status !== 'ENDED' ? (
        editing ? (
          <View style={styles.editor}>
            <Text style={styles.presetLabel}>Quick India Riding Presets</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.presetRow}
            >
              {INDIA_DESTINATION_PRESETS.map((preset) => (
                <Pressable
                  key={preset.id}
                  onPress={() => {
                    setDestinationName(preset.name);
                    setDestLat(String(preset.latitude));
                    setDestLng(String(preset.longitude));
                  }}
                  style={styles.presetChip}
                >
                  <Text style={styles.presetChipText}>{preset.name}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <Input
              label="Destination"
              value={destinationName}
              onChangeText={setDestinationName}
              placeholder="e.g. Tiger Point, Lonavala"
            />
            <View style={styles.coordsRow}>
              <View style={styles.coordField}>
                <Input
                  label="Latitude"
                  value={destLat}
                  onChangeText={setDestLat}
                  keyboardType="numeric"
                />
              </View>
              <View style={styles.coordField}>
                <Input
                  label="Longitude"
                  value={destLng}
                  onChangeText={setDestLng}
                  keyboardType="numeric"
                />
              </View>
            </View>

            {formError ? <Text style={styles.errorText}>{formError}</Text> : null}
            {updateRoute.error ? (
              <Text style={styles.errorText}>{updateRoute.error.message}</Text>
            ) : null}

            <View style={styles.actionRow}>
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => setEditing(false)}
                style={styles.flexBtn}
              />
              <Button
                title="Share Route"
                onPress={() => void handleSaveRoute()}
                loading={updateRoute.isPending}
                style={styles.flexBtn}
              />
            </View>
          </View>
        ) : (
          <Button
            title={trip.plannedRoute ? 'Update Planned Route' : 'Set Planned Route'}
            variant="secondary"
            onPress={() => setEditing(true)}
          />
        )
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: RideTheme.spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: RideTheme.spacing.sm,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: RideTheme.colors.textSecondary,
  },
  navNote: {
    fontSize: 12,
    color: RideTheme.colors.textMuted,
    lineHeight: 17,
  },
  editor: {
    gap: RideTheme.spacing.md,
    paddingTop: RideTheme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: RideTheme.colors.surfaceBorder,
  },
  presetLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: RideTheme.colors.textSecondary,
    textTransform: 'uppercase',
  },
  presetRow: {
    gap: RideTheme.spacing.sm,
  },
  presetChip: {
    backgroundColor: RideTheme.colors.primarySoft,
    paddingHorizontal: RideTheme.spacing.md,
    paddingVertical: RideTheme.spacing.sm,
    borderRadius: RideTheme.radius.pill,
  },
  presetChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: RideTheme.colors.primary,
  },
  coordsRow: {
    flexDirection: 'row',
    gap: RideTheme.spacing.md,
  },
  coordField: {
    flex: 1,
  },
  actionRow: {
    flexDirection: 'row',
    gap: RideTheme.spacing.md,
  },
  flexBtn: {
    flex: 1,
  },
  errorText: {
    fontSize: 13,
    color: RideTheme.colors.danger,
    fontWeight: '600',
  },
});
