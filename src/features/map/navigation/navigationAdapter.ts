import Constants from 'expo-constants';
import type { PlannedRoute } from '@/types/ride';

export interface TurnByTurnStatus {
  provider: 'google-navigation-sdk';
  isAvailableInCurrentBinary: boolean;
  requiresDevelopmentBuild: boolean;
  notes: string[];
}

/**
 * Adapter boundary for Google Maps Navigation SDK (`@googlemaps/react-native-navigation-sdk`).
 *
 * Compatibility notes for Expo SDK 58 / React Native 0.88:
 * 1. `@googlemaps/react-native-navigation-sdk` requires New Architecture (enabled in RN 0.88)
 *    and Kotlin Gradle Plugin >= 2.3.0 (via `expo-build-properties`).
 * 2. It is NOT bundled in Expo Go and requires an EAS development build (`eas build --profile development`)
 *    plus a Google Cloud API key authorized for Navigation SDK, Maps SDK for Android, and Maps SDK for iOS.
 * 3. Planned route display (`PlannedRouteLayer.tsx`) works independently on `react-native-maps`
 *    so group route sharing works immediately without Navigation SDK credentials.
 */
export function getTurnByTurnStatus(): TurnByTurnStatus {
  const isExpoGo = Constants.appOwnership === 'expo';
  return {
    provider: 'google-navigation-sdk',
    isAvailableInCurrentBinary: false,
    requiresDevelopmentBuild: true,
    notes: [
      isExpoGo
        ? 'Running in Expo Go: native turn-by-turn guidance requires an EAS development build.'
        : 'Google Navigation SDK credentials & native plugin setup are not enabled in this build.',
      'Planned route polyline and destination sharing remain active on the group map.',
    ],
  };
}

export async function startTurnByTurnGuidance(_route: PlannedRoute): Promise<{
  started: boolean;
  reason?: string;
}> {
  const status = getTurnByTurnStatus();
  return {
    started: false,
    reason: status.notes[0],
  };
}
