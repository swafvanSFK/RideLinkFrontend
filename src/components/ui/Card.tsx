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
    borderColor: 'rgba(255, 255, 255, 0.92)',
  },
  muted: {
    backgroundColor: 'rgba(234, 244, 231, 0.72)',
    borderColor: RideTheme.colors.surfaceBorder,
  },
  highlight: {
    backgroundColor: 'rgba(228, 244, 224, 0.88)',
    borderColor: '#B8DDB0',
  },
});
