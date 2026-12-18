import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { RideTheme } from '@/theme/tokens';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: 'default' | 'muted' | 'highlight';
}

export function Card({ children, style, variant = 'default' }: CardProps) {
  return <View style={[styles.base, styles[variant], style]}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    borderRadius: RideTheme.radius.lg,
    padding: RideTheme.spacing.lg,
    borderWidth: 1,
    ...RideTheme.shadow.card,
  },
  default: {
    backgroundColor: RideTheme.colors.surface,
    borderColor: RideTheme.colors.surfaceBorder,
  },
  muted: {
    backgroundColor: RideTheme.colors.surfaceMuted,
    borderColor: RideTheme.colors.surfaceBorder,
  },
  highlight: {
    backgroundColor: RideTheme.colors.primarySoft,
    borderColor: RideTheme.colors.primaryLight,
  },
});
