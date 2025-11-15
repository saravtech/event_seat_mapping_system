import type { Venue, Seat, Section, Row } from '../types';

interface SeatWithContext {
  seat: Seat;
  section: Section;
  row: Row;
  x: number;
  y: number;
}

/**
 * Calculate distance between two seats
 */
function getDistance(seat1: SeatWithContext, seat2: SeatWithContext): number {
  const dx = seat1.x - seat2.x;
  const dy = seat1.y - seat2.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Find N adjacent available seats starting from a given seat
 * Returns an array of seat IDs that are adjacent and available
 */
export function findAdjacentSeats(
  venue: Venue,
  startSeatId: string,
  count: number
): string[] {
  // First, find the starting seat and collect all available seats
  const allSeats: SeatWithContext[] = [];
  let startSeat: SeatWithContext | null = null;

  for (const section of venue.sections) {
    for (const row of section.rows) {
      for (const seat of row.seats) {
        const seatWithContext: SeatWithContext = {
          seat,
          section,
          row,
          x: seat.x,
          y: seat.y,
        };
        allSeats.push(seatWithContext);

        if (seat.id === startSeatId) {
          startSeat = seatWithContext;
        }
      }
    }
  }

  if (!startSeat || startSeat.seat.status !== 'available') {
    return [];
  }

  // Filter to only available seats
  const availableSeats = allSeats.filter((s) => s.seat.status === 'available');

  if (availableSeats.length < count) {
    return [];
  }

  // Start with the initial seat
  const selected: SeatWithContext[] = [startSeat];
  const remaining = availableSeats.filter((s) => s.seat.id !== startSeatId);

  // Greedy algorithm: repeatedly find the closest available seat
  while (selected.length < count && remaining.length > 0) {
    const lastSelected = selected[selected.length - 1];
    let closest: SeatWithContext | null = null;
    let closestDistance = Infinity;

    for (const candidate of remaining) {
      const distance = getDistance(lastSelected, candidate);
      if (distance < closestDistance) {
        closestDistance = distance;
        closest = candidate;
      }
    }

    if (closest) {
      selected.push(closest);
      const index = remaining.indexOf(closest);
      remaining.splice(index, 1);
    } else {
      break;
    }
  }

  return selected.map((s) => s.seat.id);
}

/**
 * Find N adjacent available seats anywhere in the venue
 * Returns the first group of N adjacent seats found
 */
export function findAnyAdjacentSeats(venue: Venue, count: number): string[] {
  // Collect all available seats
  const availableSeats: SeatWithContext[] = [];

  for (const section of venue.sections) {
    for (const row of section.rows) {
      for (const seat of row.seats) {
        if (seat.status === 'available') {
          availableSeats.push({
            seat,
            section,
            row,
            x: seat.x,
            y: seat.y,
          });
        }
      }
    }
  }

  if (availableSeats.length < count) {
    return [];
  }

  // Try each seat as a starting point
  for (const startSeat of availableSeats) {
    const result = findAdjacentSeats(venue, startSeat.seat.id, count);
    if (result.length === count) {
      return result;
    }
  }

  return [];
}

