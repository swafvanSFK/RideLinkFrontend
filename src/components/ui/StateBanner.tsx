import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RideTheme } from '@/theme/tokens';

export type BannerTone = 'info' | 'warning' | 'danger' | 'success';

interface StateBannerProps {
  title: string;
  message?: string;
  tone?: BannerTone;
  actionLabel?: string;
  onAction?: () => void;
}

export function StateBanner({
  title,
  message,
  tone = 'info',
  actionLabel,
  onAction,
}: StateBannerProps) {
  return (
    <View style={[styles.container, containerTones[tone]]}>
      <View style={styles.textWrap}>
        <Text style={[styles.title, titleTones[tone]]}>{title}</Text>
        {message ? <Text style={styles.message}>{message}</Text> : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          style={styles.actionButton}
        >
          <Text style={[styles.actionLabel, titleTones[tone]]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: RideTheme.radius.md,
    padding: RideTheme.spacing.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: RideTheme.spacing.md,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
  },
  message: {
    fontSize: 13,
    color: RideTheme.colors.textSecondary,
    lineHeight: 18,
  },
  actionButton: {
    minHeight: 36,
    paddingHorizontal: RideTheme.spacing.sm + 2,
    justifyContent: 'center',
  },
  actionLabel: {
    fontSize: 13,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});

const containerTones = StyleSheet.create({
  info: {
    backgroundColor: RideTheme.colors.infoSoft,
    borderColor: '#99F6E4',
  },
  warning: {
    backgroundColor: RideTheme.colors.warningSoft,
    borderColor: '#FDE68A',
  },
  danger: {
    backgroundColor: RideTheme.colors.dangerSoft,
    borderColor: '#FECACA',
  },
  success: {
    backgroundColor: RideTheme.colors.successSoft,
    borderColor: '#BBF7D0',
  },
});

const titleTones = StyleSheet.create({
  info: { color: RideTheme.colors.info },
  warning: { color: RideTheme.colors.warning },
  danger: { color: RideTheme.colors.danger },
  success: { color: RideTheme.colors.success },
});
