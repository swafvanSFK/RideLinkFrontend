import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { RideTheme } from '@/theme/tokens';

interface InputProps extends TextInputProps {
  label: string;
  error?: string | null;
  helperText?: string;
}

export function Input({ label, error, helperText, style, ...rest }: InputProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={RideTheme.colors.textMuted}
        style={[styles.input, error ? styles.inputError : null, style]}
        {...rest}
      />
      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : helperText ? (
        <Text style={styles.helperText}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: RideTheme.spacing.xs + 2,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: RideTheme.colors.text,
  },
  input: {
    minHeight: RideTheme.touchTarget.minHeight,
    backgroundColor: RideTheme.colors.surface,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    borderRadius: RideTheme.radius.md,
    paddingHorizontal: RideTheme.spacing.md + 2,
    paddingVertical: RideTheme.spacing.sm + 2,
    fontSize: 16,
    color: RideTheme.colors.text,
  },
  inputError: {
    borderColor: RideTheme.colors.danger,
  },
  errorText: {
    fontSize: 13,
    color: RideTheme.colors.danger,
    fontWeight: '600',
  },
  helperText: {
    fontSize: 12,
    color: RideTheme.colors.textMuted,
  },
});
