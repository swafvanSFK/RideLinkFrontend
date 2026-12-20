import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { StateBanner } from '@/components/ui/StateBanner';
import { isRunningInExpoGo } from '@/features/location/locationService';
import { useUserTrips } from '@/features/trips/hooks';
import { getApiBaseUrl } from '@/services/api';
import { useAppStore } from '@/stores/useAppStore';
import { RideTheme } from '@/theme/tokens';

type ActivePanel = 'edit' | 'vehicle' | 'notifications' | 'privacy' | null;

export default function ProfileTabScreen() {
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const signOut = useAppStore((s) => s.signOut);
  const locationSharing = useAppStore((s) => s.locationSharing);

  const { data: trips } = useUserTrips();

  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [draftName, setDraftName] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const stats = useMemo(() => {
    const list = trips ?? [];
    const totalKm = Math.round(
      list.reduce((sum, t) => sum + (t.plannedRoute?.distanceKm ?? 0), 0),
    );
    const uniqueCoRiders = new Set<string>();
    for (const trip of list) {
      for (const m of trip.members) {
        if (m.userId !== profile.userId) {
          uniqueCoRiders.add(m.userId);
        }
      }
    }
    return {
      tripsCount: list.length,
      distanceLabel: `${totalKm.toLocaleString('en-IN')} km`,
      crewsCount: uniqueCoRiders.size,
    };
  }, [trips, profile.userId]);

  const initials = profile.displayName.trim().slice(0, 2).toUpperCase() || 'RL';
  const isMoto = profile.defaultVehicleType === 'MOTORCYCLE';
  const displayNameInput = draftName ?? profile.displayName;

  const handleSaveName = async () => {
    const trimmed = displayNameInput.trim();
    if (!trimmed) {
      return;
    }
    await updateProfile({ displayName: trimmed });
    setDraftName(null);
    setActivePanel(null);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleSelectVehicle = async (vehicle: 'MOTORCYCLE' | 'CAR') => {
    await updateProfile({ defaultVehicleType: vehicle });
    setActivePanel(null);
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace('/login');
  };

  const togglePanel = (panel: ActivePanel) => {
    setActivePanel((prev) => (prev === panel ? null : panel));
  };

  return (
    <ScreenContainer contentStyle={styles.container}>
      {/* Avatar & Identity */}
      <View style={styles.identitySection}>
        <View style={styles.avatarRing}>
          <View style={styles.avatarInner}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
        </View>

        <Text style={styles.displayName}>{profile.displayName}</Text>

        <View style={styles.rolePill}>
          <Text style={styles.rolePillText}>Rider</Text>
        </View>
      </View>

      {/* 3-Column Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.tripsCount}</Text>
          <Text style={styles.statLabel}>Trips</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.distanceLabel}</Text>
          <Text style={styles.statLabel}>Distance</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.crewsCount}</Text>
          <Text style={styles.statLabel}>Crews</Text>
        </View>
      </View>

      {/* Preferred Vehicle Card */}
      <Pressable
        onPress={() => togglePanel('vehicle')}
        accessibilityRole="button"
        style={styles.vehicleHeroCard}
      >
        <View style={styles.vehicleHeroLeft}>
          <View style={styles.vehicleBadge}>
            <Text style={styles.vehicleBadgeText}>Preferred Vehicle</Text>
          </View>
          <Text style={styles.vehicleHeroTitle}>
            {isMoto ? 'Motorcycle' : 'Car'}
          </Text>
          <Text style={styles.vehicleHeroSub}>
            {isMoto ? 'Adventure Tourer' : '4x4 Touring SUV'}
          </Text>
        </View>

        <View style={styles.vehicleThumbBox}>
          <Image
            source={
              isMoto
                ? require('@/assets/images/vehicle-motorcycle.jpg')
                : require('@/assets/images/vehicle-car.jpg')
            }
            style={styles.vehicleThumb}
            contentFit="cover"
          />
        </View>
      </Pressable>

      {savedNotice ? (
        <StateBanner tone="success" title="Profile updated" />
      ) : null}

      {/* Expandable Inline Panels */}
      {activePanel === 'edit' ? (
        <Card style={styles.panelCard}>
          <Input
            label="Display Name"
            value={displayNameInput}
            onChangeText={setDraftName}
            placeholder="e.g. Arjun Sharma"
          />
          <Text style={styles.riderIdText}>Rider ID: {profile.userId}</Text>
          <Button title="Save Name" onPress={() => void handleSaveName()} />
        </Card>
      ) : null}

      {activePanel === 'vehicle' ? (
        <Card style={styles.panelCard}>
          <Text style={styles.panelTitle}>Choose Preferred Vehicle</Text>
          <View style={styles.vehicleToggleRow}>
            <Button
              title="Motorcycle"
              variant={isMoto ? 'primary' : 'secondary'}
              onPress={() => void handleSelectVehicle('MOTORCYCLE')}
              style={styles.flexBtn}
            />
            <Button
              title="Car"
              variant={!isMoto ? 'primary' : 'secondary'}
              onPress={() => void handleSelectVehicle('CAR')}
              style={styles.flexBtn}
            />
          </View>
        </Card>
      ) : null}

      {activePanel === 'notifications' ? (
        <Card style={styles.panelCard}>
          <Text style={styles.panelTitle}>GPS & Device Status</Text>
          <Text style={styles.panelBody}>
            Build: {isRunningInExpoGo() ? 'Expo Go (Foreground GPS)' : 'Dev Build (Background GPS Ready)'}
          </Text>
          <Text style={styles.panelBody}>
            Foreground GPS: {locationSharing.permissionStatus} · Background GPS:{' '}
            {locationSharing.backgroundPermissionStatus}
          </Text>
          <Text style={styles.panelBody}>Server: {getApiBaseUrl()}</Text>
        </Card>
      ) : null}

      {activePanel === 'privacy' ? (
        <Card style={styles.panelCard}>
          <Text style={styles.panelTitle}>Location Privacy</Text>
          <Text style={styles.panelBody}>
            Your live GPS coordinates are only shared while a trip is active. All live location records are deleted when you leave a trip or when the lead rider ends it.
          </Text>
        </Card>
      ) : null}

      {/* Settings Menu List */}
      <View style={styles.menuCard}>
        <MenuRow
          icon="pencil-outline"
          label="Edit Profile"
          onPress={() => togglePanel('edit')}
        />
        <MenuRow
          icon="bicycle-outline"
          label="Vehicle Preferences"
          onPress={() => togglePanel('vehicle')}
        />
        <MenuRow
          icon="notifications-outline"
          label="Notifications & GPS"
          onPress={() => togglePanel('notifications')}
        />
        <MenuRow
          icon="globe-outline"
          label="Language"
          rightValue="English"
          onPress={() => {}}
        />
        <MenuRow
          icon="shield-checkmark-outline"
          label="Privacy"
          onPress={() => togglePanel('privacy')}
        />
        <MenuRow
          icon="log-out-outline"
          label="Sign Out"
          danger
          isLast
          onPress={() => void handleSignOut()}
        />
      </View>
    </ScreenContainer>
  );
}

function MenuRow({
  icon,
  label,
  rightValue,
  danger = false,
  isLast = false,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  rightValue?: string;
  danger?: boolean;
  isLast?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.menuRow,
        !isLast && styles.menuDivider,
        pressed && styles.menuPressed,
      ]}
    >
      <View style={[styles.menuIconBox, danger && styles.menuIconBoxDanger]}>
        <Ionicons
          name={icon}
          size={18}
          color={danger ? RideTheme.colors.danger : RideTheme.colors.text}
        />
      </View>

      <Text style={[styles.menuLabel, danger && styles.menuLabelDanger]}>
        {label}
      </Text>

      <View style={styles.menuRight}>
        {rightValue ? (
          <Text style={styles.menuRightValue}>{rightValue}</Text>
        ) : null}
        <Ionicons
          name="chevron-forward"
          size={18}
          color={danger ? RideTheme.colors.danger : RideTheme.colors.textMuted}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: RideTheme.spacing.lg,
    paddingBottom: 118,
  },
  identitySection: {
    alignItems: 'center',
    gap: 8,
    paddingTop: RideTheme.spacing.sm,
  },
  avatarRing: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 3,
    borderColor: RideTheme.colors.accent,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInner: {
    width: '100%',
    height: '100%',
    borderRadius: 42,
    backgroundColor: '#1B4332',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
  },
  displayName: {
    fontSize: 24,
    fontWeight: '900',
    color: RideTheme.colors.text,
    letterSpacing: -0.4,
  },
  rolePill: {
    backgroundColor: '#E8EEEA',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 999,
  },
  rolePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: RideTheme.colors.textSecondary,
  },
  statsRow: {
    flexDirection: 'row',
    gap: RideTheme.spacing.sm + 2,
  },
  statCard: {
    flex: 1,
    backgroundColor: RideTheme.colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 2,
    ...RideTheme.shadow.card,
  },
  statValue: {
    fontSize: 17,
    fontWeight: '900',
    color: RideTheme.colors.text,
  },
  statLabel: {
    fontSize: 12,
    color: RideTheme.colors.textSecondary,
    fontWeight: '600',
  },
  vehicleHeroCard: {
    backgroundColor: '#0E291D',
    borderRadius: 20,
    padding: RideTheme.spacing.md + 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: RideTheme.spacing.md,
    ...RideTheme.shadow.card,
  },
  vehicleHeroLeft: {
    flex: 1,
    gap: 6,
  },
  vehicleBadge: {
    backgroundColor: RideTheme.colors.accent,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  vehicleBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0E291D',
  },
  vehicleHeroTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  vehicleHeroSub: {
    fontSize: 13,
    color: '#B8C9BF',
    fontWeight: '600',
  },
  vehicleThumbBox: {
    width: 104,
    height: 76,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: RideTheme.colors.surfaceMuted,
  },
  vehicleThumb: {
    width: '100%',
    height: '100%',
  },
  panelCard: {
    gap: RideTheme.spacing.md,
  },
  panelTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  panelBody: {
    fontSize: 13,
    color: RideTheme.colors.textSecondary,
    lineHeight: 19,
  },
  riderIdText: {
    fontSize: 12,
    color: RideTheme.colors.textMuted,
  },
  vehicleToggleRow: {
    flexDirection: 'row',
    gap: RideTheme.spacing.md,
  },
  flexBtn: {
    flex: 1,
  },
  menuCard: {
    backgroundColor: RideTheme.colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    paddingHorizontal: RideTheme.spacing.md,
    ...RideTheme.shadow.card,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: RideTheme.spacing.md,
    paddingVertical: 14,
    minHeight: 56,
  },
  menuDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#E3EFE0',
  },
  menuPressed: {
    opacity: 0.75,
  },
  menuIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: RideTheme.colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuIconBoxDanger: {
    backgroundColor: RideTheme.colors.dangerSoft,
  },
  menuLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: RideTheme.colors.text,
  },
  menuLabelDanger: {
    color: RideTheme.colors.danger,
  },
  menuRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  menuRightValue: {
    fontSize: 14,
    color: RideTheme.colors.textSecondary,
    fontWeight: '600',
  },
});
