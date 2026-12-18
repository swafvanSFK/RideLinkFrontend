import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useAppStore } from '@/stores/useAppStore';
import { RideTheme } from '@/theme/tokens';

export function ProfileCard() {
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);

  const [draftName, setDraftName] = useState<string | null>(null);
  const [draftVehicle, setDraftVehicle] = useState<'MOTORCYCLE' | 'CAR' | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const displayName = draftName ?? profile.displayName;
  const vehicleType = draftVehicle ?? profile.defaultVehicleType;

  const handleSave = async () => {
    const trimmed = displayName.trim();
    if (!trimmed) {
      return;
    }
    await updateProfile({
      displayName: trimmed,
      defaultVehicleType: vehicleType,
    });
    setDraftName(null);
    setDraftVehicle(null);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <Card style={styles.card}>
      <Text style={styles.title}>Rider Identity</Text>
      <Text style={styles.subtitle}>
        Your name and vehicle appear on the trip lobby and live group map.
      </Text>

      <Input
        label="Display Name"
        value={displayName}
        onChangeText={setDraftName}
        placeholder="e.g. Aarav"
      />

      <View style={styles.vehicleSection}>
        <Text style={styles.label}>Default Vehicle</Text>
        <View style={styles.segmentRow}>
          {(['MOTORCYCLE', 'CAR'] as const).map((option) => {
            const selected = vehicleType === option;
            return (
              <Pressable
                key={option}
                onPress={() => setDraftVehicle(option)}
                accessibilityRole="button"
                style={[styles.segmentBtn, selected && styles.segmentBtnSelected]}
              >
                <Text
                  style={[
                    styles.segmentLabel,
                    selected && styles.segmentLabelSelected,
                  ]}
                >
                  {option === 'MOTORCYCLE' ? 'Motorcycle' : 'Car'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Text style={styles.deviceId}>Rider ID: {profile.userId}</Text>

      <Button
        title={savedNotice ? 'Profile Saved' : 'Save Rider Profile'}
        variant={savedNotice ? 'accent' : 'primary'}
        onPress={() => void handleSave()}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: RideTheme.spacing.md,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: RideTheme.colors.textSecondary,
    lineHeight: 20,
  },
  vehicleSection: {
    gap: RideTheme.spacing.xs + 2,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: RideTheme.colors.text,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: RideTheme.spacing.sm,
  },
  segmentBtn: {
    flex: 1,
    minHeight: RideTheme.touchTarget.minHeight,
    borderRadius: RideTheme.radius.md,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    backgroundColor: RideTheme.colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnSelected: {
    backgroundColor: RideTheme.colors.primary,
    borderColor: RideTheme.colors.primary,
  },
  segmentLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: RideTheme.colors.textSecondary,
  },
  segmentLabelSelected: {
    color: RideTheme.colors.textOnPrimary,
  },
  deviceId: {
    fontSize: 12,
    color: RideTheme.colors.textMuted,
  },
});
