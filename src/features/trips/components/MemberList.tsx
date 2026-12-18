import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { formatLastSeen, getLocationHealth } from '@/features/map/indiaPresets';
import { getVehicleLabel, useAppStore } from '@/stores/useAppStore';
import { RideTheme } from '@/theme/tokens';
import type { TripMember } from '@/types/ride';

interface MemberListProps {
  members: TripMember[];
  currentUserId: string;
  isTripActive: boolean;
}

export function MemberList({ members, currentUserId, isTripActive }: MemberListProps) {
  const liveLocations = useAppStore((s) => s.liveLocations);

  if (members.length === 0) {
    return (
      <Card>
        <Text style={styles.emptyText}>No active riders in this trip yet.</Text>
      </Card>
    );
  }

  return (
    <Card style={styles.card}>
      <Text style={styles.sectionTitle}>Riders ({members.length})</Text>
      <View style={styles.list}>
        {members.map((member) => {
          const isSelf = member.userId === currentUserId;
          const loc = liveLocations[member.userId];
          const health = getLocationHealth(loc?.updatedAt);

          return (
            <View key={member.id} style={styles.row}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {member.displayName.trim().slice(0, 2).toUpperCase() || 'R'}
                </Text>
              </View>

              <View style={styles.info}>
                <View style={styles.nameRow}>
                  <Text style={styles.name}>
                    {member.displayName}
                    {isSelf ? ' (You)' : ''}
                  </Text>
                  {member.role === 'LEAD' ? (
                    <Badge label="LEAD" tone="primary" />
                  ) : (
                    <Badge label="MEMBER" tone="neutral" />
                  )}
                </View>

                <Text style={styles.subtext}>
                  {getVehicleLabel(member.vehicleType)}
                  {isTripActive
                    ? ` • ${health === 'online' ? 'Live' : health === 'stale' ? 'Stale' : 'Offline'} (${formatLastSeen(loc?.updatedAt)})`
                    : ' • Ready in lobby'}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: RideTheme.spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  list: {
    gap: RideTheme.spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: RideTheme.spacing.md,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: RideTheme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '800',
    color: RideTheme.colors.primary,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: RideTheme.spacing.sm,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: RideTheme.colors.text,
  },
  subtext: {
    fontSize: 13,
    color: RideTheme.colors.textSecondary,
  },
  emptyText: {
    fontSize: 14,
    color: RideTheme.colors.textSecondary,
  },
});
