import { useState, useEffect } from 'react';
import type { Venue, MapConfig, Section, Row, Seat, SeatStatus, SectionTransform } from '../types';

interface UseVenueReturn {
  venue: Venue | null;
  isLoading: boolean;
  error: string | null;
}

/**
 * Type guard to check if a value is a valid SeatStatus
 */
function isSeatStatus(value: unknown): value is SeatStatus {
  return (
    typeof value === 'string' &&
    (value === 'available' || value === 'reserved' || value === 'sold' || value === 'held')
  );
}

/**
 * Type guard to check if an object is a valid Seat
 * Returns detailed error message if validation fails
 */
function isSeat(value: unknown): value is Seat {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  
  if (typeof obj.id !== 'string') return false;
  if (typeof obj.col !== 'number') return false;
  if (typeof obj.x !== 'number') return false;
  if (typeof obj.y !== 'number') return false;
  if (typeof obj.priceTier !== 'number') return false;
  if (!isSeatStatus(obj.status)) return false;
  
  return true;
}

/**
 * Type guard to check if an object is a valid SectionTransform
 */
function isSectionTransform(value: unknown): value is SectionTransform {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.x === 'number' &&
    typeof obj.y === 'number' &&
    typeof obj.scale === 'number'
  );
}

/**
 * Type guard to check if an object is a valid Row
 */
function isRow(value: unknown): value is Row {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  if (typeof obj.index !== 'number' || !Array.isArray(obj.seats)) return false;
  return obj.seats.every((seat) => isSeat(seat));
}

/**
 * Type guard to check if an object is a valid Section
 */
function isSection(value: unknown): value is Section {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  if (
    typeof obj.id !== 'string' ||
    typeof obj.label !== 'string' ||
    !isSectionTransform(obj.transform) ||
    !Array.isArray(obj.rows)
  ) {
    return false;
  }
  return obj.rows.every((row) => isRow(row));
}

/**
 * Type guard to check if an object is a valid MapConfig
 */
function isMapConfig(value: unknown): value is MapConfig {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  return typeof obj.width === 'number' && typeof obj.height === 'number';
}

/**
 * Type guard to check if an object is a valid Venue
 */
function isVenue(value: unknown): value is Venue {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  if (
    typeof obj.venueId !== 'string' ||
    typeof obj.name !== 'string' ||
    !isMapConfig(obj.map) ||
    !Array.isArray(obj.sections)
  ) {
    return false;
  }
  return obj.sections.every((section) => isSection(section));
}

/**
 * React hook to load venue data from /venue.json
 * 
 * Features:
 * - Fetches venue data on mount
 * - Type-safe JSON parsing with runtime validation
 * - Proper error handling
 * 
 * @returns {UseVenueReturn} Object containing venue data, loading state, and error message
 */
export function useVenue(): UseVenueReturn {
  const [venue, setVenue] = useState<Venue | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadVenue() {
      try {
        setIsLoading(true);
        setError(null);

        const response = await fetch('/venue.json');

        if (!response.ok) {
          throw new Error(`Failed to load venue data: ${response.status} ${response.statusText}`);
        }

        const jsonData: unknown = await response.json();

        // Type-check the parsed JSON with detailed validation
        if (!isVenue(jsonData)) {
          // Provide more specific error information
          let errorDetails = 'Invalid venue data structure. ';
          
          if (typeof jsonData !== 'object' || jsonData === null) {
            errorDetails += 'Root must be an object.';
          } else {
            const obj = jsonData as Record<string, unknown>;
            
            if (typeof obj.venueId !== 'string') {
              errorDetails += 'Missing or invalid "venueId" (must be string). ';
            }
            if (typeof obj.name !== 'string') {
              errorDetails += 'Missing or invalid "name" (must be string). ';
            }
            if (!isMapConfig(obj.map)) {
              errorDetails += 'Missing or invalid "map" (must have width and height numbers). ';
            }
            if (!Array.isArray(obj.sections)) {
              errorDetails += 'Missing or invalid "sections" (must be array). ';
            } else {
              // Check for invalid seat statuses
              const invalidSeats: string[] = [];
              obj.sections.forEach((section: unknown, sIdx: number) => {
                if (typeof section === 'object' && section !== null) {
                  const sec = section as Record<string, unknown>;
                  if (Array.isArray(sec.rows)) {
                    sec.rows.forEach((row: unknown, rIdx: number) => {
                      if (typeof row === 'object' && row !== null) {
                        const r = row as Record<string, unknown>;
                        if (Array.isArray(r.seats)) {
                          r.seats.forEach((seat: unknown, seatIdx: number) => {
                            if (typeof seat === 'object' && seat !== null) {
                              const s = seat as Record<string, unknown>;
                              if (!isSeatStatus(s.status)) {
                                invalidSeats.push(
                                  `Section ${sIdx}, Row ${rIdx}, Seat ${seatIdx}: invalid status "${s.status}" (must be: available, reserved, sold, or held)`
                                );
                              }
                            }
                          });
                        }
                      }
                    });
                  }
                }
              });
              
              if (invalidSeats.length > 0) {
                errorDetails += `Invalid seat statuses: ${invalidSeats.join('; ')}.`;
              }
            }
          }
          
          throw new Error(errorDetails.trim() || 'JSON does not match Venue interface');
        }

        if (isMounted) {
          setVenue(jsonData);
        }
      } catch (err) {
        if (isMounted) {
          const errorMessage =
            err instanceof Error ? err.message : 'Unknown error occurred while loading venue data';
          setError(errorMessage);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadVenue();

    return () => {
      isMounted = false;
    };
  }, []);

  return { venue, isLoading, error };
}

