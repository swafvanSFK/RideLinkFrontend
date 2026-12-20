import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { stopTripLocationSharing } from '@/features/location/locationService';
import {
  rideApi,
  type CreateTripPayload,
  type JoinTripPayload,
} from '@/services/api';
import { getFirebaseIdToken } from '@/services/firebase';
import { getRideSocket } from '@/services/socket';
import { useAppStore } from '@/stores/useAppStore';
import type { LiveLocation, PlannedRoute, Trip } from '@/types/ride';

export const tripKeys = {
  all: ['trips'] as const,
  list: (userId: string) => ['trips', 'list', userId] as const,
  detail: (tripId: string) => ['trips', 'detail', tripId] as const,
  byCode: (code: string) => ['trips', 'code', code.trim().toUpperCase()] as const,
};

export function useUserTrips() {
  const userId = useAppStore((s) => s.profile.userId);
  const isHydrated = useAppStore((s) => s.isHydrated);

  return useQuery({
    queryKey: tripKeys.list(userId),
    queryFn: () => rideApi.listTrips(userId),
    enabled: isHydrated && Boolean(userId),
  });
}

export function useTrip(tripId: string | null | undefined) {
  const setTripLocations = useAppStore((s) => s.setTripLocations);

  const query = useQuery({
    queryKey: tripKeys.detail(tripId ?? ''),
    queryFn: () => rideApi.getTrip(tripId!),
    enabled: Boolean(tripId),
    refetchInterval: 15_000,
  });

  useEffect(() => {
    if (query.data?.locations) {
      setTripLocations(query.data.locations);
    }
  }, [query.data?.locations, setTripLocations]);

  return query;
}

export function useTripByCode(inviteCode: string) {
  const normalized = inviteCode.trim().toUpperCase();
  return useQuery({
    queryKey: tripKeys.byCode(normalized),
    queryFn: () => rideApi.getTripByCode(normalized),
    enabled: normalized.length >= 6,
    retry: false,
  });
}

export function useCreateTrip() {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.profile.userId);
  const setActiveTripId = useAppStore((s) => s.setActiveTripId);

  return useMutation({
    mutationFn: (payload: CreateTripPayload) => rideApi.createTrip(payload),
    onSuccess: async (trip) => {
      await setActiveTripId(trip.id);
      qc.setQueryData(tripKeys.detail(trip.id), trip);
      await qc.invalidateQueries({ queryKey: tripKeys.list(userId) });
    },
  });
}

export function useJoinTrip() {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.profile.userId);
  const setActiveTripId = useAppStore((s) => s.setActiveTripId);

  return useMutation({
    mutationFn: (payload: JoinTripPayload) => rideApi.joinTrip(payload),
    onSuccess: async (trip) => {
      await setActiveTripId(trip.id);
      qc.setQueryData(tripKeys.detail(trip.id), trip);
      await qc.invalidateQueries({ queryKey: tripKeys.list(userId) });
    },
  });
}

export function useStartTrip(tripId: string) {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.profile.userId);

  return useMutation({
    mutationFn: () => rideApi.startTrip(tripId, userId),
    onSuccess: async (trip) => {
      qc.setQueryData(tripKeys.detail(tripId), trip);
      await qc.invalidateQueries({ queryKey: tripKeys.list(userId) });
    },
  });
}

export function useEndTrip(tripId: string) {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.profile.userId);
  const clearLiveLocations = useAppStore((s) => s.clearLiveLocations);

  return useMutation({
    mutationFn: () => rideApi.endTrip(tripId, userId),
    onSuccess: async (trip) => {
      await stopTripLocationSharing();
      clearLiveLocations();
      qc.setQueryData(tripKeys.detail(tripId), trip);
      await qc.invalidateQueries({ queryKey: tripKeys.list(userId) });
    },
  });
}

export function useLeaveTrip(tripId: string) {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.profile.userId);
  const setActiveTripId = useAppStore((s) => s.setActiveTripId);
  const clearLiveLocations = useAppStore((s) => s.clearLiveLocations);

  return useMutation({
    mutationFn: () => rideApi.leaveTrip(tripId, userId),
    onSuccess: async () => {
      await stopTripLocationSharing();
      clearLiveLocations();
      await setActiveTripId(null);
      await qc.invalidateQueries({ queryKey: tripKeys.list(userId) });
      await qc.invalidateQueries({ queryKey: tripKeys.detail(tripId) });
    },
  });
}

