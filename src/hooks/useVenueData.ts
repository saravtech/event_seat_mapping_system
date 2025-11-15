import { useState, useEffect } from 'react';
import type { Venue } from '../types';

interface UseVenueDataReturn {
  venue: Venue | null;
  loading: boolean;
  error: Error | null;
}

/**
 * Hook to load venue data from public/venue.json
 */
export function useVenueData(): UseVenueDataReturn {
  const [venue, setVenue] = useState<Venue | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    async function loadVenue() {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch('/venue.json');
        
        if (!response.ok) {
          throw new Error(`Failed to load venue data: ${response.statusText}`);
        }
        
        const data: Venue = await response.json();
        setVenue(data);
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'));
      } finally {
        setLoading(false);
      }
    }

    loadVenue();
  }, []);

  return { venue, loading, error };
}

