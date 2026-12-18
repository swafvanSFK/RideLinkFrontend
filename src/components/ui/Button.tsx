import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { RideTheme } from '@/theme/tokens';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'danger' | 'ghost';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={
            variant === 'primary' || variant === 'danger'
              ? RideTheme.colors.textOnPrimary
              : RideTheme.colors.primary
          }
        />
      ) : (
        <Text style={[styles.label, labelStyles[variant]]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: RideTheme.touchTarget.minHeight,
    paddingHorizontal: RideTheme.spacing.lg,
    paddingVertical: RideTheme.spacing.md,
    borderRadius: RideTheme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: RideTheme.spacing.sm,
  },
  primary: {
    backgroundColor: RideTheme.colors.primary,
  },
  accent: {
    backgroundColor: RideTheme.colors.accent,
  },
  secondary: {
    backgroundColor: RideTheme.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
  },
  danger: {
    backgroundColor: RideTheme.colors.danger,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.5,
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});

const labelStyles = StyleSheet.create({
  primary: {
    color: RideTheme.colors.textOnPrimary,
  },
  accent: {
    color: RideTheme.colors.textOnAccent,
  },
  secondary: {
    color: RideTheme.colors.primary,
  },
  danger: {
    color: RideTheme.colors.textOnPrimary,
  },
  ghost: {
    color: RideTheme.colors.primary,
  },
});