export function useUpdateRoute(tripId: string) {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.profile.userId);

  return useMutation({
    mutationFn: (plannedRoute: Omit<PlannedRoute, 'updatedAt' | 'updatedBy'>) =>
      rideApi.updateRoute(tripId, userId, plannedRoute),
    onSuccess: (trip) => {
      qc.setQueryData(tripKeys.detail(tripId), trip);
    },
  });
}

export function useTripRealtimeSync(tripId: string | null | undefined): void {
  const qc = useQueryClient();
  const userId = useAppStore((s) => s.profile.userId);
  const setSocketConnected = useAppStore((s) => s.setSocketConnected);
  const upsertLiveLocation = useAppStore((s) => s.upsertLiveLocation);
  const removeLiveLocationByUserId = useAppStore((s) => s.removeLiveLocationByUserId);
  const clearLiveLocations = useAppStore((s) => s.clearLiveLocations);

  useEffect(() => {
    if (!tripId) {
      return;
    }

    let cancelled = false;
    const socket = getRideSocket();
    setSocketConnected(socket.connected);

    const joinRoom = () => {
      setSocketConnected(true);
      socket.emit('trip:join', { tripId });
    };

    const onDisconnect = () => {
      setSocketConnected(false);
    };

    const onTripUpdated = (updatedTrip: Trip) => {
      if (updatedTrip.id !== tripId) {
        return;
      }
      qc.setQueryData(tripKeys.detail(tripId), updatedTrip);
      void qc.invalidateQueries({ queryKey: tripKeys.list(userId) });
    };

    const onTripStarted = (startedTrip: Trip) => {
      if (startedTrip.id !== tripId) {
        return;
      }
      qc.setQueryData(tripKeys.detail(tripId), startedTrip);
      void qc.invalidateQueries({ queryKey: tripKeys.list(userId) });
    };

    const onTripEnded = (payload: { tripId: string; endedAt: string }) => {
      if (payload.tripId !== tripId) {
        return;
      }
      void stopTripLocationSharing();
      clearLiveLocations();
      void qc.invalidateQueries({ queryKey: tripKeys.detail(tripId) });
      void qc.invalidateQueries({ queryKey: tripKeys.list(userId) });
    };

    const onMemberJoined = () => {
      void qc.invalidateQueries({ queryKey: tripKeys.detail(tripId) });
    };

    const onMemberLeft = (payload: { tripId: string; userId: string }) => {
      if (payload.tripId !== tripId) {
        return;
      }
      removeLiveLocationByUserId(payload.userId);
      void qc.invalidateQueries({ queryKey: tripKeys.detail(tripId) });
    };

    const onLocationUpdated = (location: LiveLocation) => {
      if (location.tripId !== tripId) {
        return;
      }
      upsertLiveLocation(location);
    };

    const onRouteUpdated = (payload: {
      tripId: string;
      destination: string;
      plannedRoute: PlannedRoute;
    }) => {
      if (payload.tripId !== tripId) {
        return;
      }
      qc.setQueryData<Trip | undefined>(tripKeys.detail(tripId), (prev) =>
        prev
          ? {
              ...prev,
              destination: payload.destination,
              plannedRoute: payload.plannedRoute,
            }
          : prev,
      );
    };

    socket.on('connect', joinRoom);
    socket.on('disconnect', onDisconnect);
    socket.on('trip:updated', onTripUpdated);
    socket.on('trip:started', onTripStarted);
    socket.on('trip:ended', onTripEnded);
    socket.on('member:joined', onMemberJoined);
    socket.on('member:left', onMemberLeft);
    socket.on('location:updated', onLocationUpdated);
    socket.on('route:updated', onRouteUpdated);

    if (socket.connected) {
      joinRoom();
    } else {
      void getFirebaseIdToken().then((token) => {
        if (cancelled) {
          return;
        }
        if (token) {
          socket.auth = { token };
        }
        socket.connect();
      });
    }

    return () => {
      cancelled = true;
      socket.emit('trip:leave', { tripId });
      socket.off('connect', joinRoom);
      socket.off('disconnect', onDisconnect);
      socket.off('trip:updated', onTripUpdated);
      socket.off('trip:started', onTripStarted);
      socket.off('trip:ended', onTripEnded);
      socket.off('member:joined', onMemberJoined);
      socket.off('member:left', onMemberLeft);
      socket.off('location:updated', onLocationUpdated);
      socket.off('route:updated', onRouteUpdated);
    };
  }, [
    tripId,
    userId,
    qc,
    setSocketConnected,
    upsertLiveLocation,
    removeLiveLocationByUserId,
    clearLiveLocations,
  ]);
}
