import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import type {
  LiveLocation,
  LocationSharingState,
  RiderProfile,
  VehicleType,
} from '@/types/ride';

const PROFILE_STORAGE_KEY = 'ridelink.profile.v1';
const AUTH_STORAGE_KEY = 'ridelink.auth.v1';
export const ACTIVE_TRIP_STORAGE_KEY = 'ridelink.activeTrip.v1';

function createDefaultUserId(): string {
  const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase();
  const timePart = Date.now().toString(36).slice(-4).toUpperCase();
  return `rider-${timePart}${randomPart}`;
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
  signIn: (params: { email: string; displayName?: string }) => Promise<void>;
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
  profile: {
    userId: createDefaultUserId(),
    displayName: 'Rider',
    defaultVehicleType: 'MOTORCYCLE',
  },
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

      let profile: RiderProfile;
      if (rawProfile) {
        const parsed = JSON.parse(rawProfile) as Partial<RiderProfile>;
        profile = {
          userId: parsed.userId || createDefaultUserId(),
          displayName: parsed.displayName || 'Rider',
          email: parsed.email,
          defaultVehicleType:
            parsed.defaultVehicleType === 'CAR' ? 'CAR' : 'MOTORCYCLE',
        };
      } else {
        profile = {
          userId: createDefaultUserId(),
          displayName: `Rider ${Math.floor(100 + Math.random() * 900)}`,
          defaultVehicleType: 'MOTORCYCLE',
        };
        await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
      }

      set({
        isHydrated: true,
        isAuthenticated: rawAuth === 'true',
        profile,
        activeTripId: storedActiveTripId || null,
      });
    } catch {
      set({ isHydrated: true });
    }
  },

  signIn: async ({ email, displayName }) => {
    const trimmedEmail = email.trim().toLowerCase();
    const inferredName =
      displayName?.trim() ||
      trimmedEmail.split('@')[0]?.replace(/[._-]+/g, ' ') ||
      get().profile.displayName;
    const formattedName =
      inferredName.charAt(0).toUpperCase() + inferredName.slice(1);

    const next: RiderProfile = {
      ...get().profile,
      email: trimmedEmail,
      displayName: displayName?.trim() ? displayName.trim() : formattedName,
    };

    set({ isAuthenticated: true, profile: next });
    try {
      await Promise.all([
        AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next)),
        AsyncStorage.setItem(AUTH_STORAGE_KEY, 'true'),
      ]);
    } catch {
      // Non-fatal storage error
    }
  },

  signOut: async () => {
    set({ isAuthenticated: false });
    try {
      await AsyncStorage.setItem(AUTH_STORAGE_KEY, 'false');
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
    } catch {
      // Non-fatal storage error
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
