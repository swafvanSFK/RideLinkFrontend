import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { RideTheme } from '@/theme/tokens';

/**
 * Full-screen layered organic mint wave background used across all app pages.
 */
export function AppBackground() {
  return (
    <View style={styles.root} pointerEvents="none">
      <Image
        source={require('@/assets/images/app-bg-waves.jpg')}
        style={styles.image}
        contentFit="cover"
        transition={0}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: RideTheme.colors.background,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
