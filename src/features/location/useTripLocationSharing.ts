import { useEffect } from 'react';
import { useAppStore } from '@/stores/useAppStore';
import type { Trip } from '@/types/ride';
import { startTripLocationSharing, stopTripLocationSharing } from './locationService';

export function useTripLocationSharing(trip: Trip | undefined): void {
  const userId = useAppStore((s) => s.profile.userId);
  const tripId = trip?.id;
  const isActiveMember = Boolean(
    trip?.members.some((m) => m.userId === userId && m.isActive),
  );
  const shouldShare = Boolean(tripId && trip?.status === 'ACTIVE' && isActiveMember);

  useEffect(() => {
    if (shouldShare && tripId) {
      void startTripLocationSharing(tripId);
    } else {
      void stopTripLocationSharing();
    }
  }, [shouldShare, tripId]);
}
