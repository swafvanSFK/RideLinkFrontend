import { Platform } from 'react-native';
import type { LiveLocation, PlannedRoute, Trip, VehicleType } from '@/types/ride';
import { getFirebaseIdToken } from './firebase';

export function getApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3001';
  }
  return 'http://localhost:3001';
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const REQUEST_TIMEOUT_MS = 12_000;

async function request<T>(
  path: string,
  init?: RequestInit,
  explicitToken?: string,
): Promise<T> {
  const url = `${getApiBaseUrl()}${path}`;
  const idToken = explicitToken ?? (await getFirebaseIdToken());

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    throw new ApiError(
      isTimeout
        ? `Request timed out connecting to ${url}. If testing on a real phone, update EXPO_PUBLIC_API_URL in .env to your PC's Wi-Fi LAN IP and restart Expo.`
        : `Unable to reach RideLink server at ${url}. Check that the backend is running and reachable from this device.`,
      0,
    );
  } finally {
    clearTimeout(timeoutId);
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const message =
      typeof data === 'object' &&
      data !== null &&
      'message' in data
        ? Array.isArray((data as { message: unknown }).message)
          ? (data as { message: string[] }).message.join(', ')
          : String((data as { message: unknown }).message)
        : `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status);
  }

  return data as T;
}

export interface ServerUser {
  id: string;
  firebaseUid: string;
  email: string;
  displayName: string;
  photoUrl: string | null;
  defaultVehicleType: Exclude<VehicleType, 'MIXED'>;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTripPayload {
  name: string;
  destination: string;
  destinationLat?: number;
  destinationLng?: number;
  vehicleType: VehicleType;
  leadUserId: string;
  leadDisplayName: string;
}

export interface JoinTripPayload {
  inviteCode: string;
  userId: string;
  displayName: string;
  vehicleType?: VehicleType;
}

export interface UpdateLocationPayload {
  userId: string;
  latitude: number;
  longitude: number;
  heading?: number | null;
  speed?: number | null;
  accuracy?: number | null;
}

export const authApi = {
  syncGoogleUser: (idToken?: string, displayName?: string) =>
    request<{ user: ServerUser }>(
      '/auth/google',
      {
        method: 'POST',
        body: displayName ? JSON.stringify({ displayName }) : undefined,
      },
      idToken,
    ),

  getMe: () => request<{ user: ServerUser }>('/auth/me'),

  updateMe: (patch: {
    displayName?: string;
    defaultVehicleType?: Exclude<VehicleType, 'MIXED'>;
  }) =>
    request<{ user: ServerUser }>('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
};

export const rideApi = {
  listTrips: (_userId: string) => request<Trip[]>('/trips'),

  getTrip: (tripId: string) => request<Trip>(`/trips/${encodeURIComponent(tripId)}`),

  getTripByCode: (inviteCode: string) =>
    request<Trip>(`/trips/by-code/${encodeURIComponent(inviteCode.trim().toUpperCase())}`),

  createTrip: (payload: CreateTripPayload) =>
    request<Trip>('/trips', {
      method: 'POST',
      body: JSON.stringify({
        name: payload.name,
        destination: payload.destination,
        destinationLat: payload.destinationLat,
        destinationLng: payload.destinationLng,
        vehicleType: payload.vehicleType,
      }),
    }),

  joinTrip: (payload: JoinTripPayload) =>
    request<Trip>('/trips/join', {
      method: 'POST',
      body: JSON.stringify({
        inviteCode: payload.inviteCode,
        displayName: payload.displayName,
        vehicleType: payload.vehicleType,
      }),
    }),

  startTrip: (tripId: string, _userId: string) =>
    request<Trip>(`/trips/${encodeURIComponent(tripId)}/start`, {
      method: 'POST',
    }),

  endTrip: (tripId: string, _userId: string) =>
    request<Trip>(`/trips/${encodeURIComponent(tripId)}/end`, {
      method: 'POST',
    }),

  leaveTrip: (tripId: string, _userId: string) =>
    request<{ ok: boolean }>(`/trips/${encodeURIComponent(tripId)}/leave`, {
      method: 'POST',
    }),

  updateRoute: (
    tripId: string,
    _userId: string,
    plannedRoute: Omit<PlannedRoute, 'updatedAt' | 'updatedBy'>,
  ) =>
    request<Trip>(`/trips/${encodeURIComponent(tripId)}/route`, {
      method: 'PATCH',
      body: JSON.stringify({ plannedRoute }),
    }),

  updateLocation: (tripId: string, payload: UpdateLocationPayload) =>
    request<LiveLocation>(`/trips/${encodeURIComponent(tripId)}/locations`, {
      method: 'POST',
      body: JSON.stringify({
        latitude: payload.latitude,
        longitude: payload.longitude,
        heading: payload.heading,
        speed: payload.speed,
        accuracy: payload.accuracy,
      }),
    }),
};
