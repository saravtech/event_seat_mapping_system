import type { Venue, Seat, SeatWithInfo, Section, Row } from '../types';
import { PRICE_TIERS } from './constants';

/**
 * Flattens venue structure and enriches seats with section/row information
 */
export function flattenVenueSeats(venue: Venue): SeatWithInfo[] {
  const seats: SeatWithInfo[] = [];

  for (const section of venue.sections) {
    for (const row of section.rows) {
      for (const seat of row.seats) {
        seats.push({
          ...seat,
          sectionId: section.id,
          sectionLabel: section.label,
          rowIndex: row.index,
          price: PRICE_TIERS[seat.priceTier] || 0,
        });
      }
    }
  }

  return seats;
}

/**
 * Gets seat by ID from venue
 */
export function getSeatById(venue: Venue, seatId: string): SeatWithInfo | null {
  for (const section of venue.sections) {
    for (const row of section.rows) {
      const seat = row.seats.find((s) => s.id === seatId);
      if (seat) {
        return {
          ...seat,
          sectionId: section.id,
          sectionLabel: section.label,
          rowIndex: row.index,
          price: PRICE_TIERS[seat.priceTier] || 0,
        };
      }
    }
  }
  return null;
}

/**
 * Checks if a seat is available for selection
 */
export function isSeatAvailable(seat: Seat): boolean {
  return seat.status === 'available';
}

/**
 * Formats seat label for accessibility
 */
export function getSeatLabel(seat: SeatWithInfo): string {
  return `Section ${seat.sectionLabel}, Row ${seat.rowIndex}, Seat ${seat.col}, $${seat.price.toFixed(2)}, ${seat.status}`;
}

