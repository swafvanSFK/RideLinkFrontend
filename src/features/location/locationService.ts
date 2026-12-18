import Constants from 'expo-constants';
import * as Location from 'expo-location';
import { Platform } from 'react-native';
import { rideApi } from '@/services/api';
import { getRideSocket } from '@/services/socket';
import { useAppStore } from '@/stores/useAppStore';
import { RIDELINK_LOCATION_TASK } from './backgroundLocationTask';

let foregroundSubscription: Location.LocationSubscription | null = null;
let activeSharingTripId: string | null = null;

export function isRunningInExpoGo(): boolean {
  return Constants.appOwnership === 'expo';
}

async function publishLocation(
  tripId: string,
  userId: string,
  coords: Location.LocationObjectCoords,
): Promise<void> {
  const store = useAppStore.getState();
  const socket = getRideSocket(userId);
  const nowIso = new Date().toISOString();

  const payload = {
    tripId,
    userId,
    latitude: coords.latitude,
    longitude: coords.longitude,
    heading: coords.heading ?? null,
    speed: coords.speed ?? null,
    accuracy: coords.accuracy ?? null,
  };

  if (socket.connected) {
    socket.emit('location:update', payload);
    store.setLocationSharing({ lastSentAt: nowIso, error: null });
    return;
  }

  try {
    const saved = await rideApi.updateLocation(tripId, payload);
    store.upsertLiveLocation(saved);
    store.setLocationSharing({ lastSentAt: saved.updatedAt, error: null });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to send location update';
    store.setLocationSharing({ error: message });
  }
}

export async function startTripLocationSharing(tripId: string): Promise<void> {
  const store = useAppStore.getState();
  const { userId } = store.profile;

  if (activeSharingTripId === tripId && store.locationSharing.isSharing) {
    return;
  }

  await stopTripLocationSharing();

  if (Platform.OS === 'web') {
    store.setLocationSharing({
      isSharing: false,
      mode: 'off',
      error: 'Live GPS background sharing requires an Android or iOS device.',
    });
    return;
  }

  const servicesEnabled = await Location.hasServicesEnabledAsync();
  if (!servicesEnabled) {
    store.setLocationSharing({
      isSharing: false,
      mode: 'off',
      gpsAvailable: false,
      error: 'GPS is turned off. Enable device location services to share your position.',
    });
    return;
  }

  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== Location.PermissionStatus.GRANTED) {
    store.setLocationSharing({
      isSharing: false,
      mode: 'off',
      permissionStatus: 'denied',
      gpsAvailable: true,
      error: 'Location permission denied. Grant location access in Settings to share with your group.',
    });
    return;
  }

  store.setLocationSharing({
    permissionStatus: 'granted',
    gpsAvailable: true,
    error: null,
  });

  // Publish an immediate real GPS fix if available
  try {
    const current = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    await publishLocation(tripId, userId, current.coords);
  } catch {
    // Watch subscription will deliver the next fix when GPS locks
  }

  // Always start foreground watch for responsive updates while app is open
  foregroundSubscription = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.High,
      timeInterval: 5000,
      distanceInterval: 10,
    },
    (location) => {
      void publishLocation(tripId, userId, location.coords);
    },
  );

  activeSharingTripId = tripId;
  let mode: 'foreground' | 'background' = 'foreground';
  let bgStatus: 'unknown' | 'granted' | 'denied' = 'unknown';

  // Background sharing requires an Expo development/standalone build (not Expo Go)
  if (!isRunningInExpoGo()) {
    try {
      const bg = await Location.requestBackgroundPermissionsAsync();
      if (bg.status === Location.PermissionStatus.GRANTED) {
        bgStatus = 'granted';
        const alreadyStarted = await Location.hasStartedLocationUpdatesAsync(
          RIDELINK_LOCATION_TASK,
        );
        if (!alreadyStarted) {
          await Location.startLocationUpdatesAsync(RIDELINK_LOCATION_TASK, {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 8000,
            distanceInterval: 15,
            pausesUpdatesAutomatically: false,
            showsBackgroundLocationIndicator: true,
            foregroundService: {
              notificationTitle: 'RideLink Live Trip Active',
              notificationBody: 'Sharing your live GPS location with your riding group.',
              notificationColor: '#1B4332',
            },
          });
        }
        mode = 'background';
      } else {
        bgStatus = 'denied';
      }
    } catch {
      // Fallback gracefully to foreground mode if background task registration is unavailable
      mode = 'foreground';
    }
  }

  store.setLocationSharing({
    isSharing: true,
    mode,
    permissionStatus: 'granted',
    backgroundPermissionStatus: bgStatus,
    gpsAvailable: true,
    error: null,
  });
}

export async function stopTripLocationSharing(): Promise<void> {
  if (foregroundSubscription) {
    foregroundSubscription.remove();
    foregroundSubscription = null;
  }

  activeSharingTripId = null;

  if (Platform.OS !== 'web') {
    try {
      const hasStarted = await Location.hasStartedLocationUpdatesAsync(
        RIDELINK_LOCATION_TASK,
      );
      if (hasStarted) {
        await Location.stopLocationUpdatesAsync(RIDELINK_LOCATION_TASK);
      }
    } catch {
      // Ignore if task was not registered
    }
  }

  useAppStore.getState().setLocationSharing({
    isSharing: false,
    mode: 'off',
  });
}
