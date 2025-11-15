import { useEffect, useRef } from 'react';
import { websocketService, type SeatStatusUpdate } from '../services/websocketService';
import type { Venue } from '../types';

interface UseWebSocketUpdatesOptions {
  venue: Venue | null;
  onSeatStatusUpdate: (seatId: string, newStatus: SeatStatusUpdate['status']) => void;
  enabled?: boolean;
}

/**
 * Hook to handle WebSocket live seat status updates
 * Automatically connects/disconnects based on venue availability
 */
export function useWebSocketUpdates({
  venue,
  onSeatStatusUpdate,
  enabled = true,
}: UseWebSocketUpdatesOptions): void {
  const onUpdateRef = useRef(onSeatStatusUpdate);

  // Keep callback ref up to date
  useEffect(() => {
    onUpdateRef.current = onSeatStatusUpdate;
  }, [onSeatStatusUpdate]);

  useEffect(() => {
    if (!enabled || !venue) {
      websocketService.disconnect();
      return;
    }

    // Connect to WebSocket
    websocketService.connect(venue.venueId);

    // Subscribe to updates
    const unsubscribe = websocketService.subscribe((updates: SeatStatusUpdate[]) => {
      updates.forEach((update) => {
        // Animate the status change
        onUpdateRef.current(update.seatId, update.status);
      });
    });

    // Cleanup on unmount or when venue changes
    return () => {
      unsubscribe();
      websocketService.disconnect();
    };
  }, [venue, enabled]);
}

