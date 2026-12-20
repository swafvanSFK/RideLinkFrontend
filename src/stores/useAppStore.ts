import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { authApi } from '@/services/api';
import { getFirebaseIdToken, signOutFromFirebase } from '@/services/firebase';
import { disconnectRideSocket } from '@/services/socket';
import type {
  LiveLocation,
  LocationSharingState,
  RiderProfile,
  VehicleType,
} from '@/types/ride';

const PROFILE_STORAGE_KEY = 'ridelink.profile.v1';
const AUTH_STORAGE_KEY = 'ridelink.auth.v1';
export const ACTIVE_TRIP_STORAGE_KEY = 'ridelink.activeTrip.v1';

function createEmptyProfile(): RiderProfile {
  return {
    userId: '',
    displayName: '',
    defaultVehicleType: 'MOTORCYCLE',
  };
}

const DEFAULT_LOCATION_STATE: LocationSharingState = {
  isSharing: false,
  mode: 'off',
  permissionStatus: 'unknown',
  backgroundPermissionStatus: 'unknown',
  gpsAvailable: true,
  error: null,
  lastSentAt: null,
};

interface AppState {
  isHydrated: boolean;
  isAuthenticated: boolean;
  profile: RiderProfile;
  activeTripId: string | null;
  liveLocations: Record<string, LiveLocation>;
  socketConnected: boolean;
  locationSharing: LocationSharingState;

  hydrate: () => Promise<void>;
  signInWithProfile: (profile: RiderProfile) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<Pick<RiderProfile, 'displayName' | 'defaultVehicleType'>>) => Promise<void>;
  setActiveTripId: (tripId: string | null) => Promise<void>;
  setTripLocations: (locations: LiveLocation[]) => void;
  upsertLiveLocation: (location: LiveLocation) => void;
  removeLiveLocationByUserId: (userId: string) => void;
  clearLiveLocations: () => void;
  setSocketConnected: (connected: boolean) => void;
  setLocationSharing: (patch: Partial<LocationSharingState>) => void;
  resetLocationSharing: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  isHydrated: false,
  isAuthenticated: false,
  profile: createEmptyProfile(),
  activeTripId: null,
  liveLocations: {},
  socketConnected: false,
  locationSharing: DEFAULT_LOCATION_STATE,

  hydrate: async () => {
    try {
      const [rawProfile, storedActiveTripId, rawAuth] = await Promise.all([
        AsyncStorage.getItem(PROFILE_STORAGE_KEY),
        AsyncStorage.getItem(ACTIVE_TRIP_STORAGE_KEY),
        AsyncStorage.getItem(AUTH_STORAGE_KEY),
      ]);

      let profile: RiderProfile = createEmptyProfile();
      if (rawProfile) {
        const parsed = JSON.parse(rawProfile) as Partial<RiderProfile>;
        if (parsed.userId) {
          profile = {
            userId: parsed.userId,
            displayName: parsed.displayName || 'Rider',
            email: parsed.email,
            defaultVehicleType:
              parsed.defaultVehicleType === 'CAR' ? 'CAR' : 'MOTORCYCLE',
          };
        }
      }

      const hasValidSession = rawAuth === 'true' && Boolean(profile.userId);
      set({
        isHydrated: true,
        isAuthenticated: hasValidSession,
        profile,
        activeTripId: hasValidSession ? storedActiveTripId || null : null,
      });
    } catch {
      set({ isHydrated: true });
    }
  },

  signInWithProfile: async (profile) => {
    set({ isAuthenticated: true, profile });
    try {
      await Promise.all([
        AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile)),
        AsyncStorage.setItem(AUTH_STORAGE_KEY, 'true'),
      ]);
    } catch {
      // Non-fatal storage error
    }
  },

  signOut: async () => {
    disconnectRideSocket();
    await signOutFromFirebase();
    set({
      isAuthenticated: false,
      profile: createEmptyProfile(),
      activeTripId: null,
      liveLocations: {},
    });
    try {
      await Promise.all([
        AsyncStorage.setItem(AUTH_STORAGE_KEY, 'false'),
        AsyncStorage.removeItem(PROFILE_STORAGE_KEY),
        AsyncStorage.removeItem(ACTIVE_TRIP_STORAGE_KEY),
      ]);
    } catch {
      // Non-fatal storage error
    }
  },

  updateProfile: async (patch) => {
    const next: RiderProfile = {
      ...get().profile,
      ...patch,
    };
    set({ profile: next });
    try {
      await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
      const token = await getFirebaseIdToken();
      if (token) {
        const { user } = await authApi.updateMe(patch);
        const synced: RiderProfile = {
          userId: user.id,
          displayName: user.displayName,
          email: user.email,
          defaultVehicleType: user.defaultVehicleType,
        };
        set({ profile: synced });
        await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(synced));
      }
    } catch {
      // Keeps local profile update if offline
    }
  },

  setActiveTripId: async (tripId) => {
    set({ activeTripId: tripId });
    try {
      if (tripId) {
        await AsyncStorage.setItem(ACTIVE_TRIP_STORAGE_KEY, tripId);
      } else {
        await AsyncStorage.removeItem(ACTIVE_TRIP_STORAGE_KEY);
      }
    } catch {
      // Non-fatal storage error
    }
  },

  setTripLocations: (locations) => {
    const mapped: Record<string, LiveLocation> = {};
    for (const loc of locations) {
      mapped[loc.userId] = loc;
    }
    set({ liveLocations: mapped });
  },

  upsertLiveLocation: (location) => {
    set((state) => ({
      liveLocations: {
        ...state.liveLocations,
        [location.userId]: location,
      },
    }));
  },

  removeLiveLocationByUserId: (userId) => {
    set((state) => {
      const next = { ...state.liveLocations };
      delete next[userId];
      return { liveLocations: next };
    });
  },

  clearLiveLocations: () => set({ liveLocations: {} }),

  setSocketConnected: (connected) => set({ socketConnected: connected }),

  setLocationSharing: (patch) =>
    set((state) => ({
      locationSharing: {
        ...state.locationSharing,
        ...patch,
      },
    })),

  resetLocationSharing: () => set({ locationSharing: DEFAULT_LOCATION_STATE }),
}));

export function getVehicleLabel(vehicle: VehicleType): string {
  switch (vehicle) {
    case 'MOTORCYCLE':
      return 'Motorcycle';
    case 'CAR':
      return 'Car';
    case 'MIXED':
      return 'Mixed Group';
  }
}
