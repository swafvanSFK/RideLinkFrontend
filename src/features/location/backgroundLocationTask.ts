import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { rideApi } from '@/services/api';
import { ACTIVE_TRIP_STORAGE_KEY } from '@/stores/useAppStore';
import type { RiderProfile } from '@/types/ride';

export const RIDELINK_LOCATION_TASK = 'ridelink-background-location-task';
const PROFILE_STORAGE_KEY = 'ridelink.profile.v1';

interface LocationTaskData {
  locations?: Location.LocationObject[];
}

TaskManager.defineTask<LocationTaskData>(RIDELINK_LOCATION_TASK, async ({ data, error }) => {
  if (error) {
    console.warn('[RideLink] Background location task error:', error.message);
    return;
  }

  const locations = data?.locations;
  if (!locations || locations.length === 0) {
    return;
  }

  try {
    const [tripId, rawProfile] = await Promise.all([
      AsyncStorage.getItem(ACTIVE_TRIP_STORAGE_KEY),
      AsyncStorage.getItem(PROFILE_STORAGE_KEY),
    ]);

    if (!tripId || !rawProfile) {
      return;
    }

    const profile = JSON.parse(rawProfile) as Partial<RiderProfile>;
    if (!profile.userId) {
      return;
    }

    const latest = locations[locations.length - 1];
    await rideApi.updateLocation(tripId, {
      userId: profile.userId,
      latitude: latest.coords.latitude,
      longitude: latest.coords.longitude,
      heading: latest.coords.heading ?? null,
      speed: latest.coords.speed ?? null,
      accuracy: latest.coords.accuracy ?? null,
    });
  } catch (err) {
    console.warn('[RideLink] Failed to deliver background location:', err);
  }
});
