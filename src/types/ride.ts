export type TripStatus = 'DRAFT' | 'ACTIVE' | 'ENDED';

export type VehicleType = 'MOTORCYCLE' | 'CAR' | 'MIXED';

export type MemberRole = 'LEAD' | 'MEMBER';

export interface RouteCoordinate {
  latitude: number;
  longitude: number;
}

export interface PlannedRoute {
  destinationName: string;
  destinationLat: number;
  destinationLng: number;
  originLat?: number;
  originLng?: number;
  coordinates: RouteCoordinate[];
  distanceKm?: number;
  durationMinutes?: number;
  updatedAt?: string;
  updatedBy?: string;
}

export interface TripMember {
  id: string;
  tripId: string;
  userId: string;
  displayName: string;
  vehicleType: VehicleType;
  role: MemberRole;
  isActive: boolean;
  joinedAt: string;
  leftAt: string | null;
}

export interface LiveLocation {
  tripId: string;
  memberId: string;
  userId: string;
  displayName: string;
  role: MemberRole;
  vehicleType: VehicleType;
  latitude: number;
  longitude: number;
  heading: number | null;
  speed: number | null;
  accuracy: number | null;
  updatedAt: string;
}

export interface Trip {
  id: string;
  name: string;
  destination: string;
  destinationLat: number | null;
  destinationLng: number | null;
  vehicleType: VehicleType;
  inviteCode: string;
  status: TripStatus;
  leadUserId: string;
  plannedRoute: PlannedRoute | null;
  startedAt: string | null;
  endedAt: string | null;
  createdAt: string;
  updatedAt: string;
  members: TripMember[];
  locations: LiveLocation[];
}

export interface RiderProfile {
  userId: string;
  displayName: string;
  email?: string;
  defaultVehicleType: Exclude<VehicleType, 'MIXED'>;
}

export type LocationSharingMode = 'off' | 'foreground' | 'background';
export type PermissionState = 'unknown' | 'granted' | 'denied';

export interface LocationSharingState {
  isSharing: boolean;
  mode: LocationSharingMode;
  permissionStatus: PermissionState;
  backgroundPermissionStatus: PermissionState;
  gpsAvailable: boolean;
  error: string | null;
  lastSentAt: string | null;
}
