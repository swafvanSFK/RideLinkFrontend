import { Platform } from 'react-native';
import type { LiveLocation, PlannedRoute, Trip, VehicleType } from '@/types/ride';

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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${getApiBaseUrl()}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError(
      'Unable to reach RideLink server. Check your internet connection and backend URL.',
      0,
    );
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

export const rideApi = {
  listTrips: (userId: string) =>
    request<Trip[]>(`/trips?userId=${encodeURIComponent(userId)}`),

  getTrip: (tripId: string) => request<Trip>(`/trips/${encodeURIComponent(tripId)}`),

  getTripByCode: (inviteCode: string) =>
    request<Trip>(`/trips/by-code/${encodeURIComponent(inviteCode.trim().toUpperCase())}`),

  createTrip: (payload: CreateTripPayload) =>
    request<Trip>('/trips', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  joinTrip: (payload: JoinTripPayload) =>
    request<Trip>('/trips/join', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  startTrip: (tripId: string, userId: string) =>
    request<Trip>(`/trips/${encodeURIComponent(tripId)}/start`, {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }),

  endTrip: (tripId: string, userId: string) =>
    request<Trip>(`/trips/${encodeURIComponent(tripId)}/end`, {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }),

  leaveTrip: (tripId: string, userId: string) =>
    request<{ ok: boolean }>(`/trips/${encodeURIComponent(tripId)}/leave`, {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }),

  updateRoute: (
    tripId: string,
    userId: string,
    plannedRoute: Omit<PlannedRoute, 'updatedAt' | 'updatedBy'>,
  ) =>
    request<Trip>(`/trips/${encodeURIComponent(tripId)}/route`, {
      method: 'PATCH',
      body: JSON.stringify({ userId, plannedRoute }),
    }),

  updateLocation: (tripId: string, payload: UpdateLocationPayload) =>
    request<LiveLocation>(`/trips/${encodeURIComponent(tripId)}/locations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
