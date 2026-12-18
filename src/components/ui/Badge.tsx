import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RideTheme } from '@/theme/tokens';

export type BadgeTone = 'primary' | 'lime' | 'success' | 'warning' | 'danger' | 'neutral';

interface BadgeProps {
  label: string;
  tone?: BadgeTone;
}

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  return (
    <View style={[styles.base, containerTones[tone]]}>
      <Text style={[styles.text, textTones[tone]]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingHorizontal: RideTheme.spacing.sm + 2,
    paddingVertical: RideTheme.spacing.xs,
    borderRadius: RideTheme.radius.pill,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});

const containerTones = StyleSheet.create({
  primary: { backgroundColor: RideTheme.colors.primary },
  lime: { backgroundColor: RideTheme.colors.accent },
  success: { backgroundColor: RideTheme.colors.successSoft },
  warning: { backgroundColor: RideTheme.colors.warningSoft },
  danger: { backgroundColor: RideTheme.colors.dangerSoft },
  neutral: { backgroundColor: RideTheme.colors.surfaceMuted },
});

const textTones = StyleSheet.create({
  primary: { color: RideTheme.colors.textOnPrimary },
  lime: { color: RideTheme.colors.textOnAccent },
  success: { color: RideTheme.colors.success },
  warning: { color: RideTheme.colors.warning },
  danger: { color: RideTheme.colors.danger },
  neutral: { color: RideTheme.colors.textSecondary },
});
