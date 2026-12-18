import type { PlannedRoute, RouteCoordinate } from '@/types/ride';

export interface DestinationPreset {
  id: string;
  name: string;
  region: string;
  latitude: number;
  longitude: number;
}

export const INDIA_DESTINATION_PRESETS: DestinationPreset[] = [
  {
    id: 'lonavala',
    name: 'Tiger Point, Lonavala',
    region: 'Maharashtra',
    latitude: 18.7042,
    longitude: 73.3774,
  },
  {
    id: 'nandi-hills',
    name: 'Nandi Hills Sunrise Point',
    region: 'Karnataka',
    latitude: 13.3702,
    longitude: 77.6835,
  },
  {
    id: 'lavasa',
    name: 'Lavasa Lakeside',
    region: 'Maharashtra',
    latitude: 18.4055,
    longitude: 73.5063,
  },
  {
    id: 'rishikesh',
    name: 'Laxman Jhula, Rishikesh',
    region: 'Uttarakhand',
    latitude: 30.1268,
    longitude: 78.3292,
  },
  {
    id: 'pondicherry',
    name: 'Rock Beach, Pondicherry',
    region: 'Puducherry',
    latitude: 11.9338,
    longitude: 79.8358,
  },
];

export const INDIA_DEFAULT_REGION = {
  latitude: 19.076,
  longitude: 72.8777,
  latitudeDelta: 0.45,
  longitudeDelta: 0.45,
};

export function estimateDistanceKm(a: RouteCoordinate, b: RouteCoordinate): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * sinLng * sinLng;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)) * 10) / 10;
}

export function buildPlannedRoute(params: {
  destinationName: string;
  destinationLat: number;
  destinationLng: number;
  originLat?: number;
  originLng?: number;
}): Omit<PlannedRoute, 'updatedAt' | 'updatedBy'> {
  const destinationCoord: RouteCoordinate = {
    latitude: params.destinationLat,
    longitude: params.destinationLng,
  };

  if (params.originLat !== undefined && params.originLng !== undefined) {
    const originCoord: RouteCoordinate = {
      latitude: params.originLat,
      longitude: params.originLng,
    };
    const midCoord: RouteCoordinate = {
      latitude: (originCoord.latitude + destinationCoord.latitude) / 2,
      longitude: (originCoord.longitude + destinationCoord.longitude) / 2,
    };
    const distanceKm = estimateDistanceKm(originCoord, destinationCoord);
    return {
      destinationName: params.destinationName,
      destinationLat: params.destinationLat,
      destinationLng: params.destinationLng,
      originLat: params.originLat,
      originLng: params.originLng,
      coordinates: [originCoord, midCoord, destinationCoord],
      distanceKm,
      durationMinutes: Math.max(5, Math.round((distanceKm / 48) * 60)),
    };
  }

  return {
    destinationName: params.destinationName,
    destinationLat: params.destinationLat,
    destinationLng: params.destinationLng,
    coordinates: [destinationCoord],
  };
}

export type RiderSignalHealth = 'online' | 'stale' | 'offline';

export function getLocationHealth(updatedAtIso?: string | null): RiderSignalHealth {
  if (!updatedAtIso) {
    return 'offline';
  }
  const ageSeconds = (Date.now() - new Date(updatedAtIso).getTime()) / 1000;
  if (ageSeconds <= 30) {
    return 'online';
  }
  if (ageSeconds <= 90) {
    return 'stale';
  }
  return 'offline';
}

export function formatLastSeen(updatedAtIso?: string | null): string {
  if (!updatedAtIso) {
    return 'No GPS fix yet';
  }
  const ageSeconds = Math.max(
    0,
    Math.floor((Date.now() - new Date(updatedAtIso).getTime()) / 1000),
  );
  if (ageSeconds < 10) {
    return 'Just now';
  }
  if (ageSeconds < 60) {
    return `${ageSeconds}s ago`;
  }
  const mins = Math.floor(ageSeconds / 60);
  if (mins < 60) {
    return `${mins}m ago`;
  }
  return `${Math.floor(mins / 60)}h ago`;
}
