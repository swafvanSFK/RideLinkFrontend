import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { getVehicleLabel } from '@/stores/useAppStore';
import { RideTheme } from '@/theme/tokens';
import type { Trip, TripStatus } from '@/types/ride';

interface TripCardProps {
  trip: Trip;
  onPress: () => void;
  highlight?: boolean;
}

function getStatusBadge(status: TripStatus): { label: string; tone: BadgeTone } {
  switch (status) {
    case 'ACTIVE':
      return { label: 'LIVE NOW', tone: 'lime' };
    case 'DRAFT':
      return { label: 'LOBBY', tone: 'warning' };
    case 'ENDED':
      return { label: 'ENDED', tone: 'neutral' };
  }
}

export function TripCard({ trip, onPress, highlight = false }: TripCardProps) {
  const statusBadge = getStatusBadge(trip.status);
  const activeCount = trip.members.filter((m) => m.isActive).length;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open trip ${trip.name}`}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      <Card variant={highlight ? 'highlight' : 'default'} style={styles.card}>
        <View style={styles.topRow}>
          <Text style={styles.title} numberOfLines={1}>
            {trip.name}
          </Text>
          <Badge label={statusBadge.label} tone={statusBadge.tone} />
        </View>

        <Text style={styles.destination} numberOfLines={1}>
          Destination: {trip.destination}
        </Text>

        <View style={styles.metaRow}>
          <Text style={styles.metaText}>{getVehicleLabel(trip.vehicleType)}</Text>
          <Text style={styles.metaDot}>•</Text>
          <Text style={styles.metaText}>
            {activeCount} {activeCount === 1 ? 'rider' : 'riders'}
          </Text>
          <Text style={styles.metaDot}>•</Text>
          <Text style={styles.codeText}>Code: {trip.inviteCode}</Text>
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.9,
  },
  card: {
    gap: RideTheme.spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: RideTheme.spacing.sm,
  },
  title: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  destination: {
    fontSize: 14,
    color: RideTheme.colors.textSecondary,
    fontWeight: '500',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  metaText: {
    fontSize: 13,
    color: RideTheme.colors.textMuted,
    fontWeight: '600',
  },
  metaDot: {
    fontSize: 13,
    color: RideTheme.colors.textMuted,
  },
  codeText: {
    fontSize: 13,
    fontWeight: '700',
    color: RideTheme.colors.primary,
  },
});
